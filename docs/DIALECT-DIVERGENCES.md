# Markdown dialects, equality and editing surfaces

A conformance claim needs a grammar edition, enabled extensions, rendering policy and comparison rule. Phase 1 uses CommonMark 0.31.2 examples and the five extension sections of GFM 0.29. The GFM specification is based on an earlier CommonMark edition. Running a GFM configuration on both sets makes disagreements visible. [CommonMark 0.31.2](https://spec.commonmark.org/0.31.2/) · [GFM 0.29](https://github.github.com/gfm/)

## Ten parsing decisions that change the result

| Axis | A discriminating input or choice | What the comparison observes |
| --- | --- | --- |
| 1. Specification edition | A CommonMark example parsed with a GFM preset | Keep the upstream example ID and edition. CommonMark and GFM extension subtracks have separate denominators. A package release number identifies the implementation. |
| 2. Soft and hard breaks | A plain newline, two trailing spaces or a backslash before a newline | Plain newlines can render as collapsible whitespace. An explicit break usually creates a `br` element. A breaks-always option changes the document tree. Whitespace in code remains significant. |
| 3. Lists and numbering | A multi-digit first marker, a nested continuation, or a blank line between items | Indentation depends on the marker and padding. The first number can set an ordered list's start. Tight and loose lists differ in paragraph wrappers. A serializer can renumber later items while retaining list semantics. |
| 4. Tables | A pipe-delimited row, a delimiter row and an escaped pipe in a cell | CommonMark can leave the lines in a paragraph. Table extensions add rows, header cells and alignment. The comparison preserves differences between an alignment attribute and a style declaration. |
| 5. Autolinks and wikilinks | `<https://example.org>`, `www.example.org` or `[[Harbor]]` | Angle autolinks belong to CommonMark. GFM literal autolinks and general linkifiers have different boundary and punctuation rules. A wikilink adds a host-specific destination or alias resolution policy. |
| 6. Raw HTML and filtering | An inline HTML span and a disallowed GFM tag such as `title` | Raw HTML can be preserved, escaped, or represented as text in a model. GFM tag filtering escapes a particular set of tag names. Host sanitization and URL policies are separate rendering decisions. |
| 7. Dollar math | A price such as `$5` next to a delimited expression | Delimiter rules determine whether a currency symbol starts math. Code spans, whitespace and adjacent digits can change the decision. A math-aware serializer must preserve the expression and its boundaries. |
| 8. Footnotes | A reference `[^n]` and a matching definition | Observe reference anchors, generated IDs, backlinks and footnote placement. Micromark and remark support footnotes through their GFM packages. The frozen GFM extension examples and additional footnote fixtures have different origins. |
| 9. Frontmatter | Opening and closing `---` around a YAML mapping | A configured processor can produce a metadata node. Another can recognize a thematic break or setext heading. Even when the body renders identically, quotes and metadata spelling can change on export. |
| 10. Callouts, directives and MDX | A quote beginning with `[!note]`, a MyST directive, or an MDX component | The host can interpret structured content where a plain parser sees text, a quote or code. Target selection must name the dialect and feature. A generic HTML reference cannot establish component, directive or application behavior. |

The micromark GFM HTML extension filters disallowed tags. The registered remark-rehype pipeline allows raw HTML through, and declares no tag filter. ProseMirror's default Markdown schema and parser treat embedded HTML as text. Tiptap StarterKit in headless Node recognizes strike and autolinks, while structured tables and task checkboxes require additional extensions. The source-patch baseline preserves extension spelling by retaining the source string. [Micromark GFM](https://github.com/micromark/micromark-extension-gfm) · [remark-gfm](https://github.com/remarkjs/remark-gfm) · [ProseMirror adapter](../adapters/t2/prosemirror-markdown.mjs)

Dialect-specific semantics have their own published definitions. [Obsidian Flavored Markdown](https://help.obsidian.md/Editing+and+formatting/Obsidian+Flavored+Markdown) · [Pandoc math](https://pandoc.org/MANUAL.html#math) · [MyST roles and directives](https://myst-parser.readthedocs.io/en/latest/syntax/roles-and-directives.html) · [MDX syntax](https://mdxjs.com/docs/what-is-mdx/)

## Four round-trip contracts

A profile declares a policy. Each case independently chooses an equality test and can require unchanged surrounding lines. The four observed fidelity metrics let readers evaluate several requirements on the same output.

| Policy | Promise | What can falsify it |
| --- | --- | --- |
| `lossless_source` | A no-op save returns the original source. An edit changes only the requested range. | A changed line ending, reference label, fence length or final newline fails exact equality. A displaced untouched line fails the preservation check. |
| `canonical_format` | Formatting or conversion produces the specified canonical target under the case options. A canonical formatting case also requires a stable second save. | A formatter can stabilize to different bytes from the golden file. A converter can hit golden bytes while losing an HTML attribute on re-render. |
| `semantic_ast` | Parsing the output represents the intended document structure. Source spelling can change during whole-document serialization. | A dropped node or changed list nesting alters structure. Under the frozen byte-exact fixtures, even a semantically equivalent rewrite still records a strict failure. |
| `lossy_declared` | A case explicitly specifies an acceptable reduced Markdown or semantic HTML target for a known conversion. | Losing additional content fails that target. This policy has no public Phase 1 adapter. |

T2 compares exact target strings (including CRLF), complete untouched lines around an edit, normalized reference HTML and exact equality of the second output to the first. For no-op saves the untouched-lines check compares the entire source. For HTML conversion the reference renders the first output before the second import. For `ast_semantic` cases, the runner compares markdown-it token trees with source maps, spelling markers and nesting-level metadata omitted. The frozen T2 round-trip suite uses byte-exact targets. The semantic HTML axis uses micromark with GFM extensions, then the fixed parse5 normalizer. Extension meaning beyond that renderer requires dedicated cases. [Runner](../src/core/runner.ts) · [HTML normalization](../src/core/html-normalizer.ts)

## Four interactive editing paradigms for T3

| Paradigm | Where the user edits | Distinguishing observation after an edit |
| --- | --- | --- |
| `source` | Plain Markdown buffer | Read the caret, source selection and exported buffer, including invisible line endings. |
| `split` | Source pane alongside a rendered pane | Observe source selection and the corresponding preview block after rendering settles. Record scroll correspondence separately. |
| `live_preview` | A single surface whose markup appears or disappears around the caret | Move the caret across a delimiter, type, then leave the block. Read visible text and selection through both mode transitions. |
| `model_wysiwyg` | Structured editing surface with model-backed selection | Exercise native input, undo and export. Reopen the exported Markdown and compare the actual document and selection required by the case. |

A headless serializer exercises model import/export. T3 will exercise keyboard, composition, clipboard, focus and geometry in a browser. [Planned browser protocol](ADAPTER-PROTOCOL.md#planned-t3-browser-protocol)
