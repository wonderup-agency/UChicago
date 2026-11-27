# news-reveal

**File**: `src/components/news-reveal.js` + `src/styles/news-reveal.css`
**Webflow attribute**: `data-component="news-reveal"` on the home News section (`section.cc-news`)

## Webflow hooks

- `[data-news-title]`: the h2, lit word by word on scroll.
- `[data-news-row]`: each `.news_row` (index, title, date, Button `cc-round` + Arrow Right).
- `.news_thumb` (optional): Image inside the row, hidden in CSS, bound to the row's thumbnail (Section / News props "Article N Image"; CMS field Thumbnail when News moves to the CMS).

## Behavior

- **Init**: rows slide in when 30% visible (90ms stagger); the title words go from 22% to full opacity as it scrolls up.
- **Hover** (Figma "blog article row" 11582:90591): the whole row is the link (the button is `position: static`, so its `u-link-cover` stretches over the row). The 36px circle fills maroon with a white arrow; the arrow itself does not move (the global nudge from `buttons.css` is overridden). If the row has a real `.news_thumb` image (not Webflow's placeholder), a 300×200 copy (`.news_float`, fixed, radius 8px) follows the cursor with a short lerp. Not on touch screens or with reduced motion.
- **Reduced motion**: no reveal and no floating image; the hover fill stays.
- **Resize / Breakpoint**: Not used.

## Dependencies

`../utils/motion.js` (`reducedMotion`).
