# detail-page

**File**: `src/components/detail-page.js` + `src/styles/detail-page.css`
**Webflow attribute**: `data-component="detail-page"` on `article.profile-page` of the People Template (`/people/<slug>`) and the Projects Template (`/research/<slug>`)

## Purpose

The full-page version of a CMS popup. Each item that opens in a popup on its listing (People, Research) also has a real page, built as the popup at full width with a close X that links back to the listing. No JSON-LD for now (removed 3 dic, Pablo). Webflow renders every field server-side, so this page is what Google indexes and what refreshed or shared URLs open (see "CMS detail popups" in `CONVENTIONS.md`). The component only tidies what bindings can't.

## Webflow Setup

- `article.profile-page[data-component="detail-page"]` inside the page's `.container`: `.person-modal_rail.cc-page` (sticky, on the left like the popup) holding a real link `a.person-modal_btn[href="/people"]` (close X, `aria-label`) + `.person-modal_panel.cc-page` (the popup panel, width auto, no inner scroll). On mobile the rail sits above the panel (`column`).
- The name is the page's H1 (in the popup it is an H2).
- Link buttons: Button component, Attribute Name `data-detail-cta`, Link bound to the CMS URL field. A second Button with Attribute Value `fallback` is shown only when no other CTA in the same row is (Research: CTA link first, External link as fallback, both labelled by CTA label). A row left with no visible buttons is hidden.
- Optional text: `data-detail-optional` (value `parent` hides the parent block instead, e.g. the Milestones rich text hides the whole Milestones section).
- Avatars: Collection List with `data-detail-avatars` (source Team, limit 3, Image bound to Photo, empty alt) → 36px overlapping bubbles, like the popup (CSS also used by the News Template).
- Byline: `.news-article_byline` > `span.news-article_by` "By" + Collection List (`.news-article_authors` / `.news-article_author`), same as News.
- Names: Collection List with `data-detail-names` renders "A, B and C" inline (Research team after "By"). With `data-detail-list` too, the team row and the divider before it hide when there is no team.
- Related items: Collection List (source = multi-reference of the current item) with `data-detail-list` and `data-detail-base="/research"` on the list wrapper; its Read more Button has Attribute Name `data-detail-href` and Attribute Value bound to the related item's Slug.

## Behavior

- **Init**: formats `[data-date-format="month"]`; hides `[data-detail-cta]` buttons with an empty label or URL (external URLs open in a new tab); hides empty `[data-detail-optional]`; hides an empty `[data-detail-list]`'s parent block and the `*_divider` right before it; sets `[data-detail-href]` links to `<base>/<slug>`.
- **Resize**: Not used
- **Breakpoint**: Not used

## Dependencies

`../utils/date.js` (`formatDates`), `../styles/project-profile.css` (milestones timeline on `.project-panel_timeline`).

## DOM Expectations

Elements matching `[data-component='detail-page']`.
