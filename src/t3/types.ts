export const dimensions = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'] as const;
export type Dimension = typeof dimensions[number];
export type Capability = 'basic_typing' | 'structured_block_editing' | 'inline_shortcuts' |
  'clipboard_paste' | 'zero_jump_geometry' | 'cjk_ime' | 'table_editing' | 'codeblock_editing' |
  'undo_redo' | 'reopen_persistence' | 'state_machine_fuzz';
export interface T3Profile {
  adapter_id: string;
  name: string;
  version: string;
  package_name: string;
  paradigm: 'source' | 'split' | 'live_preview' | 'model_wysiwyg';
  roundtrip_policy: 'lossless_source' | 'canonical_format' | 'semantic_ast' | 'lossy_declared';
  capabilities: Capability[];
}
export type Position = 'start' | 'end' | 'middle' | number;
export interface T3BrowserBridge {
  readonly ready: boolean;
  load(markdown: string): Promise<void>;
  exportMarkdown(): Promise<string>;
  reopen(markdown: string): Promise<void>;
  focusText(needle: string, position?: Position): Promise<{ x: number; y: number }>;
  getScrollContainerSelector(): string;
  getEditorRootSelector(): string;
  getDiagnostics?(): { mode?: string; revision?: number; lastSaved?: string };
}
declare global {
  interface Window { __MB_T3__: T3BrowserBridge; __XSS_PWNED__?: unknown }
}
export type ClickTarget = 'checkbox' | 'emptyCell' | 'emptyCode';
export type Step = { op: 'anchor'; needle: string; position: Position } |
  { op: 'click'; needle: string; position: Position; target?: ClickTarget } |
  { op: 'resize'; width: number; height: number } |
  { op: 'type' | 'press' | 'paste' | 'compose'; text: string } |
  { op: 'ime'; composing: string; commit: string } |
  { op: 'reopen' | 'export' | 'blur' };
export type Assertion = ({ kind: 'exact' | 'contains' | 'pattern' | 'same' | 'unrelated' | 'sameStructure' | 'composition'; value: string } |
  { kind: 'noOverflow' | 'anchorStable' | 'safe' | 'noErrors' | 'validText' }) & { at?: number };
export interface T3Case {
  id: string; dimension: Dimension; title: string; required_capabilities: Capability[];
  initial_markdown: string; viewport?: { width: number; height: number }; seed?: number;
  steps: Step[]; assertions: Assertion[];
}
export interface Observation {
  markdown: string; overflow: number; scrollDelta: number | null; targetVisible: boolean;
  safe: boolean; errors: string[]; compositions: string[];
}
export interface Outcome {
  case_id: string; status: 'passed' | 'failed' | 'errored' | 'timed_out' | 'skipped';
  observations: Observation[]; detail: string[];
}
