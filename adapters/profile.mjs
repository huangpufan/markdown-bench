import { readFileSync } from 'node:fs';

function version(pkg) {
  const file = pkg === 'markdown-bench' ? '../package.json' : '../node_modules/' + pkg + '/package.json';
  return JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')).version;
}

export function makeProfile(adapter_id, name, package_name, category, dialect, supported_features) {
  const contracts = {
    parser: ['T1', 'n/a', ['html_semantic']],
    formatter: ['T2', 'canonical_format', ['canonical_idempotent']],
    html2md: ['T2', 'canonical_format', ['byte_exact', 'html_semantic']],
    editor_serializer: ['T2', 'semantic_ast', ['byte_exact', 'ast_semantic', 'html_semantic']],
  };
  const [track, roundtrip_policy, equivalence_modes] = contracts[category];
  return { adapter_id, name, package_name, version: version(package_name), category, tracks: [track],
    dialect, supported_features, equivalence_modes, roundtrip_policy, known_divergences: [] };
}

// JavaScript string indices are UTF-16 code units, including on CRLF input.
export function editedSource({ markdown, edit }) {
  return edit ? markdown.slice(0, edit.start) + edit.replacement + markdown.slice(edit.end) : markdown;
}
