import type { Case, Profile } from '../src/core/types.js';
export const sample: Case = {
  id: 't1:sample', track: 'T1', subtrack: 'dialect-probes', dedup_key: 'clean#test', dialect: 'commonmark',
  required_features: [], direction: 'md->html', equivalence_mode: 'html_semantic',
  provenance: { clean_room: true, upstream_repo: null, upstream_commit: null, upstream_path: 'corpora/clean-room/t1-dialect-probes.json',
    upstream_id: 'sample', license: 'MIT' }, title: 'Sample', section: 'paragraph', options: {}, notes: '',
  input: { markdown: 'pier' }, expected: { html: '<p>pier</p>' }
};
export const profile: Profile = { adapter_id: 'sample', name: 'Sample', version: '1', package_name: 'fixture',
  category: 'parser', tracks: ['T1'], dialect: 'gfm', supported_features: [], equivalence_modes: ['html_semantic'],
  roundtrip_policy: 'n/a', known_divergences: [] };
