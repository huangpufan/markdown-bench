# markdown-bench

Different Markdown engines can agree on the document a reader sees and still disagree on what gets saved. This benchmark measures parsing, conversion and editing against the same pinned corpus and reports the result under each engine's declared capabilities. It is designed for choosing a parser for a dialect, a formatter for a repository, or a serializer for documents whose source matters.

## Verified Phase 1 results

All 13 adapters completed their applicable cases within the 1,163-case universe. Two CommonMark configurations passed all 652 specification examples. Prettier and Turndown matched every applicable golden target. On the 31 round-trip cases, remark preserved rendered meaning in 30, and exact bytes in 9. The source-patch reference preserved both in all 31. The latter is a reference implementation of source retention.

<!-- phase1-scores -->
| Track | Adapter | Version | Strict passes / applicable | Strict rate | Coverage |
| --- | --- | --- | --- | --- | --- |
| T1 | commonmark.js | 0.31.2 | 666 / 666 | 100.00% | 57.27% |
| T1 | markdown-it (commonmark) | 15.0.3 | 666 / 666 | 100.00% | 57.27% |
| T1 | markdown-it (default) | 15.0.3 | 734 / 742 | 98.92% | 63.80% |
| T1 | Marked (commonmark) | 18.4.0 | 662 / 666 | 99.40% | 57.27% |
| T1 | Marked (gfm) | 18.4.0 | 709 / 739 | 95.94% | 63.54% |
| T1 | micromark + GFM | 4.0.3 | 707 / 769 | 91.94% | 66.12% |
| T1 | remark + GFM | 4.0.1 | 698 / 767 | 91.00% | 65.95% |
| T2 | Prettier Markdown | 3.10.1 | 120 / 120 | 100.00% | 10.32% |
| T2 | ProseMirror Markdown | 1.14.0 | 1 / 31 | 3.23% | 2.67% |
| T2 | remark round trip | 11.0.0 | 9 / 31 | 29.03% | 2.67% |
| T2 | Source patch reference | 0.1.0 | 31 / 31 | 100.00% | 2.67% |
| T2 | Tiptap Markdown (StarterKit) | 3.35.1 | 1 / 31 | 3.23% | 2.67% |
| T2 | Turndown | 7.2.5 | 147 / 147 | 100.00% | 12.64% |
<!-- /phase1-scores -->

The leaderboard gives the GFM, extension and dialect-probe denominators, the four T2 fidelity metrics, actual output differences, and the corpus digest and runtime behind each row. Each adjacent JSON receipt contains every strict failure. [Full leaderboard](results/phase1/LEADERBOARD.md) · [Receipts](results/phase1/)

## Four tracks

| Track | Decision | Evidence |
| --- | --- | --- |
| T1 · Parsing and dialects | Which syntax does this engine render as specified? | **Available.** 652 CommonMark examples, 28 GFM extension examples, 165 additional extension cases and 20 dialect probes. |
| T2 · Conversion and source fidelity | Which changes when a document is formatted, imported, saved or edited? | **Available.** 120 canonical formatting cases, 147 HTML-to-Markdown conversions and 31 round trips including 12 localized edits. |
| T3 · Interactive editing | What happens to content, selection and layout during real input? | **Phase 2.** Playwright editor adapters, native input, composition, clipboard, undo, geometry, save and reopen. |
| T4 · Performance, robustness and streaming | How does an engine behave as input size, structure or chunk boundaries vary? | **Phase 3.** Throughput and memory under fixed budgets, bounded stress cases, sanitization-policy checks and streamed document replay. |

## Quickstart

Use Node 22 and npm. The corpus sync uses curl and supports a read-only GitHub CLI fallback. The protocol integration test needs Python 3 on PATH. From the repository root run the following commands.

```sh
npm ci
npm run corpora:sync
npm run corpora:build
npm run check
npm run bench:all
```

To inspect configurations, measure a single adapter or regenerate a report from saved receipts, use the CLI. A run writes one receipt per selected adapter and a leaderboard for that selection. Use a separate output directory for a filtered run. The `bench:t1` and `bench:t2` scripts write to `results/t1` and `results/t2` respectively.

```sh
npm run bench -- list-adapters
npm run bench -- run --track T1 --adapter micromark-gfm --out results/tmp/micromark
npm run bench -- report --in results/phase1 --out results/tmp/LEADERBOARD.md
```

## Reading the anti-gaming scorecard

**Coverage** divides declared applicable cases by the full corpus. **Strict pass rate** divides strict passes by declared applicable cases. Read both before comparing engines. A GFM preset also runs CommonMark cases, so an extension can change the interpretation of a CommonMark input. All public profiles declare zero known divergences.

**Accepted** means the runner observed complete execution against the pinned universe. A strict mismatch stays visible in an accepted receipt. Invalid schemas, an incorrect digest, empty scope, missing outcomes, execution errors, skips or timeouts reject a run. The worker receives the requested transform and options. Golden outputs and case IDs stay in the judge.

**T2 fidelity** measures target bytes, preservation of unrelated lines, normalized reference HTML and stability on the second save. Missing observations contribute zero for applicable axes. An empty denominator gives `null`. The semantic HTML reference uses pinned micromark with its GFM syntax and HTML extensions, then parse5 normalization. HTML attributes, task-checkbox state and verbatim code whitespace can affect the result. A formatter can hit a golden target that changes rendered meaning. A headless model serializer can retain meaning while rewriting source throughout the document. [Equality definitions and editor paradigms](docs/DIALECT-DIVERGENCES.md) · [JS, TypeScript and stdio adapter protocol](docs/ADAPTER-PROTOCOL.md)

## Licensing and clean-room governance

The framework and independently authored cases use MIT. CommonMark and GFM examples and identified adaptations live in a separate CC-BY-SA-4.0 registry. Permissively licensed upstream fixtures keep their original notices. The manifest pins upstream revisions, file hashes and license overrides. Sync verifies cached bytes. Build deduplicates mirrored examples, and the license audit re-extracts source data, checks each registry and verifies the combined case-ID-ordered SHA-256. Failure excerpts inherit the applicable fixture terms. [Licensing policy](LICENSING.md) · [Manifest](corpora/manifest.json) · [Third-party notices](THIRD_PARTY_NOTICES.md)
