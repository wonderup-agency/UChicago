# detail-modal

**File**: `src/components/detail-modal.js` (styles: `people-profile.css` shell, `project-profile.css`, `detail-page.css`)
**Webflow attribute**: `data-component="detail-modal"` + `data-base="/events"` on the `.person-modal` dialog of `/events`

## Purpose

Generic popup for a CMS listing whose items have a full Template page. It fetches `/<base>/<slug>` (same origin, cached per URL) and shows that page's `[data-detail-panel]` inside the popup, so every field lives only on the template: the template is what Google indexes, what refresh and shared links open, and what the popup shows. People, Research and News still use their own data-block components; new listings should use this one.

## Webflow Setup

- Dialog: `.person-modal[data-component="detail-modal"][data-base][role=dialog][aria-modal=true][aria-hidden=true]` > overlay `[data-profile-close]` + `.person-modal_inner` > rail (X `[data-profile-close]`, next `[data-profile-next]`, prev `[data-profile-prev]`) + empty `.person-modal_panel[data-profile-panel][tabindex=-1]`.
- Openers: a link in each Collection item with `data-detail-open` and `data-detail-href` bound to the Slug. The list wrapper carries `data-detail-base` (must match the dialog's `data-base`).
- The Template page's panel needs `data-detail-panel`; its `data-*` attributes are copied onto the popup panel (events read their dates from there).

## Behavior

- **Init**: moves the dialog to `<body>`, gives every opener its real href and `aria-haspopup`, prefetches on hover/focus. A click (not modified) opens the popup and pushState()s `/<base>/<slug>` (`detailRoute`); a click anywhere on the item (card or row, not its own links) opens it too.
- Open: shows the shell at once with the panel dimmed (`is-loading`, `aria-busy`), swaps in the fetched panel, turns its H1 into an H2 (`aria-labelledby`), runs `tidyDetail()` and `wireEvent()` (copy link uses the real URL), sets the tab title. If the fetch fails it navigates to the page.
- Prev/next walk the visible openers in page order (items event-list hid are skipped). Esc / overlay / X close; back closes; focus is trapped and returns to the trigger.
- **Resize / Breakpoint**: Not used

## JS-only classes (add to Prevent delete in Webflow)

`is-open`, `is-visible`, `is-loading`, `cc-detail-modal`, `is-profile-open` (on `<html>`).

## Dependencies

`../utils/motion.js` (`reducedMotion`), `../utils/route.js` (`detailRoute`), `../utils/detail.js` (`tidyDetail`, `detailHref`), `../utils/event.js` (`wireEvent`).

## DOM Expectations

Elements matching `[data-component='detail-modal']`.
