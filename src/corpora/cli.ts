import { fileURLToPath } from 'node:url';
import { sync } from './manifest.js';
import { build } from './build.js';
import { auditLicenses } from '../core/license-audit.js';

const root = fileURLToPath(new URL('../../corpora', import.meta.url));
switch (process.argv[2]) {
  case 'sync': console.log('Verified pinned files:', await sync(root)); break;
  case 'build': {
    const index = build(root);
    console.log(index.total, 'cases;', index.duplicates.length, 'mirrors;', index.corpus_digest);
    break;
  }
  case 'audit': console.log('Audited cases:', auditLicenses(root).length); break;
  default: throw new Error('Expected sync, build or audit');
}
