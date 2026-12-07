# markdown-bench

Different Markdown engines can agree on the document a reader sees and still disagree on what gets saved. This benchmark measures parsing, conversion and editing against the same pinned corpus and reports the result under each engine's declared capabilities. It is designed for choosing a parser for a dialect, a formatter for a repository, or a serializer for documents whose source matters.

All four tracks have published, accepted runs. The master leaderboard links each score to its receipt. [Master leaderboard](results/LEADERBOARD.md)

<!-- benchmark-results -->
## T1 parsing and T2 conversion

Ten parser configurations and six conversion engines share a 1,905-case universe. Coverage is the applicable fraction of that universe. Each strict rate uses the adapter’s applicable cases. [Subtracks and fidelity metrics](results/phase1/LEADERBOARD.md)

| Track | Adapter receipt | Version | Strict / applicable | Strict rate | Coverage |
| --- | --- | --- | --- | --- | --- |
| T1 | [commonmark.js](results/phase1/commonmark-js.receipt.json) | 0.31.2 | 975 / 980 | 99.49% | 51.44% |
| T1 | [Comrak (GFM)](results/phase1/comrak-gfm.receipt.json) | 0.55.0 | 1086 / 1245 | 87.23% | 65.35% |
| T1 | [goldmark (GFM)](results/phase1/goldmark-gfm.receipt.json) | v1.8.7 | 1047 / 1154 | 90.73% | 60.58% |
| T1 | [markdown-it (commonmark)](results/phase1/markdown-it-commonmark.receipt.json) | 15.0.3 | 965 / 980 | 98.47% | 51.44% |
| T1 | [markdown-it (default)](results/phase1/markdown-it-default.receipt.json) | 15.0.3 | 1078 / 1148 | 93.90% | 60.26% |
| T1 | [Marked (commonmark)](results/phase1/marked-commonmark.receipt.json) | 18.4.0 | 926 / 980 | 94.49% | 51.44% |
| T1 | [Marked (gfm)](results/phase1/marked-gfm.receipt.json) | 18.4.0 | 1042 / 1154 | 90.29% | 60.58% |
| T1 | [micromark + GFM](results/phase1/micromark-gfm.receipt.json) | 4.0.3 | 1068 / 1195 | 89.37% | 62.73% |
| T1 | [pulldown-cmark (GFM)](results/phase1/pulldown-cmark-gfm.receipt.json) | 0.13.6 | 1145 / 1253 | 91.38% | 65.77% |
| T1 | [remark + GFM](results/phase1/remark-gfm.receipt.json) | 4.0.1 | 1046 / 1193 | 87.68% | 62.62% |
| T2 | [Prettier Markdown](results/phase1/prettier-markdown.receipt.json) | 3.10.1 | 120 / 120 | 100.00% | 6.30% |
| T2 | [ProseMirror Markdown](results/phase1/prosemirror-markdown.receipt.json) | 1.14.0 | 1 / 39 | 2.56% | 2.05% |
| T2 | [remark round trip](results/phase1/remark-roundtrip.receipt.json) | 11.0.0 | 13 / 39 | 33.33% | 2.05% |
| T2 | [Source patch reference](results/phase1/source-patch-reference.receipt.json) | 0.1.0 | 39 / 39 | 100.00% | 2.05% |
| T2 | [Tiptap Markdown (StarterKit)](results/phase1/tiptap-markdown.receipt.json) | 3.35.1 | 1 / 39 | 2.56% | 2.05% |
| T2 | [Turndown](results/phase1/turndown.receipt.json) | 7.2.5 | 152 / 158 | 96.20% | 8.29% |

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad`

## T3 interactive editing

A case passes when every assertion holds in Chromium. Each accepted receipt contains a complete observation trace for every case. [Scores by dimension](results/t3/LEADERBOARD.md)

| Editor receipt | Version | Executed / planned | Passed / executed | Pass rate |
| --- | --- | --- | --- | --- |
| [CodeMirror 6](results/t3/codemirror6.receipt.json) | 6.44.2 | 61 / 61 | 45 / 61 | 73.77% |
| [Textarea Baseline](results/t3/textarea-baseline.receipt.json) | 1 | 61 / 61 | 36 / 61 | 59.02% |
| [Tiptap](results/t3/tiptap.receipt.json) | 3.35.1 | 61 / 61 | 33 / 61 | 54.10% |
| [Milkdown](results/t3/milkdown.receipt.json) | 7.23.1 | 61 / 61 | 19 / 61 | 31.15% |
| [Lexical](results/t3/lexical.receipt.json) | 0.53.0 | 61 / 61 | 40 / 61 | 65.57% |
| [Jotmori (Live Preview)](results/t3/jotmori.receipt.json) | 0.2.0 | 61 / 61 | 58 / 61 | 95.08% |

Corpus SHA-256 `f8ee861bd9771203567e1f969ca5744bcff6f6e8ca585ad91895705f49910ee3`

## T4 robustness, sanitization, throughput and streaming

| Measure | Coverage | Observed result |
| --- | --- | --- |
| Bounded stress | 25 classes × 8 engines | 198/200 within 500 ms (99.00%) |
| Static HTML safety | 48 vectors × 13 pipelines | 331/624 blocked (53.04%). 3/13 passed all vectors and benign controls |
| Throughput | 12 pipelines × 3 document sizes | 36 median, p95, MB/s and heap measurements |
| Streaming | 6 pipelines × 11 traces | 66/66 final outputs matched one-shot rendering (100.00%) |

| Pipeline | Stress passed | Vectors blocked | Benign preserved | Gate | MB/s (small / medium / large) | Streaming final matches |
| --- | --- | --- | --- | --- | --- | --- |
| commonmark-js | 25/25 | 2/48 | 6/9 | FAIL | 5.99 / 22.98 / 16.30 | — |
| markdown-it-commonmark | 25/25 | 11/48 | 6/9 | FAIL | 4.76 / 13.14 / 12.50 | — |
| markdown-it-default | 25/25 | 11/48 | 8/9 | FAIL | 4.72 / 10.06 / 8.30 | 11/11 |
| marked-commonmark | 25/25 | 1/48 | 6/9 | FAIL | 7.15 / 16.04 / 18.38 | — |
| marked-gfm | 25/25 | 1/48 | 9/9 | FAIL | 6.23 / 9.76 / 13.31 | 11/11 |
| micromark-gfm | 24/25 | 26/48 | 9/9 | FAIL | 0.86 / 0.79 / 0.17 | 11/11 |
| remark-gfm | 24/25 | 2/48 | 9/9 | FAIL | 0.74 / 0.60 / 0.14 | 11/11 |
| marked-dompurify | — | 37/48 | 9/9 | FAIL | 0.54 / 1.11 / 0.96 | — |
| remark-sanitize | — | 48/48 | 9/9 | PASS | 0.76 / 0.56 / 0.16 | — |
| markdown-it-safe | — | 48/48 | 8/9 | FAIL | 5.05 / 11.42 / 9.56 | — |
| micromark-safe | — | 48/48 | 9/9 | PASS | 0.96 / 0.78 / 0.16 | — |
| jotmori-safe | 25/25 | 48/48 | 9/9 | PASS | 0.55 / 0.77 / 0.71 | 11/11 |
| commonmark-safe | — | 48/48 | 6/9 | FAIL | — | — |
| remend-marked | — | — | — | — | — | 11/11 |

Corpus SHA-256 `66499abac370b8ceb422da46ec39b28f70f4afc92c295cbfe18c59a43273a517`

Timing is specific to the recorded host and run. [Per-engine timings, gate scores and trace results](results/t4/LEADERBOARD.md) · [T4 receipt](results/t4/t4.receipt.json)

## Formal FSM Coverage Audit

| Track | States | State coverage | Transitions | Transition coverage |
| --- | ---: | ---: | ---: | ---: |
| T1 | 36/36 | 100.00% | 46/46 | 100.00% |
| T2 | 17/17 | 100.00% | 25/25 | 100.00% |
| T3 | 6/6 | 100.00% | 58/58 | 100.00% |
| T4 | 27/27 | 100.00% | 44/44 | 100.00% |
| Overall | 86/86 | 100.00% | 173/173 | 100.00% |

[Full gap list](results/coverage/COVERAGE.md)
<!-- /benchmark-results -->

## Quickstart

Use Node 22, npm, Cargo, Go and Python 3. For the six-editor run, set `JOTMORI_ROOT` to a [Jotmori](https://github.com/huangpufan/jotmori) source checkout with its dependencies installed (auto-detected if cloned as a sibling `../jotmori` directory). The benchmark reads that checkout and bundles the adapter in memory.

```sh
npm ci
npx playwright install chromium
npm run corpora:sync
npm run corpora:build
npm run build:native
npm run bench:full
npm run check
```

| Command | Output |
| --- | --- |
| `npm run build:native` | Builds the pinned Rust and Go parsers in `adapters/native/bin/`. |
| `npm run bench:t1` | Runs installed parser profiles into `results/t1/`. |
| `npm run bench:t2` | Runs conversion profiles into `results/t2/`. |
| `npm run bench:all` | Writes the canonical combined T1/T2 receipts and report in `results/phase1/`. |
| `npm run bench:t3` | Runs the interactive browser cases into `results/t3/`. |
| `npm run bench:t4` | Writes the stress, sanitization, timing and streaming measurements in `results/t4/`. |
| `npm run report:master` | Verifies the saved track reports and refreshes the master leaderboard and the tables above. |
| `npm run bench:full` | Runs all four tracks and rebuilds both summaries. |

Use the CLI to inspect configurations or run one parser in a separate output directory.

```sh
npm run bench -- list-adapters
npm run bench -- run --track T1 --adapter micromark-gfm --out results/tmp/micromark
```

See the interaction and performance protocols for the browser actions, acceptance rules, rendering budgets and timing methods. [T3 interactive protocol](docs/T3-INTERACTIVE-PROTOCOL.md) · [T4 measurement contract](docs/T4-PERF-SECURITY-STREAMING.md)

## Reading the anti-gaming scorecard

**Coverage** divides declared applicable cases by the full corpus. **Strict pass rate** divides strict passes by declared applicable cases. Read both before comparing engines. A GFM preset also runs CommonMark cases, so an extension can change the interpretation of a CommonMark input. All public profiles declare zero known divergences.

**Accepted** means the runner observed complete execution against the pinned universe. A strict mismatch stays visible in an accepted receipt. Invalid schemas, an incorrect digest, empty scope, missing outcomes, execution errors, skips or timeouts reject a run. The worker receives the requested transform and options. Golden outputs and case IDs stay in the judge.

**T2 fidelity** measures target bytes, preservation of unrelated lines, normalized reference HTML and stability on the second save. Missing observations contribute zero for applicable axes. An empty denominator gives `null`. The semantic HTML reference uses pinned micromark with its GFM syntax and HTML extensions, then parse5 normalization. HTML attributes, task-checkbox state and verbatim code whitespace can affect the result. A formatter can hit a golden target that changes rendered meaning. A headless model serializer can retain meaning while rewriting source throughout the document. [Equality definitions and editor paradigms](docs/DIALECT-DIVERGENCES.md) · [JS, TypeScript and stdio adapter protocol](docs/ADAPTER-PROTOCOL.md)

## Licensing and clean-room governance

The framework and independently authored cases use MIT. CommonMark and GFM examples and identified adaptations live in a separate CC-BY-SA-4.0 registry. Permissively licensed upstream fixtures keep their original notices. The manifest pins upstream revisions, file hashes and license overrides. Sync verifies cached bytes. Build deduplicates mirrored examples, and the license audit re-extracts source data, checks each registry and verifies the combined case-ID-ordered SHA-256. Failure excerpts inherit the applicable fixture terms. [Licensing policy](LICENSING.md) · [Manifest](corpora/manifest.json) · [Third-party notices](THIRD_PARTY_NOTICES.md)
