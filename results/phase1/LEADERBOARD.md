# Markdown benchmark · Phase 1

Coverage uses the full supplied corpus. Strict pass rates use each declared applicable set. Acceptance requires a complete, valid run. Percentages are rounded to two decimal places. A dash marks an empty denominator.

## 1. T1 parse and dialect conformance

Subtrack cells show strict passes / applicable cases. The spec labels identify the pinned corpus editions.

| Adapter | Version | Dialect | Declared features | Universe | Applicable / coverage | Executed | Strict passes / rate | CommonMark 0.31.2 [652] | GFM 0.29 [28] | Extensions | Dialect probes | Accepted |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| commonmark.js | 0.31.2 | commonmark | html_raw | 1163 | 666 / 57.27% | 666 | 666 / 100.00% | 652/652 | — | — | 14/14 | yes |
| markdown-it (commonmark) | 15.0.3 | commonmark | html_raw | 1163 | 666 / 57.27% | 666 | 666 / 100.00% | 652/652 | — | — | 14/14 | yes |
| markdown-it (default) | 15.0.3 | gfm | html_raw, tables, strikethrough, linkify | 1163 | 743 / 63.89% | 743 | 734 / 98.79% | 648/652 | 8/11 | 64/65 | 14/15 | yes |
| Marked (commonmark) | 18.4.0 | commonmark | html_raw | 1163 | 666 / 57.27% | 666 | 662 / 99.40% | 648/652 | — | — | 14/14 | yes |
| Marked (gfm) | 18.4.0 | gfm | html_raw, tables, task_lists, strikethrough, autolinks | 1163 | 740 / 63.63% | 740 | 709 / 95.81% | 644/652 | 27/27 | 24/46 | 14/15 | yes |
| micromark + GFM | 4.0.3 | gfm | html_raw, tables, task_lists, strikethrough, autolinks, tagfilter, footnotes | 1163 | 770 / 66.21% | 770 | 707 / 91.82% | 639/652 | 25/28 | 29/74 | 14/16 | yes |
| remark + GFM | 4.0.1 | gfm | html_raw, tables, task_lists, strikethrough, autolinks, footnotes | 1163 | 768 / 66.04% | 768 | 698 / 90.89% | 633/652 | 22/27 | 29/74 | 14/15 | yes |

## 2. T2 canonical formatting and HTML → Markdown

| Adapter | Version | Category | Applicable / coverage | Strict passes / rate | Second-save idempotent | Semantic HTML equivalent | Accepted |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Prettier Markdown | 3.10.1 | formatter | 120 / 10.32% | 120 / 100.00% | 100.00% | 90.00% | yes |
| Turndown | 7.2.5 | html2md | 147 / 12.64% | 147 / 100.00% | 96.60% | 21.77% | yes |

## 3. T2 bidirectional round-trip fidelity

| Adapter | Version | Round-trip policy | Applicable / coverage | Strict passes / rate | Byte-exact | Unrelated lines preserved | Semantic HTML equivalent | Second-save idempotent | Accepted |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ProseMirror Markdown | 1.14.0 | semantic_ast | 31 / 2.67% | 1 / 3.23% | 3.23% | 6.45% | 67.74% | 93.55% | yes |
| remark round trip | 11.0.0 | semantic_ast | 31 / 2.67% | 9 / 29.03% | 29.03% | 32.26% | 96.77% | 100.00% | yes |
| Source patch reference | 0.1.0 | lossless_source | 31 / 2.67% | 31 / 100.00% | 100.00% | 100.00% | 100.00% | 100.00% | yes |
| Tiptap Markdown (StarterKit) | 3.35.1 | semantic_ast | 31 / 2.67% | 1 / 3.23% | 3.23% | 6.45% | 61.29% | 74.19% | yes |

## Detailed subtracks and failure notes

### commonmark.js

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `431cbe75-4d34-4ece-8b47-61f56e767a94` · 2026-12-01T05:26:19.121Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], dialect-probes [20]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### markdown-it (commonmark)

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `3e0fbc9d-b158-4931-b829-c19aa36bf6e1` · 2026-12-01T05:26:19.249Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], dialect-probes [20]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### markdown-it (default)

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `56c7d984-68c6-4358-87b7-52def9ad7392` · 2026-12-01T05:26:19.388Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 9 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-602` — Rendered HTML differs. Expected <code>"&lt;p&gt;&amp;lt;https://foo.bar/baz bim&amp;gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;&amp;lt;&lt;a href=\"https://foo.bar/baz\"&gt;https://foo.bar/baz&lt;/a&gt; bim&amp;gt"…</code>
- `t1:gfm@0.29:ex-199` — Rendered HTML differs. Expected <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th align=\"center\"&gt;abc&lt;/th&gt;&lt;th align=\"right\"&gt;defghi&lt;/th&gt;&lt;/tr&gt;&lt;/t"…</code>, observed <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th style=\"text-align:center\"&gt;abc&lt;/th&gt;&lt;th style=\"text-align:righ"…</code>
- `t1:markdown-it:strikethrough:13` — Rendered HTML differs. Expected <code>"&lt;p&gt;a~~“foo”~~&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;a~~&amp;quot;foo&amp;quot;~~&lt;/p&gt;"</code>

### Marked (commonmark)

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `34850090-bc18-4edf-8bc3-b6879d98d623` · 2026-12-01T05:26:19.510Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], dialect-probes [20]  
Failed 4 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-032` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"/f%C3%B6%C3%B6\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;&lt;a href=\"/föö\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>

### Marked (gfm)

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `63fbb20a-a823-4329-8ba3-52e05d908829` · 2026-12-01T05:26:19.647Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 31 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-032` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"/f%C3%B6%C3%B6\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;&lt;a href=\"/föö\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>
- `t1:markdown-it:strikethrough:13` — Rendered HTML differs. Expected <code>"&lt;p&gt;a~~“foo”~~&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;a~~&amp;quot;foo&amp;quot;~~&lt;/p&gt;"</code>
- `t1:clean-room:pipe-plain` — Rendered HTML differs. Expected <code>"&lt;p&gt;bin | mark --- | --- A | sea|sky&lt;/p&gt;"</code>, observed <code>"&lt;table&gt;&lt;thead&gt;&lt;tr&gt;&lt;th&gt;bin&lt;/th&gt;&lt;th&gt;mark&lt;/th&gt;&lt;/tr&gt;&lt;/thead&gt;&lt;tbod"…</code>

### micromark + GFM

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `447cefca-79e7-4f66-997e-f259dd6114d5` · 2026-12-01T05:26:19.898Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 63 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-170` — Rendered HTML differs. Expected <code>"&lt;script type=\"text/javascript\"&gt;\n// JavaScript example\n\ndocum"…</code>, observed <code>"&amp;lt;script type=&amp;quot;text/javascript&amp;quot;&amp;gt; // JavaScrip"…</code>
- `t1:gfm@0.29:ex-633` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"mailto:foo@bar.baz\"&gt;mailto:foo@bar.baz&lt;/a&gt;&lt;/p&gt;&lt;p&gt;&lt;a"…</code>, observed <code>"&lt;p&gt;mailto:&lt;a href=\"mailto:foo@bar.baz\"&gt;foo@bar.baz&lt;/a&gt;&lt;/p&gt;&lt;p&gt;ma"…</code>
- `t1:markdown-it:strikethrough:13` — Rendered HTML differs. Expected <code>"&lt;p&gt;a~~“foo”~~&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;a~~&amp;quot;foo&amp;quot;~~&lt;/p&gt;"</code>

### Prettier Markdown

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `3ee6a398-abef-43e9-b9b0-55a9ad0c868d` · 2026-12-01T05:26:20.693Z · benchmark 0.1.0  
Subtrack universe sizes: format-canonical [120]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### ProseMirror Markdown

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `d43be8f3-eb42-4959-839b-643bb4f84d11` · 2026-12-01T05:26:20.809Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [31]  
Failed 30 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:asitis:01-pentest-findings.md` — Unrelated source lines changed. Expected <code>"---\ntitle: \"External Penetration Test: Acme Payments API\"\nclient"…</code>, observed <code>"---\n\n## title: \"External Penetration Test: Acme Payments API\" cl"…</code>
- `t2:clean-room:save-nested` — Unrelated source lines changed. Expected <code>"1. Outer\n   - inner amber\n     - drift\n"</code>, observed <code>"1. Outer\n   * inner amber\n     * drift"</code>
- `t2:clean-room:edit-unicode` — Markdown bytes differ. Expected <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓\n"</code>, observed <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓"</code>

### remark + GFM

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `fc14e1b6-f099-48d1-98a3-1e243c0cdfaa` · 2026-12-01T05:26:20.200Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 70 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-021` — Rendered HTML differs. Expected <code>…"href=\"/bar\\/)\"&gt; "</code>, observed <code>…"href=\"/bar\\/)\"&gt;"</code>
- `t1:gfm@0.29:ex-279` — Rendered HTML differs. Expected <code>"&lt;ul&gt;&lt;li&gt;&lt;input disabled type=\"checkbox\"&gt; foo&lt;/li&gt;&lt;li&gt;&lt;input che"…</code>, observed <code>"&lt;ul class=\"contains-task-list\"&gt;&lt;li class=\"task-list-item\"&gt;&lt;inpu"…</code>
- `t1:markdown-it:strikethrough:13` — Rendered HTML differs. Expected <code>"&lt;p&gt;a~~“foo”~~&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;a~~&amp;quot;foo&amp;quot;~~&lt;/p&gt;"</code>

### remark round trip

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `b3586594-3c1a-4745-aecd-f0b69694f86f` · 2026-12-01T05:26:21.031Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [31]  
Failed 22 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:asitis:01-pentest-findings.md` — Unrelated source lines changed. Expected <code>…"026-09-17\n---\n\nExternal Penetration Test Report\n==========================="…</code>, observed <code>…"026-09-17\n---\n\n# External Penetration Test Report\n\nPrepared for **Acme Paym"…</code>
- `t2:clean-room:save-nested` — Unrelated source lines changed. Expected <code>"1. Outer\n   - inner amber\n     - drift\n"</code>, observed <code>"1. Outer\n   * inner amber\n     * drift\n"</code>
- `t2:clean-room:edit-quote` — Markdown bytes differ. Expected <code>…"&gt;\n&gt; &gt; silver\n&gt; tide\n"</code>, observed <code>…"&gt;\n&gt; &gt; silver\n&gt; &gt; tide\n"</code>

### Source patch reference

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `89ce0ce0-9e8e-4182-b805-570de5586c58` · 2026-12-01T05:26:21.099Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [31]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### Tiptap Markdown (StarterKit)

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `349cca00-d7a5-4164-9d6f-75e113cc2178` · 2026-12-01T05:26:21.236Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [31]  
Failed 30 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:asitis:01-pentest-findings.md` — Unrelated source lines changed. Expected <code>"---\ntitle: \"External Penetration Test: Acme Payments API\"\nclient"…</code>, observed <code>"---\n\n## title: \"External Penetration Test: Acme Payments API\"\ncl"…</code>
- `t2:clean-room:save-nested` — Unrelated source lines changed. Expected <code>…"er\n     - drift\n"</code>, observed <code>…"er\n     - drift"</code>
- `t2:clean-room:edit-unicode` — Markdown bytes differ. Expected <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓\n"</code>, observed <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓"</code>

### Turndown

Corpus SHA-256 `68e8e04ae886d1c80c99e7cec93101d70bce855f52af6fc30bcdae246257a19c` · v22.23.1 · linux/x64  
Run `ed596776-282b-4355-9ee3-36e6949c86c1` · 2026-12-01T05:26:21.371Z · benchmark 0.1.0  
Subtrack universe sizes: html-to-markdown [147]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

Fixture excerpts retain their upstream licenses. Match each case ID to its registry row for attribution. [Licensing](../../LICENSING.md)
