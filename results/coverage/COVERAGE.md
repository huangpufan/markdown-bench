# Formal FSM Coverage Audit

Coverage measures the scenarios represented by the corpus. Each case contributes at most one hit per transition. The JSON receipt lists up to five witness IDs in lexical order.

States are covered by an incident witnessed transition or a dedicated state predicate. T4 also checks the benign controls against the preservation oracle. The overall rates use the summed numerators and denominators.

The receipt timestamp is the latest corpus input modification time, or SOURCE_DATE_EPOCH when supplied.

| Track | States | State coverage | Transitions | Transition coverage |
| --- | ---: | ---: | ---: | ---: |
| T1 | 36/36 | 100.00% | 46/46 | 100.00% |
| T2 | 17/17 | 100.00% | 25/25 | 100.00% |
| T3 | 6/6 | 100.00% | 58/58 | 100.00% |
| T4 | 27/27 | 100.00% | 44/44 | 100.00% |
| Overall | 86/86 | 100.00% | 173/173 | 100.00% |

## Category breakdown

| Track | Category | Covered / total | Rate |
| --- | --- | ---: | ---: |
| T1 | block_nesting | 11/11 | 100.00% |
| T1 | block_interruption | 7/7 | 100.00% |
| T1 | inline_grammar | 13/13 | 100.00% |
| T1 | dialects_and_extensions | 15/15 | 100.00% |
| T2 | source_preservation | 18/18 | 100.00% |
| T2 | edit_and_convergence | 3/3 | 100.00% |
| T2 | html2md_clipboard | 4/4 | 100.00% |
| T3 | D1_blocks | 26/26 | 100.00% |
| T3 | D2_clipboard_selection | 10/10 | 100.00% |
| T3 | D3_geometry | 4/4 | 100.00% |
| T3 | D4_ime_unicode | 7/7 | 100.00% |
| T3 | D5_structured_fidelity | 6/6 | 100.00% |
| T3 | D6_resilience_fuzz | 5/5 | 100.00% |
| T4 | T4_1_pathological | 16/16 | 100.00% |
| T4 | T4_2_security | 16/16 | 100.00% |
| T4 | T4_4_streaming | 12/12 | 100.00% |

## Uncovered states

- T1 — none
- T2 — none
- T3 — none
- T4 — none

## Uncovered Transitions (Actionable Gap List)

| Track | Transition | Category | Missing case |
| --- | --- | --- | --- |
