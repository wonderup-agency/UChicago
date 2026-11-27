# card-slider

**File**: `src/components/card-slider.js` + `src/styles/card-slider.css`
**Webflow attribute**: `data-component="card-slider"` on the home "Section / Country Reports" (Data spotlight)

## Webflow hooks

- `[data-slider-track]`: the scrolling row (`.reports_row`).
- `[data-slider-prev]` / `[data-slider-next]`: two `<button>`s with classes `button cc-secondary` inside `.reports_nav` in the section header, with `aria-label`. Left empty in Webflow: the JS injects the chevron SVG.

## Behavior

- **Init**: native horizontal scroll with snap and a hidden scrollbar (swipe and trackpad work). The chevrons scroll by one card + the row gap (smooth unless reduced motion). At either end the button gets `is-disabled` + `aria-disabled="true"` (styled by `buttons.css`). If nothing overflows, the section gets `is-static` and the chevrons hide.
- **Resize**: re-checks the ends.
- **Breakpoint**: Not used.

## Dependencies

`../utils/motion.js` (`reducedMotion`).
