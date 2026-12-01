import type { Assertion, Step, T3Case } from '../t3/types.js';
import { grammar } from './grammar.js';
import { rules } from './types.js';

type Mode = 'READING' | 'LOCAL_EDIT' | 'SELECTION' | 'COMPOSITION' | 'SOURCE_ALL' | 'BOUNDARY';
type Context = ReturnType<typeof locate>;
function locate(md: string, offset: number) {
  const before = md.slice(0, offset).split('\n').at(-1)!,
    after = md.slice(offset).split('\n')[0];
  const line = before + after;
  const marker = /^\s*(?:(?:>\s*)+|#{1,6}\s+|(?:[-+*]|\d+[.)])\s+(?:\[[ xX]\]\s+)?)/.exec(line)?.[0] ?? '';
  const tree = grammar(md);
  const inside = (kind: 'tableCell' | 'code' | 'paragraph' | 'listItem' | 'blockquote' | 'heading') =>
    tree.nodes.find((n) => n.type === kind && n.position!.start.offset! <= offset && offset <= n.position!.end.offset!);
  const list = !!inside('listItem') && /^\s*(?:[-+*]|\d+[.)])\s+/.test(line);
  const cell = inside('tableCell'),
    code = inside('code');
  const blocks = tree.nodes.filter((n) => ['paragraph', 'heading', 'code', 'table'].includes(n.type));
  const current = blocks.findIndex((n) => n.position!.start.offset! <= offset && offset <= n.position!.end.offset!);
  const lineNumber = md.slice(0, offset).split('\n').length;
  const previousBlock = current > 0 && lineNumber === blocks[current].position!.start.line;
  const nextBlock = current >= 0 && current < blocks.length - 1 && lineNumber === blocks[current].position!.end.line;
  return {
    before,
    after,
    line,
    previousBlock,
    nextBlock,
    list,
    marker,
    start: before === marker,
    mid: before.length > marker.length && !!after,
    end: !after,
    task: list && /^\s*[-*+] \[[ xX]\] /.test(line),
    ordered: list && /^\s*\d+[.)] /.test(line),
    bullet: list && /^\s*[-+*] (?!\[[ xX]\] )/.test(line),
    quote: !!inside('blockquote') && /^\s*>/.test(line),
    heading: !!inside('heading') && /^#{1,6} /.test(line),
    cell: !!cell,
    emptyCell: cell?.type === 'tableCell' && !cell.children.length,
    fence: !!code && /^ *(?:`{3,}|~{3,})/.test(tree.source(code)),
    emptyCode: code?.type === 'code' && !code.value,
    paragraph: !!inside('paragraph') && !list && !marker,
    prior: md.slice(0, offset - before.length),
    following: md.slice(offset + after.length)
  };
}
interface Frame {
  from: Mode;
  to: Mode;
  op: string;
  key: string;
  context?: Context;
  cross: boolean;
  index: number;
}
export function walkEditor(c: T3Case) {
  const frames: Frame[] = [];
  let doc = c.initial_markdown,
    offset = -1,
    cross = false;
  let context: Context | undefined;
  function emit(to: Mode, op: string, key: string, index: number) {
    frames.push({ from: frames.at(-1)?.to ?? 'READING', to, op, key, context, cross, index });
  }
  for (const [i, s] of c.steps.entries()) {
    const mode = frames.at(-1)?.to ?? 'READING';
    const key = 'text' in s ? s.text : '';
    if (s.op === 'click' || s.op === 'anchor') {
      const found = doc.indexOf(s.needle);
      offset =
        found < 0
          ? -1
          : found +
            (typeof s.position === 'number'
              ? s.position
              : s.position === 'start'
                ? 0
                : s.position === 'middle'
                  ? Math.floor(s.needle.length / 2)
                  : s.needle.length);
      context = offset < 0 ? undefined : locate(doc, offset);
      cross = false;
      if (context) emit('LOCAL_EDIT', s.op, s.needle, i);
      else emit('READING', 'unresolved_focus', s.needle, i);
    } else if (mode === 'READING') continue;
    else if (s.op === 'ime') {
      emit('COMPOSITION', 'compose', s.composing, i);
      emit('LOCAL_EDIT', 'commit', s.commit, i);
    } else if (s.op === 'compose') emit(key ? 'COMPOSITION' : 'LOCAL_EDIT', key ? 'compose' : 'cancel', key, i);
    else if (s.op === 'reopen' || s.op === 'blur' || key === 'Escape') {
      emit('READING', s.op, key, i);
      context = undefined;
      offset = -1;
    } else if (s.op === 'press' && /^(?:Control|Meta)\+a$/i.test(key)) emit('SOURCE_ALL', s.op, key, i);
    else if (s.op === 'press' && /Shift\+.*(?:Arrow|End|Home)/.test(key)) {
      cross =
        !!context &&
        ((/ArrowDown|Control\+Shift\+End/.test(key) && context.nextBlock) ||
          (/ArrowUp|Control\+Shift\+Home/.test(key) && context.previousBlock));
      emit('SELECTION', s.op, key, i);
    } else {
      let next: Mode = mode;
      if (
        s.op === 'press' &&
        /^Arrow(Up|Down)$/.test(key) &&
        context &&
        (key === 'ArrowUp' ? context.previousBlock : context.nextBlock)
      )
        next = 'BOUNDARY';
      if (
        s.op === 'type' ||
        s.op === 'paste' ||
        (mode === 'SELECTION' && /^(?:Delete|Backspace|Control\+End)$/.test(key))
      )
        next = 'LOCAL_EDIT';
      emit(next, s.op, key, i);
    }
    // Carry only cursor locations we can reconstruct from the source or a step oracle.
    if (s.op === 'type' || s.op === 'paste' || s.op === 'ime') {
      const inserted = s.op === 'ime' ? s.commit : s.text;
      if (offset >= 0 && frames.at(-1)?.from !== 'SELECTION' && frames.at(-1)?.from !== 'SOURCE_ALL') {
        doc = doc.slice(0, offset) + inserted + doc.slice(offset);
        offset += inserted.length;
        context = locate(doc, offset);
      } else context = undefined;
    } else if (s.op === 'press' && /^(Control\+End|Control\+Home)$/.test(key)) {
      offset = key.endsWith('End') ? doc.length : 0;
      context = locate(doc, offset);
    } else if (s.op === 'press' && /^(?:Enter|Backspace|Delete|ArrowUp|ArrowDown|Control\+[zy])$/.test(key)) {
      offset = -1;
      context = undefined;
    }
    const exact = c.assertions.find((a) => a.kind === 'exact' && a.at === i + 1);
    if (exact && 'value' in exact && exact.value !== doc) {
      doc = exact.value;
      offset = -1;
      context = undefined;
    }
  }
  return { ...c, frames };
}
type Input = ReturnType<typeof walkEditor>;
type Guard = (f: Frame, c: Input) => boolean;
const L = 'LOCAL_EDIT',
  S = 'SELECTION',
  R = 'READING',
  I = 'COMPOSITION';
function group(category: string) {
  return (id: string, from: Mode, to: Mode, guard: Guard) =>
    rules<Input>(category)(from, id, to, (c) =>
      c.frames.some(
        (f) =>
          f.from === from && f.to === to && c.assertions.some((a) => (a.at ?? c.steps.length) > f.index) && guard(f, c)
      )
    );
}
const d1 = group('D1_blocks'),
  d2 = group('D2_clipboard_selection'),
  d3 = group('D3_geometry');
const d4 = group('D4_ime_unicode'),
  d5 = group('D5_structured_fidelity'),
  d6 = group('D6_resilience_fuzz');
const press =
  (key: string, test: (ctx: Context) => boolean): Guard =>
  (f) =>
    f.op === 'press' && f.key === key && !!f.context && test(f.context);
const shortcut =
  (key: string): Guard =>
  (f) =>
    f.op === 'press' && f.key === key;
const asserted = (c: Input, kind: Assertion['kind'], i: number) =>
  c.assertions.some((a) => a.kind === kind && (a.at ?? c.steps.length) >= i + 1);
const earlier = (c: Input, i: number, test: (s: Step) => boolean) => c.steps.slice(0, i).some(test);
const savedAgain = (c: Input, i: number) =>
  c.assertions.some((a) => a.kind === 'same' && (a.at ?? c.steps.length) === i + 1 && Number(a.value) === i);
const typed = (s: Step) => s.op === 'type' || s.op === 'paste' || s.op === 'ime';
const paste =
  (test: (text: string, ctx: Context, c: Input, i: number) => boolean): Guard =>
  (f, c) =>
    f.op === 'paste' && !!f.context && test(f.key, f.context, c, f.index);
function geometry(width: number): Guard {
  return (f, c) => f.op === 'click' && c.viewport?.width === width && asserted(c, 'noOverflow', f.index);
}
export const t3 = [
  d1(
    'bullet_mid_enter',
    L,
    L,
    press('Enter', (p) => p.mid && p.bullet)
  ),
  d1(
    'ordered_mid_enter',
    L,
    L,
    press('Enter', (p) => p.mid && p.ordered)
  ),
  d1(
    'task_checked_mid_enter',
    L,
    L,
    press('Enter', (p) => p.mid && p.task && /\[[xX]\]/.test(p.marker))
  ),
  d1(
    'task_unchecked_mid_enter',
    L,
    L,
    press('Enter', (p) => p.mid && p.task && p.marker.includes('[ ]'))
  ),
  d1(
    'quote_mid_enter',
    L,
    L,
    press('Enter', (p) => p.mid && p.quote)
  ),
  d1(
    'nested_quote_enter',
    L,
    L,
    press('Enter', (p) => />\s*>/.test(p.marker))
  ),
  d1('shift_enter_softbreak', L, L, shortcut('Shift+Enter')),
  ...(['heading', 'bullet', 'ordered', 'task', 'quote'] as const).map((k) =>
    d1(
      'backspace_unwrap_' + k,
      L,
      L,
      press('Backspace', (p) => p.start && p[k])
    )
  ),
  d1(
    'backspace_merge_paragraph',
    L,
    L,
    press('Backspace', (p) => p.start && p.paragraph && !!p.prior.trim())
  ),
  d1(
    'delete_forward_boundary',
    L,
    L,
    press('Delete', (p) => p.end && !!p.following.trim())
  ),
  ...(['ordered', 'bullet', 'task'] as const).map((k) =>
    d1(
      'tab_indent_' + k,
      L,
      L,
      press('Tab', (p) => p[k])
    )
  ),
  d1(
    'shift_tab_outdent',
    L,
    L,
    press('Shift+Tab', (p) => p.list)
  ),
  d1('arrow_up_cross_block', L, 'BOUNDARY', shortcut('ArrowUp')),
  d1('arrow_down_cross_block', L, 'BOUNDARY', shortcut('ArrowDown')),
  ...Object.entries({ bold: 'Control+b', italic: 'Control+i', code: 'Control+e', strike: 'Control+Shift+s' }).map(
    ([k, v]) => d1('inline_toggle_' + k, S, S, shortcut(v))
  ),
  d1(
    'inline_nested_format',
    S,
    S,
    (f, c) =>
      /^Control\+[bi]$/.test(f.key) &&
      c.frames.some(
        (g) => g.index === f.index - 1 && g.from === S && g.key === (f.key.endsWith('i') ? 'Control+b' : 'Control+i')
      )
  ),
  d1(
    'task_checkbox_toggle',
    R,
    L,
    (f, c) =>
      f.op === 'click' &&
      !!f.context?.task &&
      /\[[ xX]\]/.test(f.key) &&
      c.assertions.some(
        (a) =>
          a.kind === 'exact' &&
          a.value === c.initial_markdown.replace(/\[([ xX])\]/, (_, v) => (v === ' ' ? '[x]' : '[ ]'))
      )
  ),
  d2(
    'paste_plain',
    L,
    L,
    paste((s) => !!s && !/[<>\n\r]/.test(s))
  ),
  d2(
    'paste_multiblock_into_para',
    L,
    L,
    paste((s, p) => /\n\s*\n/.test(s) && p.paragraph)
  ),
  d2(
    'paste_multiblock_into_list',
    L,
    L,
    paste((s, p) => /\n\s*\n/.test(s) && p.list)
  ),
  d2(
    'paste_crlf_normalize',
    L,
    L,
    paste(
      (s, p, c, i) =>
        /\r\n/.test(s) &&
        c.assertions.some(
          (a) => a.kind === 'exact' && (a.at ?? c.steps.length) > i && a.value.includes(s.replaceAll('\r\n', '\n'))
        )
    )
  ),
  d2(
    'paste_unicode_cjk_emoji',
    L,
    L,
    paste((s) => /\p{Script=Han}|\p{Extended_Pictographic}/u.test(s))
  ),
  d2(
    'paste_xss_sanitize',
    L,
    L,
    paste((s, p, c, i) => /<script\b|\son\w+\s*=/i.test(s) && asserted(c, 'safe', i))
  ),
  d2(
    'copy_paste_roundtrip',
    L,
    L,
    (f, c) =>
      f.key === 'Control+v' &&
      c.frames.some((g) => g.from === S && g.key === 'Control+c' && g.index < f.index) &&
      asserted(c, 'exact', f.index)
  ),
  d2('cross_block_selection_delete', S, L, (f) => f.cross && /^(Delete|Backspace)$/.test(f.key)),
  d2('cross_block_selection_replace', S, L, (f) => f.cross && f.op === 'type' && !!f.key),
  d2('ctrl_a_whole_source_edit', 'SOURCE_ALL', L, (f) => ['type', 'paste'].includes(f.op) && !!f.key),
  d3('viewport_narrow_360', R, L, geometry(360)),
  d3('viewport_wide_960', R, L, geometry(960)),
  d3(
    'long_doc_anchor_scroll_stability',
    R,
    L,
    (f, c) => f.op === 'anchor' && c.initial_markdown.split('\n').length >= 40 && asserted(c, 'anchorStable', f.index)
  ),
  d3('viewport_resize_while_editing', L, L, (f, c) => f.op === 'resize' && asserted(c, 'noOverflow', f.index)),
  d4('ime_commit_para', I, L, (f) => f.op === 'commit' && !!f.key && !!f.context?.paragraph),
  d4(
    'ime_cancel_no_mutation',
    I,
    L,
    (f, c) =>
      f.op === 'cancel' &&
      c.assertions.some(
        (a) => a.kind === 'exact' && a.value === c.initial_markdown && (a.at ?? c.steps.length) > f.index
      )
  ),
  d4(
    'ime_commit_in_list_or_quote',
    I,
    L,
    (f) => f.op === 'commit' && !!f.key && !!(f.context?.list || f.context?.quote)
  ),
  d4(
    'ime_commit_in_table_or_code',
    I,
    L,
    (f) => f.op === 'commit' && !!f.key && !!(f.context?.cell || f.context?.fence)
  ),
  d4(
    'ime_shortcut_guard',
    I,
    I,
    (f, c) => f.op === 'press' && /^(Control|Meta)\+/.test(f.key) && asserted(c, 'exact', f.index)
  ),
  d4('ime_blur_boundary', I, R, (f) => f.op === 'blur'),
  d4(
    'delete_zwj_family_emoji',
    L,
    L,
    press('Backspace', (p) => /\p{Extended_Pictographic}(?:\u200d\p{Extended_Pictographic})+$/u.test(p.before))
  ),
  d5(
    'table_cell_edit_reopen',
    L,
    R,
    (f, c) =>
      f.op === 'reopen' &&
      c.frames.some((g) => g.index === f.index - 1 && g.context?.cell && g.op === 'type') &&
      savedAgain(c, f.index)
  ),
  d5('table_empty_cell_edit', L, L, (f) => f.op === 'type' && !!f.context?.emptyCell),
  d5(
    'fenced_code_edit_backticks',
    L,
    L,
    (f, c) =>
      f.op === 'type' &&
      /`/.test(f.key) &&
      (!!f.context?.fence || c.frames.some((g) => g.index === f.index - 1 && g.key === 'Enter' && g.context?.fence))
  ),
  d5('fenced_code_empty_edit', L, L, (f) => f.op === 'type' && !!f.context?.emptyCode),
  d5(
    'untouched_lines_preserved',
    S,
    L,
    (f, c) => f.op === 'type' && asserted(c, 'unrelated', f.index) && c.initial_markdown.includes('\n')
  ),
  d5(
    'frontmatter_or_crlf_preserved',
    L,
    L,
    (f, c) =>
      f.op === 'type' &&
      c.assertions.some(
        (a) =>
          a.kind === 'exact' &&
          (a.at ?? c.steps.length) > f.index &&
          [/\r\n/, /^---\r?\n[\s\S]*?\r?\n---/].some((re) => {
            const match = c.initial_markdown.match(re);
            return !!match && a.value.includes(match[0]);
          })
      )
  ),
  d6('escape_or_blur_to_reading', L, R, (f) => f.key === 'Escape' || f.op === 'blur'),
  d6(
    'undo_redo_roundtrip',
    L,
    L,
    (f, c) =>
      /^(Control\+y|Control\+Shift\+z)$/.test(f.key) &&
      c.steps[f.index - 1]?.op === 'press' &&
      c.frames.some((g) => g.index === f.index - 1 && g.key === 'Control+z') &&
      asserted(c, 'same', f.index)
  ),
  d6('reopen_persistence', L, R, (f, c) => f.op === 'reopen' && earlier(c, f.index, typed) && savedAgain(c, f.index)),
  d6(
    'pathological_open_and_edit',
    L,
    L,
    (f, c) => f.op === 'type' && /(?:>\s*){32}|\[{64}/.test(c.initial_markdown) && asserted(c, 'noErrors', f.index)
  ),
  d6(
    'multi_step_fuzz_route',
    L,
    R,
    (f, c) =>
      f.op === 'reopen' &&
      Number.isInteger(c.seed) &&
      new Set(c.steps.slice(0, f.index).map((s) => s.op)).size >= 5 &&
      asserted(c, 'noErrors', f.index) &&
      asserted(c, 'validText', f.index)
  )
];
