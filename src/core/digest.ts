import { createHash } from 'node:crypto';
import type { Case } from './types.js';

export const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
export const jsonl = (rows: Case[]) => rows.map(row => JSON.stringify(row) + '\n').join('');
export function orderedCases(cases: Case[]) {
  return [...cases].sort((a, b) => (a?.id ?? '') < (b?.id ?? '') ? -1 : (a?.id ?? '') > (b?.id ?? '') ? 1 : 0);
}
export function corpusDigest(cases: Case[]) {
  return sha256(jsonl(orderedCases(cases)));
}
