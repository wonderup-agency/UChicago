# benchmark

**File**: `src/components/benchmark.js` + `src/styles/benchmark.css` + `src/data/benchmark.json`
**Webflow attribute**: `data-component="benchmark"` on the root of the component "Section / Benchmark Quiz" (page `/benchmark`, Figma Benchmark 11481:24137)

## Behavior

- Five-step form: investor type, market focus, location, AUM (check size for angels), political and currency risk. Then the results replace the form inside the same card.
- Questions and options are rendered by the JS from `benchmark.json` into `[data-bench-panel]`: an `h2.h5` plus `.bench_options` (`role="radiogroup"`, `cc-grid` for location) with one `label.bench_option` per option holding a visually hidden native radio (`.bench_input`), title, note and the `.bench_radio` ring. The three static options in Webflow are only the Designer preview.
- Privacy-safe options (prototype `survey-scheme.js`): location and size options depend on type + focus (`branches["vc|em"]`, ...). A step left with one option is answered automatically and skipped (e.g. PE + Global skips location). Changing type or focus clears location and size.
- Sidebar: `[data-bench-step]` divs are upgraded to `<button>`. Current step: `is-current` + `aria-current="step"`. Completed steps: `is-done`, enabled, click goes back to that step. Step 4 label becomes "Check size" for angels. On mobile the list is hidden (Webflow) and `[data-bench-count]` shows "Step N of 5".
- Buttons: `[data-bench-next]` (Button, Wrapper Element "button", Arrow Right) is disabled until the step has an answer and reads "See results" on the last step; Enter on a selected radio also advances. `[data-bench-back]` (Button Secondary, Button Class "cc-round cc-back") is hidden on step 1; the arrow is flipped in CSS.
- Deep link: `?investor=vc|pe|angel` (key from `data-bench-key`, default `investor`; legacy slugs `venture-capital` / `private-equity-growth` also work) answers step 1 and opens step 2 without moving focus. Unknown values start at step 1.
- Results: `[data-bench-quiz]` gets `display: none`, `[data-bench-result]` gets `is-visible` (display flex, fade in). Fills title, summary (focus share, region share, peer group), size bars (AUM or check size, by focus), risk bars (by focus) and the investor profile (EM Angel, EM Navigator, DM Specialist, Global Generalist or Contrarian, same rules as the prototype). The visitor's row is `cc-you` (maroon) with "— you". Bars grow from 0 to the value (900ms), instant with reduced motion. Focus moves to the results title.
- Shares come from the prototype's `survey-stats.js` (aggregates of `survey_clean.dta`), grouped by market focus only, not by investor type.
- `button.cc-external` (used by "Participate via IFC" in Section / Go Deeper) rotates the arrow to point up-right (external link rule).
- **Resize / Breakpoint**: Not used

## Dependencies

`../utils/motion.js` (`loadJson`, `reducedMotion`).
