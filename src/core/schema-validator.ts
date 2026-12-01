import { readFileSync } from 'node:fs';
import { Ajv } from 'ajv';
import formats from 'ajv-formats';
import type { Case, Profile, Receipt } from './types.js';

const ajv = new Ajv({ strict: true, allErrors: true });
formats.default(ajv);
function compile<T>(name: string) {
  return ajv.compile<T>(JSON.parse(readFileSync(new URL(`../../schemas/${name}.schema.json`, import.meta.url), 'utf8')));
}
export const validateCase = compile<Case>('case');
export const validateProfile = compile<Profile>('profile');
export const validateReceipt = compile<Receipt>('receipt');

export function assertCase(value: unknown): asserts value is Case {
  if (!validateCase(value)) throw new Error(ajv.errorsText(validateCase.errors));
}
