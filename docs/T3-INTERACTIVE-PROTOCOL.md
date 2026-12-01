# T3 interactive Markdown editor protocol

Run `npm run bench:t3` with Node 22, installed dependencies and a Playwright Chromium installation. For one editor, run `npx tsx src/t3/cli.ts run --adapter codemirror6 --out results/tmp/t3`. The command writes one JSON receipt per selected editor and a Markdown leaderboard. A rejected run exits nonzero. The pinned corpus consists of 61 original MIT-licensed cases in `corpora/clean-room/t3-interactive-cases.json`.

## Browser boundary

Vite bundles the registered entry pages in memory. An ephemeral HTTP server on 127.0.0.1 serves those assets. Playwright launches headless Chromium with proxying disabled and loopback in NO_PROXY. The launcher tries Playwright's matching browser first and looks for cached Linux Chromium builds if the matching executable is missing. The receipt records the browser version actually used.

Each case starts in a fresh browser context, with an initial viewport (default 960 × 720) and local clipboard permissions. Cases run serially. The runner loads the initial Markdown, performs each action, waits for an animation frame and reads the exported Markdown. Each observation's array index corresponds to one step in the pinned corpus. The case deadline is 15 seconds. The context is closed on success, error and timeout.

### Page bridge

Expose a single object at `window.__MB_T3__`. The TypeScript contract is `T3BrowserBridge` in `src/t3/types.ts`.

| Member | Contract |
| --- | --- |
| `ready` | Boolean indicating that the bridge can accept a document. |
| `load(markdown)` | Mount a fresh editor containing the supplied text. Resolve after initialization. |
| `exportMarkdown()` | Return the current document as a string, preserving focus, selection, history and live composition. |
| `reopen(markdown)` | Destroy the old editor and remount from the supplied saved string. |
| `focusText(needle, position?)` | Locate the first matching text, scroll it into view and return CSS viewport coordinates for a physical mouse click. Position defaults to end. Start, end, middle and a UTF-16 offset within the match are supported. The anchor case requires centering the target when scrolling permits. |
| `getScrollContainerSelector()` | CSS selector for the unique editor scroller whose scrollTop responds to scrolling. |
| `getEditorRootSelector()` | CSS selector for the mounted editor root. |
| `getDiagnostics?()` | Optional mode, revision and lastSaved metadata. Scoring uses runner observations. |

The setup and reopen methods own editor construction. All document edits travel through browser input. CodeMirror resolves coordinates with `coordsAtPos`. The unwrapped textarea measures text using the browser's font shaping and fixed line height. Both adapters support source-level editing. Their declared capability lists are in `adapters/t3/registry.ts`.

### Actions and observations

| Corpus operation | Browser behavior |
| --- | --- |
| click, anchor | Resolve coordinates and click. Anchor also samples the scroller before the click. |
| click with `target` | Click the first rendered checkbox, empty table cell or empty code block in the editor root (`checkbox`, `emptyCell`, `emptyCode`). Each fixture supplies a source `needle` and `position` addressing the same location. Editors that display literal Markdown receive a physical click at that source position. |
| resize | Set the viewport to the supplied positive integer `width` and `height` in CSS pixels. The next observation samples the new layout after an animation frame. |
| type, press | Send Playwright keyboard input. Selection, navigation, formatting, copy, undo and redo use physical key combinations. |
| paste | Write plain text to the browser clipboard and press Control+V. Copy-paste cases use Control+C followed by Control+V on the actual selection. |
| compose, ime | Send CDP Input.imeSetComposition with a UTF-16 selection. An empty composition cancels. The ime operation follows composition with Input.insertText for commit. |
| blur | Click the exterior margin of the editor. Reserve a point at (2, 2) for this action. |
| export, reopen | Export the live document. Reopen passes the string from that editor into its remount operation and samples the successor. |

The runner records page-level horizontal overflow, absolute scroll displacement from the anchor, target visibility, the paste sentinel, cumulative composition updates, page exceptions and console errors. Anchor visibility uses a DOM text range for rich editors. When the target moves into a nested textarea, the runner checks that its value contains the anchor and its visible bounds intersect the scroller viewport. For the fixed-height unwrapped textarea it uses the target line's position within the scroller. The narrow and wide cases allow one CSS pixel of horizontal overflow. The anchor case allows four CSS pixels of scroll movement at each sampled step and requires the target to remain visible.

## Cases and scoring

| Dimension | Cases | Observable behavior |
| --- | ---: | --- |
| D1 | 27 | Split, unwrap, join and indent blocks. Move the caret between blocks, toggle task checkboxes, apply and remove inline marks, and nest emphasis inside bold. |
| D2 | 12 | Paste at paragraph and list boundaries, copy, undo, delete or replace a cross-block selection, and replace a whole note. |
| D3 | 4 | Edit at 360 and 960 pixels, narrow the viewport with a live caret, and measure scroll stability in an 80-paragraph document. |
| D4 | 8 | Commit in paragraphs, lists and tables. Cancel after a shortcut, click away during composition, undo a commit, and delete one family emoji. |
| D5 | 6 | Edit populated and empty cells and fences. Check untouched lines, verbatim front matter and persistence after reopen. |
| D6 | 4 | Edit a 35-level blockquote and replay three materialized routes for seeds 1709, 4211 and 8077. |

The two strike cases score the S and X variants of the Control+Shift shortcut independently. Cross-block range edits use Control+Shift+End or Control+Shift+Home from a caret inside the document. The resize case checks the export on either side of the resize and types again without refocusing. A source editor can place its caret inside a literal task marker. The checkbox assertion requires an actual change to the saved marker.

The three seeds identify fixed input sequences. Seed 8077 begins with a selection replacement and checks the full export through IME commit, paste, undo, redo and reopen. The IME cases use Chromium composition events and cover neither a platform IME candidate window nor a physical device.

The case schema defines the operation and assertion vocabulary. Assertions default to the last observation. An explicit `at` is a one-based step number. `same` compares exports across steps, `exact` compares the full string, and `pattern` uses a Unicode regular expression. `sameStructure` compares CommonMark rendering with the table rule enabled, so indented text must parse as the expected child list. The D5 table case checks the complete edited table at export and after reopening. The D5 paragraph case records independent assertions for the edited text and unrelated lines. Receipts retain the observations needed to replay every verdict.

Every registered adapter executes the full corpus. Required capabilities document the skill each case exercises. They never reduce the denominator. All assertions in a case must pass to earn one point. A completed run may therefore be accepted with behavioral failures. A skipped, errored, timed-out, duplicate, missing or extraneous outcome rejects the run. So do an incomplete observation trace, a verdict inconsistent with the oracle or a changed corpus digest. The leaderboard gives passes / total for each dimension and the whole corpus.

Both schemas use strict JSON Schema draft-07 with closed objects. `validateReceipt` checks structure. `verifyAccepted` additionally checks the pinned corpus, replays the oracle and recomputes the counters. The receipt includes run identity, Node and Chromium versions, adapter profile, corpus SHA-256 and a digest covering the implementation, schemas and package lock. These checks detect inconsistent evidence. Receipts originate from a trusted runner and are unsigned.

## Registering an editor

Add a page under `adapters/t3/<id>/`, implement the bridge and append its relative HTML path and profile to the registry. Declare the loaded package and version, paradigm, round-trip policy and supported capabilities. Use the provided bridge for initialization, location and export. Keep case IDs, expected results and special-case editing behavior out of adapter code. The CLI picks up the new entry through `--adapter all`. Run type checking, the browser suite and the full benchmark, then inspect failed assertion details in the receipt.
