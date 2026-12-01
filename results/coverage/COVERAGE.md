# Formal FSM Coverage Audit

Coverage measures the scenarios represented by the corpus. Each case contributes at most one hit per transition. The JSON receipt lists up to five witness IDs in lexical order.

States are covered by an incident witnessed transition or a dedicated state predicate. T4 also checks the benign controls against the preservation oracle. The overall rates use the summed numerators and denominators.

The receipt timestamp is the latest corpus input modification time, or SOURCE_DATE_EPOCH when supplied.

| Track | States | State coverage | Transitions | Transition coverage |
| --- | ---: | ---: | ---: | ---: |
| T1 | 28/36 | 77.78% | 36/46 | 78.26% |
| T2 | 17/17 | 100.00% | 22/25 | 88.00% |
| T3 | 5/6 | 83.33% | 29/58 | 50.00% |
| T4 | 24/27 | 88.89% | 33/44 | 75.00% |
| Overall | 74/86 | 86.05% | 120/173 | 69.36% |

## Category breakdown

| Track | Category | Covered / total | Rate |
| --- | --- | ---: | ---: |
| T1 | block_nesting | 11/11 | 100.00% |
| T1 | block_interruption | 7/7 | 100.00% |
| T1 | inline_grammar | 12/13 | 92.31% |
| T1 | dialects_and_extensions | 6/15 | 40.00% |
| T2 | source_preservation | 18/18 | 100.00% |
| T2 | edit_and_convergence | 3/3 | 100.00% |
| T2 | html2md_clipboard | 1/4 | 25.00% |
| T3 | D1_blocks | 10/26 | 38.46% |
| T3 | D2_clipboard_selection | 5/10 | 50.00% |
| T3 | D3_geometry | 3/4 | 75.00% |
| T3 | D4_ime_unicode | 4/7 | 57.14% |
| T3 | D5_structured_fidelity | 3/6 | 50.00% |
| T3 | D6_resilience_fuzz | 4/5 | 80.00% |
| T4 | T4_1_pathological | 12/16 | 75.00% |
| T4 | T4_2_security | 13/16 | 81.25% |
| T4 | T4_4_streaming | 8/12 | 66.67% |

## Uncovered states

- T1 — alert, annotation, attributes, callout, definition, directive, script, unicode
- T2 — none
- T3 — SOURCE_ALL
- T4 — css, math, named_property

## Uncovered Transitions (Actionable Gap List)

| Track | Transition | Category | Missing case |
| --- | --- | --- | --- |
| T1 | table_empty_cell_and_align | inline_grammar | table → table_cell (table empty cell and align) |
| T1 | toml_frontmatter | dialects_and_extensions | document → metadata (toml frontmatter) |
| T1 | github_alerts_callout | dialects_and_extensions | blockquote → alert (github alerts callout) |
| T1 | obsidian_callout_foldable | dialects_and_extensions | blockquote → callout (obsidian callout foldable) |
| T1 | definition_list | dialects_and_extensions | paragraph → definition (definition list) |
| T1 | heading_attributes | dialects_and_extensions | atx_heading → attributes (heading attributes) |
| T1 | fenced_directive_container | dialects_and_extensions | document → directive (fenced directive container) |
| T1 | subscript_or_superscript | dialects_and_extensions | paragraph → script (subscript or superscript) |
| T1 | ofm_highlight_or_comment | dialects_and_extensions | paragraph → annotation (ofm highlight or comment) |
| T1 | unicode_cjk_emoji_zwj_crlf | dialects_and_extensions | document → unicode (unicode cjk emoji zwj crlf) |
| T2 | dirty_clipboard_google_docs | html2md_clipboard | clipboard_html → markdown (dirty clipboard google docs) |
| T2 | dirty_clipboard_notion_feishu_word | html2md_clipboard | clipboard_html → markdown (dirty clipboard notion feishu word) |
| T2 | dirty_clipboard_github_confluence_table | html2md_clipboard | clipboard_html → markdown (dirty clipboard github confluence table) |
| T3 | task_unchecked_mid_enter | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (task unchecked mid enter) |
| T3 | nested_quote_enter | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (nested quote enter) |
| T3 | shift_enter_softbreak | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (shift enter softbreak) |
| T3 | backspace_unwrap_ordered | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (backspace unwrap ordered) |
| T3 | backspace_unwrap_task | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (backspace unwrap task) |
| T3 | backspace_unwrap_quote | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (backspace unwrap quote) |
| T3 | backspace_merge_paragraph | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (backspace merge paragraph) |
| T3 | delete_forward_boundary | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (delete forward boundary) |
| T3 | tab_indent_bullet | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (tab indent bullet) |
| T3 | tab_indent_task | D1_blocks | LOCAL_EDIT → LOCAL_EDIT (tab indent task) |
| T3 | arrow_up_cross_block | D1_blocks | LOCAL_EDIT → BOUNDARY (arrow up cross block) |
| T3 | inline_toggle_italic | D1_blocks | SELECTION → SELECTION (inline toggle italic) |
| T3 | inline_toggle_code | D1_blocks | SELECTION → SELECTION (inline toggle code) |
| T3 | inline_toggle_strike | D1_blocks | SELECTION → SELECTION (inline toggle strike) |
| T3 | inline_nested_format | D1_blocks | SELECTION → SELECTION (inline nested format) |
| T3 | task_checkbox_toggle | D1_blocks | READING → LOCAL_EDIT (task checkbox toggle) |
| T3 | paste_multiblock_into_para | D2_clipboard_selection | LOCAL_EDIT → LOCAL_EDIT (paste multiblock into para) |
| T3 | paste_multiblock_into_list | D2_clipboard_selection | LOCAL_EDIT → LOCAL_EDIT (paste multiblock into list) |
| T3 | cross_block_selection_delete | D2_clipboard_selection | SELECTION → LOCAL_EDIT (cross block selection delete) |
| T3 | cross_block_selection_replace | D2_clipboard_selection | SELECTION → LOCAL_EDIT (cross block selection replace) |
| T3 | ctrl_a_whole_source_edit | D2_clipboard_selection | SOURCE_ALL → LOCAL_EDIT (ctrl a whole source edit) |
| T3 | viewport_resize_while_editing | D3_geometry | LOCAL_EDIT → LOCAL_EDIT (viewport resize while editing) |
| T3 | ime_commit_in_table_or_code | D4_ime_unicode | COMPOSITION → LOCAL_EDIT (ime commit in table or code) |
| T3 | ime_shortcut_guard | D4_ime_unicode | COMPOSITION → COMPOSITION (ime shortcut guard) |
| T3 | ime_blur_boundary | D4_ime_unicode | COMPOSITION → READING (ime blur boundary) |
| T3 | table_empty_cell_edit | D5_structured_fidelity | LOCAL_EDIT → LOCAL_EDIT (table empty cell edit) |
| T3 | fenced_code_empty_edit | D5_structured_fidelity | LOCAL_EDIT → LOCAL_EDIT (fenced code empty edit) |
| T3 | frontmatter_or_crlf_preserved | D5_structured_fidelity | LOCAL_EDIT → LOCAL_EDIT (frontmatter or crlf preserved) |
| T3 | pathological_open_and_edit | D6_resilience_fuzz | LOCAL_EDIT → LOCAL_EDIT (pathological open and edit) |
| T4 | nested_emphasis_underscore | T4_1_pathological | scaled_input → delimiter_run (nested emphasis underscore) |
| T4 | pipe_table_cols | T4_1_pathological | scaled_input → table (pipe table cols) |
| T4 | autolink_domain_storm | T4_1_pathological | scaled_input → autolink (autolink domain storm) |
| T4 | mixed_container_or_footnote_nesting | T4_1_pathological | scaled_input → container (mixed container or footnote nesting) |
| T4 | foreign_mathml_mxss | T4_2_security | untrusted_markdown → foreign (foreign mathml mxss) |
| T4 | dom_clobbering | T4_2_security | untrusted_markdown → named_property (dom clobbering) |
| T4 | css_ui_redressing | T4_2_security | untrusted_markdown → css (css ui redressing) |
| T4 | unclosed_tilde_fence | T4_4_streaming | chunk_boundary → fence (unclosed tilde fence) |
| T4 | unclosed_emphasis | T4_4_streaming | chunk_boundary → inline (unclosed emphasis) |
| T4 | partial_math_expression | T4_4_streaming | chunk_boundary → math (partial math expression) |
| T4 | partial_html_tag | T4_4_streaming | chunk_boundary → html (partial html tag) |
