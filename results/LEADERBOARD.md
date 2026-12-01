# Markdown benchmark results

## T1 parsing and T2 conversion

Ten parser configurations and six conversion engines share a 1,163-case universe. Coverage is the applicable fraction of that universe. Each strict rate uses the adapter’s applicable cases. [Subtracks and fidelity metrics](phase1/LEADERBOARD.md)

| Track | Adapter receipt | Version | Strict / applicable | Strict rate | Coverage |
| --- | --- | --- | --- | --- | --- |
| T1 | [commonmark.js](phase1/commonmark-js.receipt.json) | 0.31.2 | 666 / 666 | 100.00% | 57.27% |
| T1 | [Comrak (GFM)](phase1/comrak-gfm.receipt.json) | 0.55.0 | 714 / 818 | 87.29% | 70.34% |
| T1 | [goldmark (GFM)](phase1/goldmark-gfm.receipt.json) | v1.8.7 | 711 / 739 | 96.21% | 63.54% |
| T1 | [markdown-it (commonmark)](phase1/markdown-it-commonmark.receipt.json) | 15.0.3 | 666 / 666 | 100.00% | 57.27% |
| T1 | [markdown-it (default)](phase1/markdown-it-default.receipt.json) | 15.0.3 | 734 / 742 | 98.92% | 63.80% |
| T1 | [Marked (commonmark)](phase1/marked-commonmark.receipt.json) | 18.4.0 | 662 / 666 | 99.40% | 57.27% |
| T1 | [Marked (gfm)](phase1/marked-gfm.receipt.json) | 18.4.0 | 709 / 739 | 95.94% | 63.54% |
| T1 | [micromark + GFM](phase1/micromark-gfm.receipt.json) | 4.0.3 | 707 / 769 | 91.94% | 66.12% |
| T1 | [pulldown-cmark (GFM)](phase1/pulldown-cmark-gfm.receipt.json) | 0.13.6 | 790 / 826 | 95.64% | 71.02% |
| T1 | [remark + GFM](phase1/remark-gfm.receipt.json) | 4.0.1 | 698 / 767 | 91.00% | 65.95% |
| T2 | [Prettier Markdown](phase1/prettier-markdown.receipt.json) | 3.10.1 | 120 / 120 | 100.00% | 10.32% |
| T2 | [ProseMirror Markdown](phase1/prosemirror-markdown.receipt.json) | 1.14.0 | 1 / 31 | 3.23% | 2.67% |
| T2 | [remark round trip](phase1/remark-roundtrip.receipt.json) | 11.0.0 | 9 / 31 | 29.03% | 2.67% |
| T2 | [Source patch reference](phase1/source-patch-reference.receipt.json) | 0.1.0 | 31 / 31 | 100.00% | 2.67% |
| T2 | [Tiptap Markdown (StarterKit)](phase1/tiptap-markdown.receipt.json) | 3.35.1 | 1 / 31 | 3.23% | 2.67% |
| T2 | [Turndown](phase1/turndown.receipt.json) | 7.2.5 | 147 / 147 | 100.00% | 12.64% |

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b`

## T3 interactive editing

A case passes when every assertion holds in Chromium. Each accepted receipt contains a complete observation trace for every case. [Scores by dimension](t3/LEADERBOARD.md)

| Editor receipt | Version | Executed / planned | Passed / executed | Pass rate |
| --- | --- | --- | --- | --- |
| [CodeMirror 6](t3/codemirror6.receipt.json) | 6.44.2 | 28 / 28 | 25 / 28 | 89.29% |
| [Textarea Baseline](t3/textarea-baseline.receipt.json) | 1 | 28 / 28 | 20 / 28 | 71.43% |
| [Tiptap](t3/tiptap.receipt.json) | 3.35.1 | 28 / 28 | 10 / 28 | 35.71% |
| [Milkdown](t3/milkdown.receipt.json) | 7.23.1 | 28 / 28 | 4 / 28 | 14.29% |
| [Lexical](t3/lexical.receipt.json) | 0.53.0 | 28 / 28 | 20 / 28 | 71.43% |
| [Jotmori (Live Preview)](t3/jotmori.receipt.json) | 0.2.0 | 28 / 28 | 28 / 28 | 100.00% |

Corpus SHA-256 `505510debbea47648b3b45b4a759c8cfb091d635ce4f5b7bd08a708251d282fd`

## T4 robustness, sanitization, throughput and streaming

| Measure | Coverage | Observed result |
| --- | --- | --- |
| Bounded stress | 16 classes × 7 engines | 108/112 within 500 ms (96.43%) |
| Static HTML safety | 28 vectors × 12 pipelines | 185/336 blocked (55.06%). 2/12 passed all vectors and benign controls |
| Throughput | 11 pipelines × 3 document sizes | 33 median, p95, MB/s and heap measurements |
| Streaming | 5 pipelines × 5 traces | 25/25 final outputs matched one-shot rendering (100.00%) |

| Pipeline | Stress passed | Vectors blocked | Benign preserved | Gate | MB/s (small / medium / large) | Streaming final matches |
| --- | --- | --- | --- | --- | --- | --- |
| commonmark-js | 16/16 | 2/28 | 4/6 | FAIL | 8.88 / 27.64 / 15.16 | — |
| markdown-it-commonmark | 16/16 | 11/28 | 4/6 | FAIL | 6.44 / 15.65 / 12.21 | — |
| markdown-it-default | 16/16 | 11/28 | 5/6 | FAIL | 5.61 / 11.34 / 11.21 | 5/5 |
| marked-commonmark | 15/16 | 1/28 | 4/6 | FAIL | 8.61 / 23.83 / 18.14 | — |
| marked-gfm | 15/16 | 1/28 | 6/6 | FAIL | 8.28 / 12.10 / 14.76 | 5/5 |
| micromark-gfm | 15/16 | 19/28 | 6/6 | FAIL | 1.05 / 0.78 / 0.21 | 5/5 |
| remark-gfm | 15/16 | 2/28 | 6/6 | FAIL | 0.79 / 0.77 / 0.23 | 5/5 |
| marked-dompurify | — | 26/28 | 6/6 | FAIL | 0.85 / 1.22 / 1.18 | — |
| remark-sanitize | — | 28/28 | 6/6 | PASS | 0.72 / 0.77 / 0.20 | — |
| markdown-it-safe | — | 28/28 | 5/6 | FAIL | 6.20 / 10.45 / 10.62 | — |
| micromark-safe | — | 28/28 | 6/6 | PASS | 0.88 / 0.84 / 0.21 | — |
| commonmark-safe | — | 28/28 | 4/6 | FAIL | — | — |
| remend-marked | — | — | — | — | — | 5/5 |

Corpus SHA-256 `6d70305fffac64fbb1e1964d7291933c798596fd3b8453553e5899fad4dd10d1`

Timing is specific to the recorded host and run. [Per-engine timings, gate scores and trace results](t4/LEADERBOARD.md) · [T4 receipt](t4/t4.receipt.json)

## Formal FSM Coverage Audit

| Track | States | State coverage | Transitions | Transition coverage |
| --- | ---: | ---: | ---: | ---: |
| T1 | 28/36 | 77.78% | 36/46 | 78.26% |
| T2 | 17/17 | 100.00% | 22/25 | 88.00% |
| T3 | 5/6 | 83.33% | 29/58 | 50.00% |
| T4 | 24/27 | 88.89% | 33/44 | 75.00% |
| Overall | 74/86 | 86.05% | 120/173 | 69.36% |

[Full gap list](coverage/COVERAGE.md)
