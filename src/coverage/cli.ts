import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { parseArgs } from 'node:util';
import { runCoverageAudit, renderCoverageMarkdown, trackTable, validateCoverageReceipt } from './index.js';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', default: 'results/coverage' },
    root: { type: 'string', default: process.cwd() },
    'min-transition-rate': { type: 'string', default: '0' }
  }
});
const minimum = Number(values['min-transition-rate']);
if (
  positionals.join(' ') !== 'audit' ||
  !values['min-transition-rate']?.trim() ||
  !Number.isFinite(minimum) ||
  minimum < 0 ||
  minimum > 1
)
  throw Error('Usage: coverage:audit [--root directory] [--out directory] [--min-transition-rate 0..1]');
const receipt = runCoverageAudit(resolve(values.root!));
if (!validateCoverageReceipt(receipt)) throw Error(JSON.stringify(validateCoverageReceipt.errors));
const dir = resolve(values.out!);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'coverage.receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
writeFileSync(join(dir, 'COVERAGE.md'), renderCoverageMarkdown(receipt));
console.log(trackTable(receipt));
console.log(receipt.top_gaps.length + ' uncovered transitions. Full gap list in ' + join(dir, 'COVERAGE.md'));
if (receipt.overall.transition_coverage_rate < minimum) {
  console.error('Overall transition coverage is below ' + minimum);
  process.exitCode = 1;
}
