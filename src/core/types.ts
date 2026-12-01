export type Track = 'T1' | 'T2' | 'T3' | 'T4';
export type Dialect = 'commonmark' | 'gfm' | 'ofm' | 'myst' | 'mdx' | 'pandoc' | 'mmd' | 'agnostic';
export type Direction = 'md->html' | 'html->md' | 'md->md:format' | 'md->md:roundtrip' | 'md->edit->md';
export type Mode = 'html_semantic' | 'byte_exact' | 'canonical_idempotent' | 'ast_semantic' | 'lossy_contract';
export interface Edit { start: number; end: number; replacement: string }
export interface Input { markdown?: string; html?: string; edit?: Edit }
export interface Case {
  id: string; track: Track; subtrack: string; dedup_key: string; dialect: Dialect;
  required_features: string[]; direction: Direction; equivalence_mode: Mode;
  provenance: { upstream_repo: string | null; upstream_commit: string | null; upstream_path: string;
    upstream_id: string; license: string; clean_room: boolean };
  section: string; title: string; input: Input;
  expected: { html?: string; markdown?: string; semantic_html?: string; preserve_unchanged_lines?: boolean };
  options: Record<string, unknown>; notes: string;
}
export interface Divergence { case_id: string; reason: string; category: string }
export interface Profile {
  adapter_id: string; name: string; version: string; package_name: string;
  category: 'parser' | 'formatter' | 'html2md' | 'editor_serializer' | 'interactive_editor';
  tracks: Track[]; dialect: Dialect; supported_features: string[]; equivalence_modes: Mode[];
  roundtrip_policy: 'lossless_source' | 'canonical_format' | 'semantic_ast' | 'lossy_declared' | 'n/a';
  known_divergences: Divergence[];
}
export interface Counts {
  universe_total: number; declared_applicable: number; coverage_rate: number | null;
  executed: number; passed_strict: number; strict_pass_rate: number | null;
  known_divergence: number; failed: number; errored: number; timed_out: number; skipped: number;
}
export interface Failure {
  case_id: string; status: 'failed' | 'errored' | 'timed_out' | 'skipped'; reason: string;
  expected?: string; actual?: string;
}
export interface Axes {
  byte_exact?: boolean; second_save_idempotent?: boolean;
  semantic_html_equivalent?: boolean; unrelated_lines_preserved?: boolean;
}
export type Outcome = { case_id: string; axes?: Axes } & (
  { status: 'passed_strict' } | Failure
);
export interface Receipt {
  schema_version: '1'; run_id: string; timestamp_utc: string; benchmark_version: string;
  corpus_digest_sha256: string; runtime: { node_version: string; platform: string; arch: string };
  adapter: Profile; summary: { overall: Counts; per_track: Record<string, Counts>; per_subtrack: Record<string, Counts> };
  accepted: boolean; rejection_reasons: string[];
  metrics: { byte_exact_rate: number | null; idempotency_rate: number | null;
    semantic_equiv_rate: number | null; unrelated_lines_preserved_rate: number | null };
  failures: Failure[]; known_divergence_hits: (Divergence & { expected: string; actual: string })[];
}
export interface AdapterRequest {
  direction: Direction; dialect: Dialect; input: Input; options: Record<string, unknown>;
}
export type Adapter = (request: AdapterRequest) => string | Promise<string>;
