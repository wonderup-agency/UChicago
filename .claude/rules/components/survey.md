# survey

**File**: `src/components/survey.js` + `src/styles/survey.css`
**Webflow attribute**: `data-component="survey"` on the benchmark teaser (home, Data-Driven Products)

## Behavior

- Only the first question is shown (25 nov feedback): the first non-`done` `.survey_step` gets `cc-active`, the other steps stay hidden, and the progress (`[data-survey-bar]` track, `[data-survey-count]`) is hidden with inline `display: none`.
- Each option (`.survey_options .button`) becomes a real link to the benchmark page with the answer in the URL: `<data-survey-url or /benchmark>?<data-survey-key or investor>=<data-value or slugged label>` (e.g. `/benchmark?investor=venture-capital`). The href is set on the Button's `.u-link-cover`. Click marks the option `cc-active` before the page changes.
- `/benchmark` is a placeholder until the benchmark page exists (Caro sends the approved design).
- **Resize / Breakpoint**: Not used

## Dependencies

None (CSS only: `survey.css`).
