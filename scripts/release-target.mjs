export function validateReleaseTarget(config, account, bindings) {
  if (account !== '0424a0a1799c8b3b7f0947a4e3a202ba') {
    throw new Error('release_account_mismatch');
  }
  const id = config.match(/binding\s*=\s*"DEDUPE_KV"\s+id\s*=\s*"([a-f0-9]{32})"/)?.[1];
  const existing = bindings.filter(binding => binding.name === 'DEDUPE_KV');
  if (!id || existing.length !== 1 || existing[0].type !== 'kv_namespace' || existing[0].namespace_id !== id) {
    throw new Error('release_namespace_mismatch');
  }
}
