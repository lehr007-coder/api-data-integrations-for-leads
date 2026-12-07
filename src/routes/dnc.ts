import { normalizeLead } from '../normalize';
import { scoreLead } from '../score';
import { evaluateCompliance, applyComplianceDecision } from '../compliance';
import type { Env } from '../ghl';
import { holdScreeningLead, storeScreeningEvidence } from '../screening-evidence';
import { evaluateImportPolicy, storeImportHold } from '../import-policy';
import type { IntakeLeadPayload } from '../types';

type DncStatus = 'clear' | 'blocked' | 'direct_mail_only';

interface DncCompleteRequest {
  cloudflareRecordRef?: string;
  dnc_status?: DncStatus;
  provider?: string;
  result_id?: string;
  notes?: string;
  tags?: string[];
}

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

async function readProcessedPayload(env: Env, cloudflareRecordRef: string): Promise<IntakeLeadPayload> {
  const skipTraceObject = await env.RAW_PAYLOADS.get(`${cloudflareRecordRef}.skip-trace-complete.json`);
  if (skipTraceObject) {
    const record: any = await skipTraceObject.json();
    return record?.payload || {};
  }

  const attomObject = await env.RAW_PAYLOADS.get(`${cloudflareRecordRef}.attom.json`);
  if (attomObject) {
    const record: any = await attomObject.json();
    return record?.payload || {};
  }

  const intakeObject = await env.RAW_PAYLOADS.get(`${cloudflareRecordRef}.json`);
  if (intakeObject) {
    const record: any = await intakeObject.json();
    return record?.payload || {};
  }

  throw new Error(`Record not found for ${cloudflareRecordRef}.`);
}

export async function dncCompleteRoute(request: Request, env: Env): Promise<Response> {
  try {
    if (!isAuthorized(request, env)) {
      return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const input = await request.json() as DncCompleteRequest;
    const cloudflareRecordRef = clean(input.cloudflareRecordRef);
    const dncStatus = input.dnc_status;

    if (!cloudflareRecordRef || !/^[a-zA-Z0-9_-]{1,128}$/.test(cloudflareRecordRef)) {
      return Response.json({ ok: false, error: 'cloudflareRecordRef is required.' }, { status: 400 });
    }

    if (dncStatus !== 'clear' && dncStatus !== 'blocked' && dncStatus !== 'direct_mail_only') {
      return Response.json({ ok: false, error: 'dnc_status must be clear, blocked, or direct_mail_only.' }, { status: 400 });
    }

    if (!clean(input.provider) || !clean(input.result_id)) {
      return Response.json({ ok: false, error: 'provider and result_id are required as unverified evidence references.' }, { status: 400 });
    }

    const payload = await readProcessedPayload(env, cloudflareRecordRef);
    const normalized = normalizeLead(payload, cloudflareRecordRef);
    const scored = scoreLead(normalized);
    const compliance = evaluateCompliance(scored);
    const compliantLead = applyComplianceDecision(scored, compliance);
    const routedLead = holdScreeningLead({
      ...compliantLead,
      complianceStatus: dncStatus === 'blocked' ? 'blocked' : compliantLead.complianceStatus,
      tags: [...compliantLead.tags, ...(Array.isArray(input.tags) ? input.tags.map(String) : [])]
    });
    const importDecision = {
      ...await evaluateImportPolicy(env, routedLead), allowGhlSync: false,
      reason: 'Screening callbacks record unverified evidence only; separate CRM approval and downstream verification are required.'
    };
    const ghl = { ok: false, error: importDecision.reason };
    await storeImportHold(env, cloudflareRecordRef, routedLead, importDecision);
    const route = 'admin_hold';
    const evidenceRef = await storeScreeningEvidence(env, cloudflareRecordRef, 'dnc', {
      completedAt: new Date().toISOString(),
      input: { cloudflareRecordRef, dnc_status: dncStatus, provider: input.provider, result_id: input.result_id, notes: input.notes, tags: input.tags || [] },
      route, screening_result: dncStatus, payload, importPolicy: importDecision, ghl
    });

    return Response.json({
      ok: true,
      cloudflareRecordRef,
      route,
      ghl,
      importPolicy: importDecision,
      evidenceRef,
      providerVerified: false,
      screening_result: dncStatus,
      lead: routedLead
    });
  } catch (error) {
    return Response.json({
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown DNC completion error'
    }, { status: 500 });
  }
}
