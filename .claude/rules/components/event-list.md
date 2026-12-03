# event-list

**File**: `src/components/event-list.js` + `src/styles/event-list.css` (also imports `list-row.css`)
**Webflow attribute**: `data-component="event-list"` on `main.page-main` of `/events`

## Purpose

Splits the Events collection into the page's three lists by today's date, so nothing needs a republish when an event ends (Collection List date filters can't do "ended" vs "not ended" reliably through the MCP, and they freeze at publish time).

## Webflow Setup

- Three Collection Lists of Events, each with `data-events-list` and `data-detail-base="/events"` on the wrapper: `conferences` (`.events_grid`, cards `article.home-card.cc-event`), `other` and `past` (`article.list-row` rows, numbered by `list-row.css`).
- Each item root `[data-event-item]` with `data-type` bound to Type and `data-end` bound to End date (optional `data-start`).
- Openers: `[data-detail-open]` link with `data-detail-href` = Slug (title link on cards, round button on rows). Card Register buttons are `data-detail-cta` links to the register URL.
- Empty states: `[data-events-empty="conferences|other|past"]` paragraphs.
- Layout per Figma 11588:12602 lives in Webflow combos: hero `section-head_title.cc-narrow` (27.5rem) + `paragraph-lg u-text-muted`, a galaxy particle anchor (`.particle-anchor[data-particles-state="arc"][data-shape="galaxy"]`, see particle-field), `news-recent.cc-xl` (7.5rem between lists), Past `section.cc-light-blue.cc-compact` (5rem). Rows use `cc-event` on `list-row`, `list-row_content.cc-tight` (fixed 41.25rem title column, fluid from tablet down) and `list-row_meta` (fills the rest, Mid Gray 2), text `list-row_text.cc-sm` (14px). Past rows have no "+": the opener is `list-row_btn.cc-cover`, stretched over the row (event-list.css keeps it from taking the row nudge). Card Register is `cc-link cc-external` (↗).

## Behavior

- **Init**: per list keeps only the items that belong (`conferences`: Conference not ended; `other`: other types not ended; `past`: ended, sorted most recent first), hides the rest (`hidden` + `display: none`, so the row counter skips them), shows the list's empty state when nothing is left, hides Webflow's "No items found", and sets real hrefs `/events/<slug>` on the openers. An event counts as ended after the end of its end day (or start day when there is no end).
- **Resize / Breakpoint**: Not used

## Dependencies

`../utils/event.js` (`isUpcoming`, `parseDate`), `../utils/detail.js` (`detailHref`).

## DOM Expectations

Elements matching `[data-component='event-list']`.
