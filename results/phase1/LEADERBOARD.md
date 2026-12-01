# Markdown benchmark · Phase 1

Coverage uses the full supplied corpus. Strict pass rates use each declared applicable set. Acceptance requires a complete, valid run. Percentages are rounded to two decimal places. A dash marks an empty denominator.

## 1. T1 parse and dialect conformance

Subtrack cells show strict passes / applicable cases. The spec labels identify the pinned corpus editions.

| Adapter | Version | Dialect | Declared features | Universe | Applicable / coverage | Executed | Strict passes / rate | CommonMark 0.31.2 [652] | GFM 0.29 [28] | Extensions | Dialect probes | Accepted |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| commonmark.js | 0.31.2 | commonmark | html_raw | 1905 | 980 / 51.44% | 980 | 975 / 99.49% | 652/652 | — | 308/313 | 15/15 | yes |
| Comrak (GFM) | 0.55.0 | gfm | html_raw, tables, strikethrough, task_lists, autolinks, tagfilter, footnotes, math_dollars | 1905 | 1245 / 65.35% | 1245 | 1086 / 87.23% | 642/652 | 26/28 | 403/546 | 15/19 | yes |
| goldmark (GFM) | v1.8.7 | gfm | html_raw, tables, strikethrough, task_lists, autolinks | 1905 | 1154 / 60.58% | 1154 | 1047 / 90.73% | 647/652 | 23/27 | 362/458 | 15/17 | yes |
| markdown-it (commonmark) | 15.0.3 | commonmark | html_raw | 1905 | 980 / 51.44% | 980 | 965 / 98.47% | 652/652 | — | 298/313 | 15/15 | yes |
| markdown-it (default) | 15.0.3 | gfm | html_raw, tables, strikethrough, linkify | 1905 | 1148 / 60.26% | 1148 | 1078 / 93.90% | 648/652 | 8/11 | 407/468 | 15/17 | yes |
| Marked (commonmark) | 18.4.0 | commonmark | html_raw | 1905 | 980 / 51.44% | 980 | 926 / 94.49% | 648/652 | — | 263/313 | 15/15 | yes |
| Marked (gfm) | 18.4.0 | gfm | html_raw, tables, task_lists, strikethrough, autolinks | 1905 | 1154 / 60.58% | 1154 | 1042 / 90.29% | 644/652 | 27/27 | 355/458 | 16/17 | yes |
| micromark + GFM | 4.0.3 | gfm | html_raw, tables, task_lists, strikethrough, autolinks, tagfilter, footnotes | 1905 | 1195 / 62.73% | 1195 | 1068 / 89.37% | 639/652 | 25/28 | 388/497 | 16/18 | yes |
| pulldown-cmark (GFM) | 0.13.6 | gfm | html_raw, tables, strikethrough, task_lists, footnotes, math_dollars, wikilinks | 1905 | 1253 / 65.77% | 1253 | 1145 / 91.38% | 649/652 | 11/13 | 472/570 | 13/18 | yes |
| remark + GFM | 4.0.1 | gfm | html_raw, tables, task_lists, strikethrough, autolinks, footnotes | 1905 | 1193 / 62.62% | 1193 | 1046 / 87.68% | 633/652 | 22/27 | 375/497 | 16/17 | yes |

## 2. T2 canonical formatting and HTML → Markdown

| Adapter | Version | Category | Applicable / coverage | Strict passes / rate | Second-save idempotent | Semantic HTML equivalent | Accepted |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Prettier Markdown | 3.10.1 | formatter | 120 / 6.30% | 120 / 100.00% | 100.00% | 90.00% | yes |
| Turndown | 7.2.5 | html2md | 158 / 8.29% | 152 / 96.20% | 96.20% | 23.42% | yes |

## 3. T2 bidirectional round-trip fidelity

| Adapter | Version | Round-trip policy | Applicable / coverage | Strict passes / rate | Byte-exact | Unrelated lines preserved | Semantic HTML equivalent | Second-save idempotent | Accepted |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ProseMirror Markdown | 1.14.0 | semantic_ast | 39 / 2.05% | 1 / 2.56% | 2.56% | 5.13% | 69.23% | 94.87% | yes |
| remark round trip | 11.0.0 | semantic_ast | 39 / 2.05% | 13 / 33.33% | 33.33% | 35.90% | 97.44% | 100.00% | yes |
| Source patch reference | 0.1.0 | lossless_source | 39 / 2.05% | 39 / 100.00% | 100.00% | 100.00% | 100.00% | 100.00% | yes |
| Tiptap Markdown (StarterKit) | 3.35.1 | semantic_ast | 39 / 2.05% | 1 / 2.56% | 2.56% | 5.13% | 61.54% | 76.92% | yes |

## Detailed subtracks and failure notes

### commonmark.js

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `b6f9ffac-531f-4cc2-9b1f-ca3faf6a18e0` · 2026-12-01T11:28:32.622Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], extensions [865], dialect-probes [39]  
Failed 5 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:pulldown:regression:133` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"foo\" title=\"bar\"&gt;link&lt;/a&gt;&lt;/p&gt;&lt;blockquote&gt;&lt;p&gt;&lt;a href"…</code>, observed <code>"&lt;p&gt;[link]( foo &amp;quot;bar&amp;quot; )&lt;/p&gt;&lt;blockquote&gt;&lt;p&gt;[link]( foo "…</code>
- `t1:markdown-it:commonmark_extras:47` — Rendered HTML differs. Expected <code>"&lt;blockquote&gt;&lt;/blockquote&gt;&lt;p&gt;&lt;a href=\"bar\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>, observed <code>"&lt;blockquote&gt;&lt;p&gt;&lt;a href=\"bar\"&gt;foo&lt;/a&gt;&lt;/p&gt;&lt;/blockquote&gt;"</code>

### Comrak (GFM)

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `2cca4b8a-10d8-42b9-bf22-5c46f836a98a` · 2026-12-01T11:28:38.413Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [865], dialect-probes [39]  
Failed 159 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-170` — Rendered HTML differs. Expected <code>"&lt;script type=\"text/javascript\"&gt;\n// JavaScript example\n\ndocum"…</code>, observed <code>"&amp;lt;script type=&amp;quot;text/javascript&amp;quot;&amp;gt; // JavaScrip"…</code>
- `t1:gfm@0.29:ex-634` — Rendered HTML differs. Expected <code>…"/txt&lt;/a&gt;&lt;/p&gt;&lt;p&gt;&lt;a href=\"xmpp:foo@bar.baz/txt@bin\"&gt;xmpp:foo@bar.baz/txt@bin&lt;"…</code>, observed <code>…"/txt&lt;/a&gt;&lt;/p&gt;&lt;p&gt;xmpp:foo@bar.baz/txt@bin&lt;/p&gt;&lt;p&gt;xmpp:foo@bar.baz/&lt;a href=\"mai"…</code>
- `t1:cmark-gfm:regression:17` — Rendered HTML differs. Expected <code>"&lt;/script&gt;&lt;/pre&gt;&lt;/style&gt;"</code>, observed <code>"&amp;lt;/script&amp;gt;&lt;/pre&gt;&amp;lt;/style&amp;gt; "</code>

### goldmark (GFM)

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `65529ebb-caa3-4ee2-88c9-4db98cb04659` · 2026-12-01T11:28:39.573Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [865], dialect-probes [39]  
Failed 107 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-226` — Rendered HTML differs. Expected <code>"&lt;p&gt;aaa&lt;br&gt;bbb&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;aaa &lt;br&gt;bbb&lt;/p&gt;"</code>
- `t1:gfm@0.29:ex-199` — Rendered HTML differs. Expected <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th align=\"center\"&gt;abc&lt;/th&gt;&lt;th align=\"right\"&gt;defghi&lt;/th&gt;&lt;/tr&gt;&lt;/t"…</code>, observed <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th style=\"text-align:center\"&gt;abc&lt;/th&gt;&lt;th style=\"text-align:righ"…</code>
- `t1:cmark-gfm:regression:1` — Rendered HTML differs. Expected <code>"&lt;p&gt;line1&lt;/p&gt;&lt;p&gt;line2&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;line1 line2&lt;/p&gt;"</code>

### markdown-it (commonmark)

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `049295be-f539-43ec-8245-103ef427db8f` · 2026-12-01T11:28:32.987Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], extensions [865], dialect-probes [39]  
Failed 15 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:pulldown:regression:109` — Rendered HTML differs. Expected <code>…"&lt;/li&gt;&lt;li&gt;&lt;/li&gt;&lt;li&gt;&lt;/li&gt;&lt;li&gt;&lt;/li&gt;&lt;/ul&gt;"</code>, observed <code>…"&lt;/li&gt;&lt;li&gt;&lt;/li&gt;&lt;/ul&gt;&lt;ul&gt;&lt;li&gt;&lt;/li&gt;&lt;/ul&gt;&lt;ul&gt;&lt;li&gt;&lt;/li&gt;&lt;/ul&gt;"</code>

### markdown-it (default)

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `8b16422a-8c48-42f1-b64f-7e274a90cc4c` · 2026-12-01T11:28:33.407Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [865], dialect-probes [39]  
Failed 70 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-602` — Rendered HTML differs. Expected <code>"&lt;p&gt;&amp;lt;https://foo.bar/baz bim&amp;gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;&amp;lt;&lt;a href=\"https://foo.bar/baz\"&gt;https://foo.bar/baz&lt;/a&gt; bim&amp;gt"…</code>
- `t1:gfm@0.29:ex-199` — Rendered HTML differs. Expected <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th align=\"center\"&gt;abc&lt;/th&gt;&lt;th align=\"right\"&gt;defghi&lt;/th&gt;&lt;/tr&gt;&lt;/t"…</code>, observed <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th style=\"text-align:center\"&gt;abc&lt;/th&gt;&lt;th style=\"text-align:righ"…</code>
- `t1:cmark-gfm:regression:8` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;del&gt;&lt;strong&gt;&lt;em&gt;&lt;code&gt;this&lt;/code&gt;&lt;/em&gt;&lt;/strong&gt;&lt;/del&gt;&lt;br&gt;&lt;de"…</code>, observed <code>"&lt;p&gt;&lt;s&gt;&lt;strong&gt;&lt;em&gt;&lt;code&gt;this&lt;/code&gt;&lt;/em&gt;&lt;/strong&gt;&lt;/s&gt;&lt;br&gt;&lt;s&gt;&lt;em&gt;"…</code>

### Marked (commonmark)

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `fc299a0e-9dcc-4d1c-b488-092ee4a34468` · 2026-12-01T11:28:33.675Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], extensions [865], dialect-probes [39]  
Failed 54 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-032` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"/f%C3%B6%C3%B6\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;&lt;a href=\"/föö\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>
- `t1:cmark-gfm:regression:9` — Rendered HTML differs. Expected <code>…"hema.org/City\"&gt; &lt;meta content=\"Springfield\" itemprop=\"name\"&gt; &lt;/span&gt;&lt;/p&gt;"</code>, observed <code>…"hema.org/City\"&gt;&lt;/p&gt;&lt;meta content=\"Springfield\" itemprop=\"name\"&gt; &lt;/span&gt; "</code>
- `t1:pulldown:regression:57` — Rendered HTML differs. Expected <code>"&lt;p&gt;[a&lt;/p&gt;&lt;blockquote&gt;&lt;p&gt;b]: /foo&lt;/p&gt;&lt;/blockquote&gt;&lt;p&gt;[a b] [a &amp;gt;"…</code>, observed <code>"&lt;p&gt;[a b] &lt;a href=\"/foo\"&gt;a &amp;gt; b&lt;/a&gt;&lt;/p&gt;"</code>

### Marked (gfm)

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `751a85de-799a-4490-995a-9d89c47d7d00` · 2026-12-01T11:28:33.991Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [865], dialect-probes [39]  
Failed 112 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-032` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"/f%C3%B6%C3%B6\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;&lt;a href=\"/föö\" title=\"föö\"&gt;foo&lt;/a&gt;&lt;/p&gt;"</code>
- `t1:cmark-gfm:regression:9` — Rendered HTML differs. Expected <code>…"hema.org/City\"&gt; &lt;meta content=\"Springfield\" itemprop=\"name\"&gt; &lt;/span&gt;&lt;/p&gt;"</code>, observed <code>…"hema.org/City\"&gt;&lt;/p&gt;&lt;meta content=\"Springfield\" itemprop=\"name\"&gt; &lt;/span&gt; "</code>
- `t1:pulldown:regression:4` — Rendered HTML differs. Expected <code>…"itle C&lt;/th&gt;&lt;th style=\"text-align: right\"&gt;Title D&lt;/th&gt;&lt;/tr&gt;&lt;/thead&gt;&lt;tbody&gt;&lt;t"…</code>, observed <code>…"itle C&lt;/th&gt;&lt;th align=\"right\"&gt;Title D&lt;/th&gt;&lt;/tr&gt;&lt;/thead&gt;&lt;tbody&gt;&lt;tr&gt;&lt;td&gt;Conten"…</code>

### micromark + GFM

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `7d0e69a4-cca2-4824-bfec-98d7d6e1bda3` · 2026-12-01T11:28:34.671Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [865], dialect-probes [39]  
Failed 127 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-170` — Rendered HTML differs. Expected <code>"&lt;script type=\"text/javascript\"&gt;\n// JavaScript example\n\ndocum"…</code>, observed <code>"&amp;lt;script type=&amp;quot;text/javascript&amp;quot;&amp;gt; // JavaScrip"…</code>
- `t1:gfm@0.29:ex-633` — Rendered HTML differs. Expected <code>"&lt;p&gt;&lt;a href=\"mailto:foo@bar.baz\"&gt;mailto:foo@bar.baz&lt;/a&gt;&lt;/p&gt;&lt;p&gt;&lt;a"…</code>, observed <code>"&lt;p&gt;mailto:&lt;a href=\"mailto:foo@bar.baz\"&gt;foo@bar.baz&lt;/a&gt;&lt;/p&gt;&lt;p&gt;ma"…</code>
- `t1:cmark-gfm:regression:5` — Rendered HTML differs. Expected <code>"&lt;p&gt;a*&lt;em&gt;&lt;em&gt;b&lt;/em&gt; c&lt;/em&gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;a**&lt;em&gt;b&lt;/em&gt; c*&lt;/p&gt;"</code>

### Prettier Markdown

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `242f6135-4dac-4e6e-aaa4-28cabcce97ae` · 2026-12-01T11:28:36.432Z · benchmark 0.1.0  
Subtrack universe sizes: format-canonical [120]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### ProseMirror Markdown

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `9b346c00-11ea-41e1-8b32-09722d4ab0e2` · 2026-12-01T11:28:36.614Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [39]  
Failed 38 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:asitis:01-pentest-findings.md` — Unrelated source lines changed. Expected <code>"---\ntitle: \"External Penetration Test: Acme Payments API\"\nclient"…</code>, observed <code>"---\n\n## title: \"External Penetration Test: Acme Payments API\" cl"…</code>
- `t2:clean-room:save-nested` — Unrelated source lines changed. Expected <code>"1. Outer\n   - inner amber\n     - drift\n"</code>, observed <code>"1. Outer\n   * inner amber\n     * drift"</code>
- `t2:clean-room:edit-unicode` — Markdown bytes differ. Expected <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓\n"</code>, observed <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓"</code>

### pulldown-cmark (GFM)

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `1c8cad0f-e691-431b-aa99-73bbb5bb051b` · 2026-12-01T11:28:38.987Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [865], dialect-probes [39]  
Failed 108 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-548` — Rendered HTML differs. Expected <code>"&lt;p&gt;[[[foo]]]&lt;/p&gt;&lt;p&gt;[[[foo]]]: /url&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;[&lt;a href=\"foo\"&gt;foo&lt;/a&gt;]&lt;/p&gt;&lt;p&gt;[&lt;a href=\"foo\"&gt;foo&lt;/a&gt;]: /url&lt;/"…</code>
- `t1:gfm@0.29:ex-199` — Rendered HTML differs. Expected <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th align=\"center\"&gt;abc&lt;/th&gt;&lt;th align=\"right\"&gt;defghi&lt;/th&gt;&lt;/tr&gt;&lt;/t"…</code>, observed <code>…"&lt;thead&gt;&lt;tr&gt;&lt;th style=\"text-align: center\"&gt;abc&lt;/th&gt;&lt;th style=\"text-align: ri"…</code>
- `t1:cmark-gfm:regression:13` — Rendered HTML differs. Expected <code>…"s=\"footnote-ref\"&gt;&lt;a data-footnote-ref=\"\" href=\"#fn-1\" id=\"fnref-1\"&gt;1&lt;/a&gt;&lt;/s"…</code>, observed <code>…"s=\"footnote-reference\"&gt;&lt;a href=\"#1\"&gt;1&lt;/a&gt;&lt;/sup&gt;&lt;/p&gt;&lt;table&gt;&lt;thead&gt;&lt;tr&gt;&lt;th&gt;Co"…</code>

### remark + GFM

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `c4a7c515-b464-4930-981f-0f45c89f5050` · 2026-12-01T11:28:35.544Z · benchmark 0.1.0  
Subtrack universe sizes: commonmark [652], gfm [28], extensions [865], dialect-probes [39]  
Failed 147 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t1:commonmark@0.31.2:ex-021` — Rendered HTML differs. Expected <code>…"href=\"/bar\\/)\"&gt; "</code>, observed <code>…"href=\"/bar\\/)\"&gt;"</code>
- `t1:gfm@0.29:ex-279` — Rendered HTML differs. Expected <code>"&lt;ul&gt;&lt;li&gt;&lt;input disabled type=\"checkbox\"&gt; foo&lt;/li&gt;&lt;li&gt;&lt;input che"…</code>, observed <code>"&lt;ul class=\"contains-task-list\"&gt;&lt;li class=\"task-list-item\"&gt;&lt;inpu"…</code>
- `t1:cmark-gfm:regression:5` — Rendered HTML differs. Expected <code>"&lt;p&gt;a*&lt;em&gt;&lt;em&gt;b&lt;/em&gt; c&lt;/em&gt;&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;a**&lt;em&gt;b&lt;/em&gt; c*&lt;/p&gt;"</code>

### remark round trip

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `45757e60-f767-4084-b3ab-28ec629bd19f` · 2026-12-01T11:28:37.030Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [39]  
Failed 26 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:asitis:01-pentest-findings.md` — Unrelated source lines changed. Expected <code>…"026-09-17\n---\n\nExternal Penetration Test Report\n==========================="…</code>, observed <code>…"026-09-17\n---\n\n# External Penetration Test Report\n\nPrepared for **Acme Paym"…</code>
- `t2:clean-room:save-nested` — Unrelated source lines changed. Expected <code>"1. Outer\n   - inner amber\n     - drift\n"</code>, observed <code>"1. Outer\n   * inner amber\n     * drift\n"</code>
- `t2:clean-room:edit-quote` — Markdown bytes differ. Expected <code>…"&gt;\n&gt; &gt; silver\n&gt; tide\n"</code>, observed <code>…"&gt;\n&gt; &gt; silver\n&gt; &gt; tide\n"</code>

### Source patch reference

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `c7e65308-5c93-4fa5-ac84-cfa1343a9c9f` · 2026-12-01T11:28:37.163Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [39]  
Failed 0 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

No unexpected failures recorded.

### Tiptap Markdown (StarterKit)

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `b7968b44-884d-4307-b9d2-83ebbcf77876` · 2026-12-01T11:28:37.431Z · benchmark 0.1.0  
Subtrack universe sizes: roundtrip-fidelity [39]  
Failed 38 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:asitis:01-pentest-findings.md` — Unrelated source lines changed. Expected <code>"---\ntitle: \"External Penetration Test: Acme Payments API\"\nclient"…</code>, observed <code>"---\n\n## title: \"External Penetration Test: Acme Payments API\"\ncl"…</code>
- `t2:clean-room:save-nested` — Unrelated source lines changed. Expected <code>…"er\n     - drift\n"</code>, observed <code>…"er\n     - drift"</code>
- `t2:clean-room:edit-unicode` — Markdown bytes differ. Expected <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓\n"</code>, observed <code>…"👩🏽‍🔬\n\n潮汐 银 ⚓"</code>

### Turndown

Corpus SHA-256 `71e36fdba12d08022c7b0a78cb1999062cad453f25a5333f57a598ef93a5b4ad` · v22.23.1 · linux/x64  
Run `0751edab-9868-4430-b7ec-c085528a90ff` · 2026-12-01T11:28:37.759Z · benchmark 0.1.0  
Subtrack universe sizes: html-to-markdown [162]  
Failed 6 · known divergences 0 · errors 0 · timeouts 0 · skipped 0

- `t2:clean-room:paste-docs-run` — Reference HTML differs. Expected <code>"&lt;p&gt;Deliver the &lt;strong&gt;signed chart&lt;/strong&gt; today.&lt;/p&gt;"</code>, observed <code>"&lt;p&gt;**&lt;/p&gt;\n&lt;p&gt;Deliver the signed chart today.&lt;/p&gt;\n&lt;p&gt;**&lt;/p&gt;"</code>

Fixture excerpts retain their upstream licenses. Match each case ID to its registry row for attribution. [Licensing](../../LICENSING.md)
