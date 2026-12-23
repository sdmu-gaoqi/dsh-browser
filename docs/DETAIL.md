![Bookmark bar panel](preview.svg)

## What it does

Adds a **Bookmarks** panel to the left sidebar: a compact bookmark strip on top and a large inline browser underneath. Clicking a bookmark opens the page inside DSH — no external browser, no iframe that sites refuse to render.

## Highlights

- **One guest, many sites.** A real Electron `<webview>` acquired from the desktop `dshDesktop.browser` bridge (the same mechanism as the built-in browser), so `X-Frame-Options` / CSP never get in the way.
- **Desktop or mobile per bookmark.** Each bookmark stores its own user agent; the toolbar chip flips it live and writes the choice back. Mobile bookmarks keep a small phone badge in the strip.
- **Survives panel switching.** The `<webview>` lives in a fixed layer under `body` whose box tracks the panel's placeholder, so leaving the panel only hides it. The guest is never destroyed: scroll position, form contents and playback stay put.
- **Minimize to the workbench.** The icon beside Settings collapses the panel into a bookmark card docked at the bottom of the left sidebar (the same footer area as the Command Code quota card). The same live page stays visible inside the card; clicking Bookmarks in the sidebar brings it back to the full panel.
- **Sidebar card + / -.** The "-" button at the card's top-right collapses it into a single full-width row with "Bookmarks" on the left and a "+" button on the far right; clicking "+" activates and expands the card again. When the sidebar is collapsed to the narrow rail, only the "+" icon is shown, and clicking it expands the sidebar and activates the card.
- **Resizable card.** Drag the right edge, bottom edge, or bottom-right corner to resize the card. The maximum width is the sidebar width, and the minimum is the "-" button size (24×24); at the minimum only the "-" button remains, and the drag handles can enlarge it again. The size is remembered.
- **Custom shortcuts.** The Shortcuts tab in Settings lets you record new bindings for zoom out, zoom in, reset and collapse. Defaults are `Ctrl + -`, `Ctrl + +`, `Ctrl + 0` and `Ctrl + Shift + B`. A binding needs at least one of `Ctrl`, `⌘` or `Alt` as its main modifier (`Ctrl` and `⌘` count as the same primary modifier), optionally with `Shift`; conflicts with another action are rejected with a message and keep the previous binding. Press `Esc` to cancel recording, use Restore defaults to bring back the defaults, and Apply and close to save the bindings locally. Tooltips on the toolbar and card buttons show the current shortcuts.
- **Where shortcuts apply.** They work in the full panel, in the expanded sidebar card and inside the embedded page. The collapse shortcut turns the full panel into a single sidebar row (or the "+" button in the narrow rail), or collapses an expanded card into that row; it never expands a collapsed card. Shortcuts only apply while the bookmark panel, expanded card or embedded page has focus, so they do not take over keys in other panels.
- **Usable right away.** Empty state accepts a URL, back/forward/reload are live, the address bar follows in-page navigation, and a small context menu inside the page covers back/forward/reload/copy/select all.
- **Pages stay untouched.** No console and no floating debug button is injected, so sites see a plain browser environment.
- **Theme-aware.** Every surface uses `--dsw-alias-*` tokens with fallbacks, so it follows light and dark palettes.

## Requirements

DSH desktop (Electron). The pure Web build has no guest bridge and shows an "inline browsing needs the desktop client" notice.

## Known limits

- While the panel is closed the page keeps running in the background (one renderer stays alive). A full window reload or restart still reopens the address from `sessionStorage`, and that page does load again.
- The injected context menu replaces the site's own right-click menu.
- Shortcuts only apply while the bookmark panel, expanded card or embedded page has focus.
