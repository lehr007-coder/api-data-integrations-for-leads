import type { Env } from './ghl';
import type { NormalizedLead } from './types';

export function holdScreeningLead(lead: NormalizedLead): NormalizedLead {
  const unsafeTags = new Set(['api-feed-distribution-ready', 'compliance-approved', 'dnc-clear', 'dnc-check-complete']);
  return {
    ...lead,
    complianceStatus: lead.complianceStatus === 'blocked' ? 'blocked' : 'needs_review',
    tags: Array.from(new Set([...lead.tags.filter(tag => !unsafeTags.has(tag)), 'manual-review-required', 'screening-evidence-only']))
  };
}

export async function storeScreeningEvidence(
  env: Env, ref: string, kind: 'dnc' | 'skip-trace', record: Record<string, unknown>
): Promise<string> {
  const evidenceRef = `${ref}.screening/${kind}-${crypto.randomUUID()}.json`;
  const body = JSON.stringify({ ...record, evidenceRef, providerVerified: false, crm_write_performed: false }, null, 2);
  const options = { httpMetadata: { contentType: 'application/json' } };
  // Keep every receipt before updating the compatibility snapshot used by record reads.
  await env.RAW_PAYLOADS.put(evidenceRef, body, options);
  await env.RAW_PAYLOADS.put(`${ref}.${kind}-complete.json`, body, options);
  return evidenceRef;
}
