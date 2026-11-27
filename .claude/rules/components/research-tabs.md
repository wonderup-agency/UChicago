# research-tabs

**File**: `src/components/research-tabs.js` + `src/styles/research-tabs.css`
**Webflow attribute**: `data-component="research-tabs"` on the Research section (home)

## Behavior

- Tabs swap the visible pane (`.cc-active`), count the stats up and dispatch `research:change` ({ index }) so particle-field morphs the region graphic.
- Click to change (not hover). Autoplay every 6s on desktop: the progress line under the active tab is a CSS animation (`research-progress`) and its `animationend` advances the tab.
- Pauses: keyboard focus (`:focus-visible` only), offscreen, hidden tab. No hover pause (designer feedback: it looked broken). A mouse click focuses the tab but does not pause, so the countdown restarts on the clicked tab and autoplay continues.
- Below 768px: accordion (pane moved under its tab, one open at a time, tap the open one to close).
- **Resize / Breakpoint**: matchMedia listener switches tabs ↔ accordion.

## JS-only classes

`is-accordion`, `is-autoplay`, `is-paused`

## Tab arrow

Figma: only the active tab shows the →. `research-tabs.css` hides `.research_tab-icon` on inactive tabs (fades to 50% on hover as a hint).
