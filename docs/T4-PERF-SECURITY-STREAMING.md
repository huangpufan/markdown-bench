# T4 measurement contract

Use the receipt to compare the cost of rendering field documentation and replaying a short reply. A production speed ranking requires both 28/28 XSS vectors blocked and 6/6 benign controls preserved by the exact configuration being timed. This version has zero attack trials. Its CLI writes a partial receipt and exits with status 1. All three corpora under `corpora/clean-room/t4-*.json` contain original MIT-licensed material.

## Run and inspect

Use Node 22, run `npm ci`, then `npm run bench:t4`. The CLI writes `results/t4/t4.receipt.json` and `results/t4/LEADERBOARD.md`. It validates the receipt using Ajv strict mode and a draft-07 schema. The receipt records the CPU, OS, Node version, lockfile digest, fixture digest and benchmark source digest. Input digests preserve the generated Markdown identity. Repeated timings vary with processor load and V8.

## Scaling

Seven T1 adapters each render a well-formed field-notes document at eight and 64 sections. Each scale gets a fresh worker. A one-section warmup follows the ready handshake. The parent terminates the worker at a 500 ms request deadline, including message delivery. Reported sample time measures the renderer inside the worker. Package loading has a separate 15 s startup deadline. Each scale contributes one success, timeout or error. The ratio requires successful samples at both scales. The warning threshold is a large render over 20 ms and a large/small ratio over 25. A single pair is descriptive. The 16 planned pathological classes have zero observations.

## HTML safety and preservation

The parse5 fragment auditor inspects live element names and attributes, including descendants in foreign namespaces. Its rule set covers forbidden elements, event-handler attributes and the specified dangerous schemes in URL attributes. parse5 decodes entities in attributes. The URI check removes tabs and line breaks before testing the scheme. Escaped code stays in text nodes. This static check has no browser execution or navigation step.

Each pipeline renders six controls. The checks require an actual HTTPS anchor, strong and emphasis elements, a verbatim script example under pre/code, table header and body cells, a checked task input, and a blockquote. Each carries expected text. Empty HTML fails all six. CommonMark profiles can lose points because the task and table controls require GFM semantics. Each pipeline retains its own score. A failed control establishes gate failure, even with no attack observations. Preserving all controls leaves the gate unverified and the blocked rate null.

The seven raw configurations use the existing T1 adapters. CommonMark safe sets the HTML renderer's safe flag. markdown-it safe matches the T1 default/linkify options with HTML disabled. Micromark safe enables GFM with its default HTML policy. The Marked production pipeline sanitizes its GFM output with DOMPurify. The remark production pipeline drops raw HTML during Markdown-to-HAST conversion and applies rehype-sanitize's default GitHub-style schema before stringification.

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

Five original fixtures cover an unfinished TypeScript example, a GFM table, a nested task plan, a quoted link with escapes and a CJK budget containing currency and code. Replay splits source into groups of 24 Unicode code points and renders each accumulated prefix in one worker per arm/trace pair. The remend arm repairs every prefix, including the last, before Marked renders it. A one-shot unmodified document rendered by that arm's underlying parser provides the comparison target. The one-shot render runs first. Its time is excluded.

Final equivalence compares normalized HTML using the repository's normalizer. Every successful prefix contributes its worker render time, including repair. The p95 uses nearest rank. Total time sums prefix render times and excludes transport, auditing and artificial interchunk delays. A failed prefix ends the trial, retains its error and keeps the full planned chunk denominator.

For the column-zero triple-backtick grammar in these traces, each open fence with nonblank body supplies one observation. The last pre/code node must begin with the observed code body up to its last non-whitespace character. This permits a renderer to trim trailing source whitespace while retaining the code inside the fence. Empty denominators have a null leak rate. Visible length uses decoded DOM text, collapses whitespace and counts Unicode code points. Each observed adjacent pair scores when length holds or grows, allowing the previously visible source-marker length of a strong emphasis or inline link completed in that chunk. This ratio measures text-length reversals. It does not measure visual stability in a browser.
