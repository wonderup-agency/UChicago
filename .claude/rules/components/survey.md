# survey

**File**: `src/components/survey.js` + `src/styles/survey.css`
**Webflow attribute**: `data-component="survey"` on the Benchmark card (`.home-card.cc-survey`) of the home component "Section / Benchmark" (formerly Products), right under the Digital Maps map (Figma Digital products, Survey 11582:41039)

## Behavior

- Only the first question is shown (25 nov feedback): the first non-`done` `.survey_step` gets `cc-active`, the other steps stay hidden, and the progress (`[data-survey-bar]` track, `[data-survey-count]`) is hidden with inline `display: none`. The bar's parent is only hidden when it holds no step: in Webflow the bar sits straight in `.survey` next to the steps (27 nov bug: the whole question block was hidden).
- Each option (`.survey_options .button`) becomes a real link to the benchmark page with the answer in the URL: `<data-survey-url or /benchmark>?<data-survey-key or investor>=<data-value or slugged label>` (the three Webflow options carry `data-value` `vc` / `pe` / `angel`, so it is `/benchmark?investor=vc`; the Webflow link already points there as a no-JS fallback). The href is set on the Button's `.u-link-cover`. Click marks the option `cc-active` before the page changes.
- Layout (Webflow): wide card, text left (`products_card-body`, max 32rem), white panel `.survey` absolute on the right (37.125rem, 4px Neutral/Border top/sides, top radius 24px) bleeding to the card bottom; static below the text on tablet.
- Options look like radio rows (`survey.css`, scoped to `.home-card.cc-survey` so it beats the Button variant styles): 370px, 12px radius, Inter 16px label, 18px radio on the right; hover / focus / `cc-active` = maroon border + filled dot.
- Dot cloud (Figma, behind the panel): `survey.js` loads `src/data/survey-dots.json` (`{w: 783, h: 402, d: [[x, y, r, opacity], ...]}`, 1,574 dots read from the Figma render of node 11582:41041, since the SVG export of that group is laid out differently) and prepends a canvas `.survey_dots` to the card: left 42.43% / top 3px / width 57.57%, color `Map/Particle`, under the panel. The dots move like the site particles (`DOT_MOTION`: a wave of 5px travelling along the cloud, 1.6px per-dot sway, ±18% size twinkle), animated only while the card is on screen (IntersectionObserver), DPR max 2, static with reduced motion. Hidden below 992px (the card stacks).
- `/benchmark` exists since 1 dic: the `benchmark` component reads `?investor=` and opens the step form at step 2 (see `benchmark.md`).
- **Resize / Breakpoint**: Not used

## Dependencies

`../utils/motion.js` (`loadJson`).
