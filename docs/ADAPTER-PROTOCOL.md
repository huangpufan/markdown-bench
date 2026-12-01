# Markdown benchmark adapter protocol

Phase 1 evaluates deterministic text transforms. A run pairs one declared profile with one implementation and the complete pinned corpus. The runner sends inputs in case-ID order and sends one request at a time. A case requiring a second save sends the first output back to the same adapter.

## JavaScript and TypeScript modules

Export a named `profile` and a named synchronous or asynchronous `transform(request)`. The resolved value must be a string. Compile TypeScript adapters to Node-loadable ES modules before registering them. The worker starts with an empty `execArgv`. Paths in the registry point to executable modules. The registry reads profile metadata in the main process. The worker imports the engine, initializes it and executes transforms. Keep imports free of external side effects.

A parser request and response can be as small as this example.

```js
import { Parser, HtmlRenderer } from 'commonmark';
import { makeProfile } from '../profile.mjs';

export const profile = makeProfile('example-commonmark', 'Example CommonMark',
  'commonmark', 'parser', 'commonmark', ['html_raw']);
const parser = new Parser();
const renderer = new HtmlRenderer();
export function transform({ input }) {
  return renderer.render(parser.parse(input.markdown));
}
```

Put an adapter like this in `adapters/t1/` and declare its profile in the [public profile catalog](../adapters/profiles.mjs) for CLI selection. Export that same profile from the module. The registry derives the path from the track and adapter ID. Public versions come from the installed package manifest. For a pipeline, the profile names its primary package and the lockfile pins the remaining stages. The built-in source patch reference takes its version from the benchmark package. Every published profile has an empty divergence list. [Registry](../adapters/index.ts) · [Profile schema](../schemas/profile.schema.json)

| Request field | Contract |
| --- | --- |
| `direction` | One of the five operations below |
| `dialect` | The case dialect, including `agnostic` where applicable |
| `input` | Contains the relevant source string and, for an edit, its replacement range |
| `options` | The case-specific option object, including an empty object for defaults |

| Operation | Input → output | Second request |
| --- | --- | --- |
| `md->html` | `markdown` → rendered HTML | None |
| `md->md:format` | `markdown` → formatted Markdown, with case options | Format the first output again |
| `html->md` | `html` → converted Markdown, with case options | Render the first output with the reference and convert that HTML |
| `md->md:roundtrip` | `markdown` → exported Markdown | Reopen and save the first output |
| `md->edit->md` | `markdown` and `edit` → edited, exported Markdown | Reopen the first output and save without an edit |

An edit has integer `start` and `end` offsets and a string `replacement`. Replace the half-open range in the original string, measured in UTF-16 code units. A zero-width range inserts text. Preserve original line endings when calculating offsets. An emoji outside the BMP occupies two code units. Backends using scalar or byte offsets must translate at this boundary. The headless model serializers apply the source edit before parsing and serializing the complete document. Browser selection and transaction behavior belong to T3.

Profiles specify package identity, category, tracks, dialect, capabilities, equivalence modes and round-trip policy. Category selects directions, then dialect, required features and equality mode narrow applicability. GFM profiles also take CommonMark cases. Agnostic cases apply across dialects. Profiles target a fixed engine configuration for the run. A transform receives neither case IDs nor expected outputs. An exception or non-string output produces an execution error. A valid string differing from the expectation produces a scored mismatch. [Case schema](../schemas/case.schema.json) · [Receipt schema](../schemas/receipt.schema.json)

## External engines over standard streams

Use the same profile and `runBenchmark` API with a command descriptor as the third argument. Run the following from the repository root in a TypeScript entry point with `tsx`. Supply your engine's profile in `profile.json` and its implementation in `engine.py`.

```ts
import { readFileSync } from 'node:fs';
import { auditLicenses } from './src/core/license-audit.js';
import { runBenchmark } from './src/core/runner.js';
import { createStdioAdapter } from './src/core/stdio-bridge.js';

const cases = auditLicenses('corpora');
const profile = JSON.parse(readFileSync('profile.json', 'utf8'));
const { corpus_digest } = JSON.parse(readFileSync('corpora/built-index.json', 'utf8'));
const external = createStdioAdapter('python3', ['-u', 'engine.py']);
const receipt = await runBenchmark(cases, profile, external, { corpus_digest });
console.log(receipt.accepted, receipt.summary.overall);
```

The parent spawns the executable directly with its argument array and owns its lifetime. A dedicated adapter worker exchanges UTF-8 newline-delimited JSON with this process. Keep reading stdin until EOF. Flush each reply, reserve stdout for protocol messages and send diagnostics to stderr. Newlines inside source strings use JSON escaping. IDs are positive integers beginning at 1 for each fresh process. Each response echoes the active ID and contains exactly one string field, `output` or `error`.

```json
{"id":1,"direction":"md->html","dialect":"commonmark","input":{"markdown":"two\nlines"},"options":{}}
{"id":1,"output":"<p>two\nlines</p>"}
```

An engine that cannot perform an operation can reply with `{"id":1,"error":"unsupported operation"}`. Both saves and reference evaluation share one case deadline, 2,000 ms by default, including cold startup on the first request. Malformed JSON, a mismatched ID, early EOF, invalid output and engine errors reject the case. A deadline produces `timed_out`. The runner retires the worker and direct child, records the outcome once, and starts a new instance for the next applicable case. Programs should do their work in the direct child. Worker isolation provides deadline and failure containment for trusted local adapters. [Python integration and recovery test](../test/stdio-bridge.test.ts)

## Planned T3 browser protocol

Phase 2 will add a Playwright adapter for an actual editor surface. Its profile will declare the editor version, browser build, editing paradigm, supported interaction methods and export format. These operations are proposed for implementation.

| Stage | Adapter responsibility | Evidence from the host page |
| --- | --- | --- |
| Mount | Start with isolated state and load the case document | Read initial visible content and wait for editor readiness |
| Locate | Resolve a visible text range or block in the active editing surface | Capture text, selection endpoints and geometry |
| Act | Use pointer, keyboard, clipboard or composition input | Observe focus, selection, viewport and visible content after the action |
| Save and reopen | Export through the editor's normal command, reload the export | Compare the saved bytes, reopened content and selection expectations defined by the case |
| Dispose | Close the page and its isolated state | Record errors, timeouts and unsupported interactions separately |

A browser receipt will need the action sequence and its observations in order on the same document. Phase 1 receipts cover headless transforms. The four editing paradigms and their distinct observation surfaces are defined in the [dialect and equality guide](DIALECT-DIVERGENCES.md).
