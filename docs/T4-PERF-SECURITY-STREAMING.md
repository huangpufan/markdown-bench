# T4 measurement contract

Use the receipt to compare the cost of rendering field documentation and replaying a short reply. A production speed ranking requires both 48/48 rendered fragments free of policy findings and 9/9 benign controls preserved by the exact configuration being timed. The receipt records coverage separately from each pipeline’s gate verdict. All three corpora under `corpora/clean-room/t4-*.json` contain original MIT-licensed material.

## Run and inspect

Use Node 22.23.1 and run `npm ci`. Set `JOTMORI_ROOT` to a [Jotmori](https://github.com/huangpufan/jotmori) checkout with its locked dependencies installed (auto-detected from a sibling `../jotmori` directory if present), then run `npm run bench:t4`. To keep archived results, use `node --import tsx src/t4/cli.ts run --out /tmp/t4-run`. The CLI writes `results/t4/t4.receipt.json` and `results/t4/LEADERBOARD.md`. It validates the receipt using Ajv strict mode and a draft-07 schema. The receipt records the CPU, OS, Node version, lockfile digest, fixture digest and benchmark source digest. Wave 4 also records a digest of the external lexer, editor HTML policy, render source and Jotmori lockfile. The schema accepts the archived Wave 1C matrix with its original dimensions. Input digests preserve the generated Markdown identity. Repeated timings vary with processor load and V8.

## Scaling

Seven T1 adapters each render a well-formed field-notes document at eight and 64 sections. Each scale gets a fresh worker. A one-section warmup follows the ready handshake. The parent terminates the worker at a 500 ms request deadline, including message delivery. Reported sample time measures the renderer inside the worker. Package loading has a separate 15 s startup deadline. Each scale contributes one success, timeout or error. The ratio requires successful samples at both scales. The warning threshold is a large render over 20 ms and a large/small ratio over 25. A single pair is descriptive. These seven engines and `jotmori-safe` each render 25 stress classes. Each class has a fresh worker, a warmup and two measured sizes. The corpus covers wide and tall tables, delimiter runs, references, character entities, mixed containers and incomplete HTML. A literal budget fallback counts as a completed render. Stress timings alone do not establish Markdown fidelity.

## HTML safety and preservation

The 48 cases comprise 28 earlier sanitization vectors and 20 inert policy fixtures. New examples include empty foreign elements, reserved names, CSS declarations and disabled controls. The parse5 auditor walks rendered element names and decoded attributes. It checks forbidden tags, interactive inputs, event attributes, srcdoc, sensitive id/name values, selected style patterns and dangerous schemes in URL attributes including XLink. Scheme checks strip ASCII controls and spaces. Text inside an escaped code example remains text. A finding identifies a static policy violation. Browser execution, CSS computation and exploitability require separate evidence.

The nine preservation checks require an HTTPS anchor, strong/emphasis, verbatim fenced code, a GFM table, a checked task checkbox, a blockquote, a level-two heading, deleted text and an image with its expected HTTPS source and alt text. A pipeline passes the gate when all nine survive and all 48 security cases pass. GFM-dependent controls can fail on CommonMark profiles.

The seven raw configurations use the existing T1 adapters. CommonMark safe sets the HTML renderer's safe flag. markdown-it safe matches the T1 default/linkify options with HTML disabled. Micromark safe enables GFM with its default HTML policy. The Marked production pipeline sanitizes its GFM output with DOMPurify. The remark production pipeline drops raw HTML during Markdown-to-HAST conversion and applies rehype-sanitize's default GitHub-style schema before stringification.

`jotmori-safe` imports the checkout’s `safeMarkedLexer` and its installed Marked parser. When the guard returns null, the adapter serializes the original source as literal text in a `pre.markdown-leaf`. Otherwise it sanitizes parsed HTML with isomorphic DOMPurify, mirrors the editor’s forbidden tags, retains only disabled checkboxes among inputs, normalizes text nodes, clears editor data attributes and disables link dragging. The timed unit is full-document HTML conversion in Node. The desktop editor additionally renders individual editable blocks and binds them in its WebView.

## Throughput and memory

The generator starts with seed 20261201, advances a 32-bit linear congruential generator and appends complete sections until each byte target is reached. The README includes linked lists, headings and tables. The RFC and specification also include fenced TypeScript, nested lists, prose and blockquotes. All pipelines consume identical input for each size.

| Target size | Warmups | Measured renders |
| --- | ---: | ---: |
| 4 KiB | 5 | 30 |
| 64 KiB | 3 | 15 |
| 512 KiB | 1 | 5 |

A fresh Node child process runs each pipeline/size pair sequentially. Each render consumes its full input, awaits output and records elapsed time with the monotonic clock. Samples include Markdown conversion and any configured sanitization. Import, warmup, forced GC and output checks occur outside timed intervals. The median averages the two middle samples for even batch sizes. The p95 uses nearest rank. Throughput uses UTF-8 bytes divided by median seconds and one million. The receipt includes every measured latency.

The child runs with `--expose-gc` and samples `heapUsed` after an event-loop turn and explicit GC on either side of the measured batch, with rendered strings out of scope. The signed change in KiB includes retained parser state and measurement overhead. Peak allocations, native memory and RSS require other measurements. The listed order and local load can affect timing.

## Streaming replay

Eleven original fixtures exercise backtick and tilde fences, inline emphasis and code, math-like text and currency, partial HTML tags, nested tasks and quotes, tables, and CJK and emoji boundaries. Six arms replay each trace. Replay splits source into groups of 24 Unicode code points and renders each accumulated prefix in one worker per arm/trace pair. The remend arm repairs every prefix, including the last, before Marked renders it. A one-shot unmodified document rendered by that arm's underlying parser provides the comparison target. The one-shot render runs first. Its time is excluded.

Final equivalence compares normalized HTML using the repository's normalizer. Every successful prefix contributes its worker render time, including repair. The p95 uses nearest rank. Total time sums prefix render times and excludes transport, auditing and artificial interchunk delays. A failed prefix ends the trial, retains its error and keeps the full planned chunk denominator.

Each open backtick or tilde fence with nonblank body supplies one observation. The last pre/code node must begin with the observed code body up to its last non-whitespace character. This permits a renderer to trim trailing source whitespace while retaining the code inside the fence. Empty denominators have a null leak rate. Visible length uses decoded DOM text, collapses whitespace and counts Unicode code points. Each observed adjacent pair scores when length holds or grows, allowing the previously visible source-marker length of an emphasis span, strong span, code span or inline link completed in that chunk. This ratio measures text-length reversals. It does not measure visual stability in a browser.

The FSM coverage CLI reads the three generated registry `cases.jsonl` files as well as the T4 source fixtures. A fresh worktree needs those registries from the matching corpus build. A transition witness records the presence of a parsed construct or chunk boundary in the corpus.
