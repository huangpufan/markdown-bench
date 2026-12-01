import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const native = fileURLToPath(new URL('../adapters/native/', import.meta.url));
const rust = join(native, 'rust-parsers');
const go = join(native, 'go-goldmark');
const bin = join(native, 'bin');
const suffix = process.platform === 'win32' ? '.exe' : '';
const crates = ['comrak', 'pulldown-cmark'];
const goldmark = 'github.com/yuin/goldmark';

mkdirSync(bin, { recursive: true });
execFileSync('cargo', ['build', '--release', '--locked', '--target-dir', 'target'], { cwd: rust, stdio: 'inherit' });
execFileSync('go', ['build', '-mod=readonly', '-o', join(bin, 'goldmark-adapter' + suffix), '.'], { cwd: go, stdio: 'inherit' });
for (const crate of crates) {
  const file = crate + '-adapter' + suffix;
  copyFileSync(join(rust, 'target', 'release', file), join(bin, file));
}

// Let the toolchains read the resolved versions in Cargo.lock and go.mod.
const metadata = JSON.parse(execFileSync('cargo', ['metadata', '--locked', '--offline', '--format-version', '1'], {
  cwd: rust, encoding: 'utf8',
}));
const versions = Object.fromEntries(crates.map(crate => [crate, metadata.packages.find(p => p.name === crate).version]));
versions[goldmark] = execFileSync('go', ['list', '-mod=readonly', '-m', '-f', '{{.Version}}', goldmark], {
  cwd: go, encoding: 'utf8',
}).trim();
writeFileSync(join(native, 'versions.json'), JSON.stringify(versions, null, 2) + '\n');
