# people-profile

**File**: `src/components/people-profile.js` + `src/styles/people-profile.css`
**Webflow attribute**: `data-component="people-profile"` on the `.person-modal` dialog of the People page (`/people`)

## Purpose

One profile panel for every person on the People page, filled from the CMS cards. The same profile also exists as a full page: the People Template (`/people/<slug>`), the popup laid out full width with a close X that links back to `/people`.

## Webflow setup

- Panel root: `.person-modal[data-component="people-profile"][role=dialog]`, optional `data-base` (default: the listing path `/people`).
- Shell hooks: `[data-profile-close]`, `[data-profile-next]`, `[data-profile-prev]`, `[data-profile-panel]`, `[data-profile-share]`.
- Content hooks: `[data-profile-name]`, `[data-profile-role]`, `[data-profile-img]`, `[data-profile-lead]`, `[data-profile-bio]`, `[data-profile-link]` (`booth` | `website` | `linkedin`, three Button instances), `[data-profile-projects]` + `[data-profile-projects-divider]`, slider `[data-profile-track]` with `[data-profile-track-prev/next]` and one `[data-profile-project-template]` card (`[data-project-tag]`, `[data-project-title]`, `[data-project-summary]`, `[data-project-link]`).
- Each Collection item: the card link `[data-person-card]` (h3 name, `.eyebrow` role, img) + hidden sibling `.people_data[data-person-data]` with `data-slug`, `data-lead`, `data-booth`, `data-website`, `data-linkedin`, rich text `[data-person-bio]` and a nested Projects list (`[data-project]` with `data-name`, `data-slug`, `data-tag`, `data-summary`, `data-order`). Nested list source = the person's Projects (set by hand in the Designer).

## Behavior

- **Init**: reads the cards, moves the dialog to `<body>`, sets each card `href` to `/people/<slug>` (real, crawlable link) and opens the panel on click (Cmd/Ctrl/Shift/middle click keep the normal link).
- URL via `utils/route.js`: pushState to `/people/<slug>` on open, replaceState on prev/next, back closes, closing returns to `/people`. Tab title `{Name} | Entrepreneurship Research Lab | Chicago Booth`, restored on close. Refresh or a pasted URL loads the People Template page. Legacy `?person=<slug>` opens the panel and is rewritten to the path.
- Prev/next walk every person in page order. Esc / overlay / close button close; focus is trapped and returns to the trigger.
- Projects slider: one card per project (sorted by Order), "Read more" → `/research/<slug>`; arrows scroll one card and disable at the ends.
- Share: native share sheet or copies `https://<host>/people/<slug>` (`is-copied` for 1.8s).
- **Resize**: refreshes the slider arrows while open.
- **Breakpoint**: Not used

## JS-only classes (add to Prevent delete in Webflow)

`is-open`, `is-visible`, `is-profile-open`, `is-copied`

## Dependencies

`../utils/motion.js` (`reducedMotion`), `../utils/route.js` (`detailRoute`).
