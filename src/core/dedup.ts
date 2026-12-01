import type { Case } from './types.js';

export interface Duplicate { dedup_key: string; retained_id: string; discarded_id: string }
/** Inputs arrive in canonical-source priority order. Distinct IDs may cite one canonical example. */
export function deduplicate(candidates: Case[]) {
  const ids = new Set<string>();
  const retained = new Map<string, Case>();
  const duplicates: Duplicate[] = [];
  for (const c of candidates) {
    if (ids.has(c.id)) throw new Error('Duplicate case ID: ' + c.id);
    ids.add(c.id);
    const first = retained.get(c.dedup_key);
    if (first) duplicates.push({ dedup_key: c.dedup_key, retained_id: first.id, discarded_id: c.id });
    else retained.set(c.dedup_key, c);
  }
  return { cases: [...retained.values()], duplicates };
}
