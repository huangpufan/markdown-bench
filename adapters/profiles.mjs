import { makeProfile } from './profile.mjs';

const raw = ['html_raw'];
const gfm = [...raw, 'tables', 'task_lists', 'strikethrough', 'autolinks'];
const footnotes = [...gfm, 'footnotes'];

// The host reads declarations. Each worker initializes only its selected engine.
const declarations = [
  makeProfile('commonmark-js', 'commonmark.js', 'commonmark', 'parser', 'commonmark', raw),
  makeProfile('markdown-it-commonmark', 'markdown-it (commonmark)', 'markdown-it', 'parser', 'commonmark', raw),
  makeProfile('markdown-it-default', 'markdown-it (default)', 'markdown-it', 'parser', 'gfm',
    [...raw, 'tables', 'strikethrough', 'linkify']),
  makeProfile('marked-commonmark', 'Marked (commonmark)', 'marked', 'parser', 'commonmark', raw),
  makeProfile('marked-gfm', 'Marked (gfm)', 'marked', 'parser', 'gfm', gfm),
  makeProfile('micromark-gfm', 'micromark + GFM', 'micromark', 'parser', 'gfm', [...gfm, 'tagfilter', 'footnotes']),
  makeProfile('remark-gfm', 'remark + GFM', 'remark-gfm', 'parser', 'gfm', footnotes),
  makeProfile('prettier-markdown', 'Prettier Markdown', 'prettier', 'formatter', 'gfm', gfm),
  makeProfile('prosemirror-markdown', 'ProseMirror Markdown', 'prosemirror-markdown', 'editor_serializer', 'commonmark', []),
  makeProfile('remark-roundtrip', 'remark round trip', 'remark-stringify', 'editor_serializer', 'gfm',
    [...footnotes, 'frontmatter']),
  {
    ...makeProfile('source-patch-reference', 'Source patch reference', 'markdown-bench', 'editor_serializer', 'gfm',
      [...gfm, 'frontmatter', 'math_dollars', 'footnotes', 'wikilinks', 'callouts']),
    roundtrip_policy: 'lossless_source',
  },
  makeProfile('tiptap-markdown', 'Tiptap Markdown (StarterKit)', '@tiptap/markdown', 'editor_serializer', 'gfm',
    ['strikethrough', 'autolinks']),
  makeProfile('turndown', 'Turndown', 'turndown', 'html2md', 'commonmark', []),
];

export const profiles = Object.fromEntries(declarations.map(p => [p.adapter_id, p]));
