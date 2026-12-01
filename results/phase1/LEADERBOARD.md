# Markdown benchmark · Phase 1

Coverage uses the full supplied corpus. Strict pass rates use each declared applicable set. Acceptance requires a complete, valid run. Percentages are rounded to two decimal places. A dash marks an empty denominator.

## 1. T1 parse and dialect conformance

Subtrack cells show strict passes / applicable cases. The spec labels identify the pinned corpus editions.

| Adapter | Version | Dialect | Declared features | Universe | Applicable / coverage | Executed | Strict passes / rate | CommonMark 0.31.2 [652] | GFM 0.29 [28] | Extensions | Dialect probes | Accepted |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| commonmark.js | 0.31.2 | commonmark | html_raw | 1163 | 666 / 57.27% | 666 | 666 / 100.00% | 652/652 | — | — | 14/14 | yes |
| Comrak (GFM) | 0.55.0 | gfm | html_raw, tables, strikethrough, task_lists, autolinks, tagfilter, footnotes, math_dollars | 1163 | 818 / 70.34% | 818 | 714 / 87.29% | 642/652 | 26/28 | 33/121 | 13/17 | yes |
| goldmark (GFM) | v1.8.7 | gfm | html_raw, tables, strikethrough, task_lists, autolinks | 1163 | 739 / 63.54% | 739 | 711 / 96.21% | 647/652 | 23/27 | 27/45 | 14/15 | yes |
| markdown-it (commonmark) | 15.0.3 | commonmark | html_raw | 1163 | 666 / 57.27% | 666 | 666 / 100.00% | 652/652 | — | — | 14/14 | yes |
| markdown-it (default) | 15.0.3 | gfm | html_raw, tables, strikethrough, linkify | 1163 | 742 / 63.80% | 742 | 734 / 98.92% | 648/652 | 8/11 | 64/64 | 14/15 | yes |
| Marked (commonmark) | 18.4.0 | commonmark | html_raw | 1163 | 666 / 57.27% | 666 | 662 / 99.40% | 648/652 | — | — | 14/14 | yes |
| Marked (gfm) | 18.4.0 | gfm | html_raw, tables, task_lists, strikethrough, autolinks | 1163 | 739 / 63.54% | 739 | 709 / 95.94% | 644/652 | 27/27 | 24/45 | 14/15 | yes |
| micromark + GFM | 4.0.3 | gfm | html_raw, tables, task_lists, strikethrough, autolinks, tagfilter, footnotes | 1163 | 769 / 66.12% | 769 | 707 / 91.94% | 639/652 | 25/28 | 29/73 | 14/16 | yes |
| pulldown-cmark (GFM) | 0.13.6 | gfm | html_raw, tables, strikethrough, task_lists, footnotes, math_dollars, wikilinks | 1163 | 826 / 71.02% | 826 | 790 / 95.64% | 649/652 | 11/13 | 118/145 | 12/16 | yes |
| remark + GFM | 4.0.1 | gfm | html_raw, tables, task_lists, strikethrough, autolinks, footnotes | 1163 | 767 / 65.95% | 767 | 698 / 91.00% | 633/652 | 22/27 | 29/73 | 14/15 | yes |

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

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `e93f37cd-7f39-4220-8fee-6fea24994223` · 2026-12-01T07:16:19.028Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], dialect-probes [20]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### Comrak (GFM)

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `27b8b806-7818-4404-b24e-1556d4d89513` · 2026-12-01T07:16:22.076Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 104 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-170` — Rendered HTML differs. Expected <code>"&lt;script type=\"text/javascript\"&gt;\n// JavaScript example\n\ndocum"…</code>, observed <code>"&amp;lt;script type=&amp;quot;text/javascript&amp;quot;&amp;gt; // JavaScrip"…</code>
- `t1:gfm@0.29:ex-634` — Rendered HTML differs. Expected <code>…"/txt&lt;/a&gt;&lt;/p&gt;&lt;p&gt;&lt;a href=\"xmpp:foo@bar.baz/txt@bin\"&gt;xmpp:foo@bar.baz/txt@bin&lt;"…</code>, observed <code>…"/txt&lt;/a&gt;&lt;/p&gt;&lt;p&gt;xmpp:foo@bar.baz/txt@bin&lt;/p&gt;&lt;p&gt;xmpp:foo@bar.baz/&lt;a href=\"mai"…</code>
- `t1:pulldown:math:1` — Rendered HTML differs. Expected <code>…" inline: &lt;span class=\"math math-inline\"&gt;\\sqrt{3x-1}+(1+x)^2&lt;/span&gt; &lt;span cl"…</code>, observed <code>…" inline: &lt;span data-math-style=\"inline\"&gt;\\sqrt{3x-1}+(1+x)^2&lt;/span&gt; &lt;span da"…</code>

### goldmark (GFM)

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `4f64c195-f34d-47ca-bf2e-911ff9e1c0c5` · 2026-12-01T07:16:22.515Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 28 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-226` — Rendered HTML differs. Expected <code>"&lt;p&gt;aaa&lt;br&gt;bbb&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;aaa &lt;br&gt;bbb&lt;/p&gt;"</code>
- `t1:gfm@0.29:ex-199` — Rendered HTML differs. Expected <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th align=\"center\"&gt;abc&lt;/th&gt;&lt;th align=\"right\"&gt;defghi&lt;/th&gt;&lt;/tr&gt;&lt;/t"…</code>, observed <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th style=\"text-align:center\"&gt;abc&lt;/th&gt;&lt;th style=\"text-align:righ"…</code>
- `t1:markdown-it:tables:4` — Rendered HTML differs. Expected <code>…"&gt;bar&lt;/td&gt;&lt;/tr&gt;&lt;/tbody&gt;&lt;/table&gt;&lt;/blockquote&gt;&lt;p&gt;baz|baz&lt;/p&gt;"</code>, observed <code>…"&gt;bar&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;td&gt;baz&lt;/td&gt;&lt;td&gt;baz&lt;/td&gt;&lt;/tr&gt;&lt;/tbody&gt;&lt;/table&gt;&lt;/blockquote"…</code>

### markdown-it (commonmark)

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `9f26cce6-f838-4df6-8336-2ae12212f743` · 2026-12-01T07:16:19.211Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], dialect-probes [20]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### markdown-it (default)

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `ff984a8e-17be-4956-b170-ca2b4bcccff2` · 2026-12-01T07:16:19.411Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 8 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-602` — Rendered HTML differs. Expected <code>"&lt;p&gt;&amp;lt;https://foo.bar/baz bim&amp;gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;&amp;lt;&lt;a href=\"https://foo.bar/baz\"&gt;https://foo.bar/baz&lt;/a&gt; bim&amp;gt"…</code>
- `t1:gfm@0.29:ex-199` — Rendered HTML differs. Expected <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th align=\"center\"&gt;abc&lt;/th&gt;&lt;th align=\"right\"&gt;defghi&lt;/th&gt;&lt;/tr&gt;&lt;/t"…</code>, observed <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th style=\"text-align:center\"&gt;abc&lt;/th&gt;&lt;th style=\"text-align:righ"…</code>
- `t1:clean-room:pipe-plain` — Rendered HTML differs. Expected <code>"&lt;p&gt;bin | mark --- | --- A | sea|sky&lt;/p&gt;"</code>, observed <code>"&lt;table&gt;&lt;thead&gt;&lt;tr&gt;&lt;th&gt;bin&lt;/th&gt;&lt;th&gt;mark&lt;/th&gt;&lt;/tr&gt;&lt;/thead&gt;&lt;tbod"…</code>

### Marked (commonmark)

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `61ef572e-e514-4428-9469-d9d19b810882` · 2026-12-01T07:16:19.570Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], dialect-probes [20]  
Failed 4 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-032` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"/f%C3%B6%C3%B6\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;&lt;a href=\"/föö\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>

### Marked (gfm)

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `58f82c67-c2a9-4b66-aca9-91b120d36764` · 2026-12-01T07:16:19.762Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 30 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-032` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"/f%C3%B6%C3%B6\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;&lt;a href=\"/föö\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>
- `t1:markdown-it:tables:2` — Rendered HTML differs. Expected <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th style=\"text-align:center\"&gt;Header 1&lt;/th&gt;&lt;th style=\"text-align"…</code>, observed <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th align=\"center\"&gt;Header 1&lt;/th&gt;&lt;th align=\"right\"&gt;Header 2&lt;/th&gt;&lt;"…</code>
- `t1:clean-room:pipe-plain` — Rendered HTML differs. Expected <code>"&lt;p&gt;bin | mark --- | --- A | sea|sky&lt;/p&gt;"</code>, observed <code>"&lt;table&gt;&lt;thead&gt;&lt;tr&gt;&lt;th&gt;bin&lt;/th&gt;&lt;th&gt;mark&lt;/th&gt;&lt;/tr&gt;&lt;/thead&gt;&lt;tbod"…</code>

### micromark + GFM

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `96fac392-113e-4ee3-bd3d-233850e0dcb8` · 2026-12-01T07:16:20.069Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 62 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-170` — Rendered HTML differs. Expected <code>"&lt;script type=\"text/javascript\"&gt;\n// JavaScript example\n\ndocum"…</code>, observed <code>"&amp;lt;script type=&amp;quot;text/javascript&amp;quot;&amp;gt; // JavaScrip"…</code>
- `t1:gfm@0.29:ex-633` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"mailto:foo@bar.baz\"&gt;mailto:foo@bar.baz&lt;/a&gt;&lt;/p&gt;&lt;p&gt;&lt;a"…</code>, observed <code>"&lt;p&gt;mailto:&lt;a href=\"mailto:foo@bar.baz\"&gt;foo@bar.baz&lt;/a&gt;&lt;/p&gt;&lt;p&gt;ma"…</code>
- `t1:pulldown:footnotes:1` — Rendered HTML differs. Expected <code>…"orem ipsum.&lt;sup class=\"footnote-reference\"&gt;&lt;a href=\"#a\"&gt;1&lt;/a&gt;&lt;/sup&gt; [^missi"…</code>, observed <code>…"orem ipsum.&lt;sup&gt;&lt;a aria-describedby=\"footnote-label\" data-footnote-ref=\"\" h"…</code>

### Prettier Markdown

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `6db397d3-6a8d-4248-ad8d-cce765bc5b3b` · 2026-12-01T07:16:20.995Z · benchmark 0.1.0  
Subtrack universe sizes: format-canonical [120]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### ProseMirror Markdown

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `0a44d57e-61e6-4746-b564-32c26f21279c` · 2026-12-01T07:16:21.125Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [31]  
Failed 30 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:asitis:01-pentest-findings.md` — Unrelated source lines changed. Expected <code>"---\ntitle: \"External Penetration Test: Acme Payments API\"\nclient"…</code>, observed <code>"---\n\n## title: \"External Penetration Test: Acme Payments API\" cl"…</code>
- `t2:clean-room:save-nested` — Unrelated source lines changed. Expected <code>"1. Outer\n   - inner amber\n     - drift\n"</code>, observed <code>"1. Outer\n   * inner amber\n     * drift"</code>
- `t2:clean-room:edit-unicode` — Markdown bytes differ. Expected <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓\n"</code>, observed <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓"</code>

### pulldown-cmark (GFM)

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `dfdf81a9-ffd4-4b29-9f52-296eb906849b` · 2026-12-01T07:16:22.311Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 36 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-548` — Rendered HTML differs. Expected <code>"&lt;p&gt;[[[foo]]]&lt;/p&gt;&lt;p&gt;[[[foo]]]: /url&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;[&lt;a href=\"foo\"&gt;foo&lt;/a&gt;]&lt;/p&gt;&lt;p&gt;[&lt;a href=\"foo\"&gt;foo&lt;/a&gt;]: /url&lt;/"…</code>
- `t1:gfm@0.29:ex-199` — Rendered HTML differs. Expected <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th align=\"center\"&gt;abc&lt;/th&gt;&lt;th align=\"right\"&gt;defghi&lt;/th&gt;&lt;/tr&gt;&lt;/t"…</code>, observed <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th style=\"text-align: center\"&gt;abc&lt;/th&gt;&lt;th style=\"text-align: ri"…</code>
- `t1:pulldown:math:25` — Rendered HTML differs. Expected <code>"&lt;p&gt;$1$2$3&lt;/p&gt;&lt;p&gt;$1$2&lt;span class=\"math math-inline\"&gt;3&lt;/span&gt;&lt;/p&gt;"…</code>, observed <code>"&lt;p&gt;&lt;span class=\"math math-inline\"&gt;1&lt;/span&gt;2$3&lt;/p&gt;&lt;p&gt;&lt;span class"…</code>

### remark + GFM

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `c172b09e-1b0b-49b4-aafc-68f818b8c3e9` · 2026-12-01T07:16:20.433Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [165], dialect-probes [20]  
Failed 69 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-021` — Rendered HTML differs. Expected <code>…"href=\"/bar\\/)\"&gt; "</code>, observed <code>…"href=\"/bar\\/)\"&gt;"</code>
- `t1:gfm@0.29:ex-279` — Rendered HTML differs. Expected <code>"&lt;ul&gt;&lt;li&gt;&lt;input disabled type=\"checkbox\"&gt; foo&lt;/li&gt;&lt;li&gt;&lt;input che"…</code>, observed <code>"&lt;ul class=\"contains-task-list\"&gt;&lt;li class=\"task-list-item\"&gt;&lt;inpu"…</code>
- `t1:pulldown:footnotes:1` — Rendered HTML differs. Expected <code>…"orem ipsum.&lt;sup class=\"footnote-reference\"&gt;&lt;a href=\"#a\"&gt;1&lt;/a&gt;&lt;/sup&gt; [^missi"…</code>, observed <code>…"orem ipsum.&lt;sup&gt;&lt;a aria-describedby=\"footnote-label\" data-footnote-ref=\"\" h"…</code>

### remark round trip

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `b9cdee57-57e3-486b-a823-b923c1155d2f` · 2026-12-01T07:16:21.379Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [31]  
Failed 22 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:asitis:01-pentest-findings.md` — Unrelated source lines changed. Expected <code>…"026-09-17\n---\n\nExternal Penetration Test Report\n==========================="…</code>, observed <code>…"026-09-17\n---\n\n# External Penetration Test Report\n\nPrepared for **Acme Paym"…</code>
- `t2:clean-room:save-nested` — Unrelated source lines changed. Expected <code>"1. Outer\n   - inner amber\n     - drift\n"</code>, observed <code>"1. Outer\n   * inner amber\n     * drift\n"</code>
- `t2:clean-room:edit-quote` — Markdown bytes differ. Expected <code>…"&gt;\n&gt; &gt; silver\n&gt; tide\n"</code>, observed <code>…"&gt;\n&gt; &gt; silver\n&gt; &gt; tide\n"</code>

### Source patch reference

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `ff668c08-61a6-4fcc-8132-5054ce50608d` · 2026-12-01T07:16:21.464Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [31]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### Tiptap Markdown (StarterKit)

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `704d0a3e-7cf2-4123-918b-d577ff4c8b9b` · 2026-12-01T07:16:21.639Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [31]  
Failed 30 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:asitis:01-pentest-findings.md` — Unrelated source lines changed. Expected <code>"---\ntitle: \"External Penetration Test: Acme Payments API\"\nclient"…</code>, observed <code>"---\n\n## title: \"External Penetration Test: Acme Payments API\"\ncl"…</code>
- `t2:clean-room:save-nested` — Unrelated source lines changed. Expected <code>…"er\n     - drift\n"</code>, observed <code>…"er\n     - drift"</code>
- `t2:clean-room:edit-unicode` — Markdown bytes differ. Expected <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓\n"</code>, observed <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓"</code>

### Turndown

Corpus SHA-256 `84912947571e04a9a5e04b4423f8ded48de93cc2c53873ab4930ac6abb419e5b` · v22.23.1 · linux/x64  
Run `9bdd2136-6d43-45bb-9e54-e69adbeae2f0` · 2026-12-01T07:16:21.817Z · benchmark 0.1.0  
Subtrack universe sizes: html-to-markdown [147]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

Fixture excerpts retain their upstream licenses. Match each case ID to its registry row for attribution. [Licensing](../../LICENSING.md)
