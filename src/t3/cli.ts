import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { adapters, buildReceipt, launchBrowser, leaderboard, readCases, runCase, startServer,
  type Receipt, type Outcome } from './index.js';

async function main() {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    adapter: { type: 'string', default: 'all' }, out: { type: 'string', default: 'results/t3' }
  } });
  const chosen = adapters.filter(a => values.adapter === 'all' || a.profile.adapter_id === values.adapter);
  if (positionals.join(' ') !== 'run' || !chosen.length) throw Error('Expected run --adapter all|<id> --out <directory>');
  const cases = readCases();
  const receipts: Receipt[] = [];
  const server = await startServer();
  try {
    const browser = await launchBrowser();
    try {
      await mkdir(values.out!, { recursive: true });
      for (const adapter of chosen) {
        const outcomes: Outcome[] = [];
        for (const c of cases) outcomes.push(await runCase(browser, server.url, adapter, c));
        const receipt = buildReceipt(cases, adapter.profile, browser.version(), outcomes);
        receipts.push(receipt);
        await writeFile(join(values.out!, adapter.profile.adapter_id + '.receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
        if (!receipt.accepted) process.exitCode = 1;
      }
      const report = leaderboard(receipts);
      await writeFile(join(values.out!, 'LEADERBOARD.md'), report);
      console.log(report);
    } finally { await browser.close(); }
  } finally { await server.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
