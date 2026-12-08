import type { Env } from '../ghl';

const STAGES = [
  { key: 'attom', suffix: '.attom.json' },
  { key: 'skipTrace', suffix: '.skip-trace-complete.json' },
  { key: 'dnc', suffix: '.dnc-complete.json' },
  { key: 'readyActions', suffix: '.ghl-ready-actions.json' },
  { key: 'adminRelease', suffix: '.admin-release.json' },
  { key: 'adminHold', suffix: '.admin-hold.json' },
  { key: 'intake', suffix: '.json' }
] as const;

function getAuthHeader(request: Request): string | null {
  return request.headers.get('x-webhook-secret') || request.headers.get('authorization');
}

function isAuthorized(request: Request, env: Env): boolean {
  if (!env.WEBHOOK_SECRET) return false;
  const header = getAuthHeader(request);
  if (!header) return false;
  return header === env.WEBHOOK_SECRET || header === `Bearer ${env.WEBHOOK_SECRET}`;
}

function clean(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

async function readJson(env: Env, key: string): Promise<any | null> {
  const object = await env.RAW_PAYLOADS.get(key);
  if (!object) return null;
  return object.json();
}

function summarizeStage(stage: string, record: any): Record<string, unknown> {
  if (!record) return { exists: false };

  if (stage === 'attom') {
    return {
      exists: true,
      receivedAt: record.receivedAt,
      route: record.feeder?.route,
      matched: Boolean(record.attomBody?.property?.length),
      attomStatus: record.attomBody?.status,
      lead: record.payload
    };
  }

  if (stage === 'skipTrace') {
    return {
      exists: true,
      completedAt: record.completedAt,
      route: record.route || record.feeder?.route,
      evidenceRef: record.evidenceRef,
      providerVerified: record.providerVerified,
      contactIdentityVerified: record.contactIdentityVerified,
      contactAppended: {
        hasEmail: Boolean(record.input?.hasEmail),
        hasPhone: Boolean(record.input?.hasPhone)
      },
      ghl: record.ghl,
      lead: record.payload
    };
  }

  if (stage === 'dnc') {
    return {
      exists: true,
      completedAt: record.completedAt,
      route: record.route,
      evidenceRef: record.evidenceRef,
      providerVerified: record.providerVerified,
      dncStatus: record.input?.dnc_status,
      provider: record.input?.provider,
      resultId: record.input?.result_id,
      ghl: record.ghl
    };
  }

  if (stage === 'readyActions') {
    return {
      exists: true,
      createdAt: record.createdAt,
      action: record.action
    };
  }

  if (stage === 'adminHold') {
    return {
      exists: true,
      heldAt: record.heldAt,
      reason: record.decision?.reason,
      allowGhlSync: record.decision?.allowGhlSync,
      lead: record.lead
    };
  }

  if (stage === 'adminRelease') {
    return {
      exists: true,
      releasedAt: record.releasedAt,
      ghl: record.ghl,
      lead: record.lead
    };
  }

  return {
    exists: true,
    receivedAt: record.receivedAt,
    payload: record.payload
  };
}

export async function recordStatusRoute(request: Request, env: Env): Promise<Response> {
  try {
    if (!isAuthorized(request, env)) {
      return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(request.url);
    const cloudflareRecordRef = clean(url.searchParams.get('cloudflareRecordRef'));

    if (!cloudflareRecordRef) {
      return Response.json({ ok: false, error: 'cloudflareRecordRef query parameter is required.' }, { status: 400 });
    }

    const stageEntries = await Promise.all(
      STAGES.map(async ({ key, suffix }) => {
        const record = await readJson(env, `${cloudflareRecordRef}${suffix}`);
        return [key, summarizeStage(key, record)] as const;
      })
    );
    const stages = Object.fromEntries(stageEntries);
    const found = Object.values(stages).some((stage: any) => Boolean(stage.exists));

    if (!found) {
      return Response.json({ ok: false, error: `No records found for ${cloudflareRecordRef}.` }, { status: 404 });
    }

    const currentRoute =
      (stages.adminHold as any).lead?.tags?.includes('screening-evidence-only') ? 'admin_hold' :
      (stages.readyActions as any).exists ? 'worked' :
      (stages.adminRelease as any).exists ? 'admin_released' :
      (stages.adminHold as any).exists ? 'admin_hold' :
      (stages.dnc as any).route ||
      (stages.skipTrace as any).route ||
      (stages.attom as any).route ||
      'intake';

    return Response.json({
      ok: true,
      cloudflareRecordRef,
      currentRoute,
      stages
    });
  } catch (error) {
    return Response.json({
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown record status error'
    }, { status: 500 });
  }
}

function boundedLimit(value: string | null): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return 25;
  return Math.min(parsed, 100);
}

function stageFromKey(key: string): string {
  if (key.includes('.screening/')) return 'screeningEvidence';
  const match = STAGES.find((stage) => key.endsWith(stage.suffix));
  return match?.key || 'unknown';
}

function recordRefFromKey(key: string): string {
  const receipt = key.indexOf('.screening/');
  if (receipt > 0) return key.slice(0, receipt);
  const match = STAGES.find((stage) => key.endsWith(stage.suffix));
  return match ? key.slice(0, -match.suffix.length) : key;
}

// Review only the bounded listed page. Callback assertions never establish verification.
async function reviewPage(env: Env, objects: R2Object[], truncated: boolean) {
  const groups = new Map<string, any>();
  let unreadable = 0;
  // Sequential reads cap outstanding R2 work as well as the total page size.
  for (const object of objects) {
    const stage = stageFromKey(object.key);
    if (stage === 'unknown') continue;
    const ref = recordRefFromKey(object.key);
    const group = groups.get(ref) || {
      cloudflareRecordRef: ref, observedObjects: 0, latestObservedStage: stage,
      latestObservedUpload: object.uploaded?.toISOString(), disposition: 'review_required',
      screeningAcceptance: 'not_observed', providerOrResultReferencePresent: false,
      sourceReferencePresent: false, unreadableObjects: 0
    };
    group.observedObjects++;
    const uploaded = object.uploaded?.toISOString();
    if (uploaded && (!group.latestObservedUpload || uploaded > group.latestObservedUpload)) {
      group.latestObservedStage = stage;
      group.latestObservedUpload = uploaded;
    }
    try {
      if (object.size > 262144) throw new Error('Review object exceeds byte budget');
      const record = await readJson(env, object.key);
      if (!record) throw new Error('Missing object');
      group.sourceReferencePresent ||= Boolean(record.evidenceRef || record.source || record.feeder);
      if (stage === 'dnc' || stage === 'skipTrace' || stage === 'screeningEvidence') {
        group.screeningAcceptance = 'unverified';
        group.disposition = 'held';
        group.providerOrResultReferencePresent ||= Boolean(record.input?.provider || record.input?.result_id);
      }
      if (stage === 'adminHold') group.disposition = 'held';
    } catch {
      unreadable++;
      group.unreadableObjects++;
    }
    groups.set(ref, group);
  }
  return {
    scope: 'listed_page_only', complete: !truncated && unreadable === 0,
    objectsInspected: objects.length, unreadableObjects: unreadable,
    latestStageMeaning: 'latest upload observed on this page, not a complete lifecycle',
    verificationPolicy: 'Stored screening assertions do not prove provider authenticity, contact identity or consent.',
    records: [...groups.values()]
  };
}

export async function recordListRoute(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const fullAccess = isAuthorized(request, env);
  const reportAccess = request.method === 'GET' && url.pathname === '/records/list'
    && url.searchParams.get('review') === '1'
    && Boolean(env.REPORT_READ_TOKEN && env.REPORT_READ_TOKEN.length >= 32
      && env.REPORT_READ_TOKEN !== env.WEBHOOK_SECRET
      && request.headers.get('x-report-token') === env.REPORT_READ_TOKEN);
  try {
    if (!fullAccess && !reportAccess) {
      return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const limit = boundedLimit(url.searchParams.get('limit'));
    const prefix = clean(url.searchParams.get('prefix'));
    const cursor = clean(url.searchParams.get('cursor'));

    const listed = await env.RAW_PAYLOADS.list({
      limit,
      prefix,
      cursor
    });

    const review = url.searchParams.get('review') === '1'
      ? await reviewPage(env, listed.objects, listed.truncated) : undefined;
    return Response.json({
      ok: true,
      review,
      truncated: listed.truncated,
      cursor: listed.truncated ? listed.cursor : undefined,
      records: fullAccess ? listed.objects.map((object) => ({
        key: object.key,
        cloudflareRecordRef: recordRefFromKey(object.key),
        stage: stageFromKey(object.key),
        size: object.size,
        uploaded: object.uploaded?.toISOString()
      })) : undefined
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return Response.json({
      ok: false,
      error: fullAccess && error instanceof Error ? error.message : 'Unable to read report.'
    }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
