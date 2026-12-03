# Conventions

## Language & Modules

- ES modules everywhere (`import`/`export`), never CommonJS (`require`/`module.exports`)
- `type: "module"` is set in package.json
- 2-space indentation
- Prettier defaults for all formatting (no config file, `.prettierignore` excludes `dist`, `**/*.md` and `prototype`)

## Naming

- **Files**: lowercase, hyphen-separated (`create-component.js`, `rollup.config.dev.js`)
- **Components**: named after their `data-component` attribute value (`calculator.js` → `data-component="calculator"`)
- **Nested components**: mirror directory path (`forms/contact.js` → `data-component="contact"`)
- **Pages**: named to match the Webflow page they target (`pricing.js`, `blog/post.js`)
- **Variables/functions**: camelCase
- **Constants**: camelCase (not UPPER_SNAKE — e.g., `flatItems`, not `FLAT_ITEMS`), except for module-level config-like objects which use UPPER_SNAKE (`MENU_SECTIONS`)

## Exports

- **Components**: default export a function that receives `elements` array
- **Page bundles**: no export required, they're standalone entry points
- **Utilities/config**: named exports preferred, destructure on import
- **Config object** (`src/config.js`): default export

## Component Pattern

Every component follows the same structure:

```js
export default function (elements) {
  // Init logic
  elements.forEach((el) => {
    /* ... */
  })

  // Optional lifecycle hooks
  return {
    resize() {},
    breakpoint(current, previous) {},
  }
}
```

- The function receives all matching DOM elements as an array
- Only runs if matching elements exist on the page (after DOMContentLoaded)
- Return lifecycle hooks only if needed — omit if not used
- `resize` is debounced (150ms) — fires once after the user stops resizing
- `breakpoint` fires only when crossing a Webflow breakpoint threshold. Values: `1920` (2XL), `1440` (XL), `1280` (Large), `992` (Desktop/base), `768` (Tablet), `480` (Mobile Landscape), `0` (Mobile Portrait). Receives the new and previous breakpoint values

## Component Registration

Components are registered in `src/components.js` as an array of `{ selector, importFn }` objects. The `create-component` script manages this automatically. Manual edits follow the same pattern (add `preload: ['file.json']` only to an above-the-fold component that needs a data file at once):

```js
{
  selector: "[data-component='name']",
  importFn: () => import('./components/name.js'),
}
```

## CSS

- Import CSS directly in JS files: `import './styles/component.css'`
- PostCSS handles nesting and autoprefixer (stage 2)
- All CSS extracts to a single `dist/styles.css`
- No CSS-in-JS, no CSS modules
- **Global styles** (site-wide, e.g. button hover states) live in `src/styles/` and are imported once from `global.js`. They only add behavior Webflow classes can't express (parent-hover, keyframes); the base look stays in Webflow classes/variables

## Buttons

- Use the Button component. Variants: Primary, Secondary, Primary Dark and Secondary Dark (the Dark ones go on maroon backgrounds). Size S = Button Class `cc-sm`, text link = `cc-link`, icon-only = `cc-round`.
- Disabled: set Attribute Name `aria-disabled`, value `true` (styled in `buttons.css`). Never style a disabled look by hand.

## Form controls

- Dropdowns: build a native `<select>` in Webflow (with a `<label>`) and enhance it with `enhanceSelect()` from `src/utils/dropdown.js`. Keep reading/writing the `<select>` value and listening to its `change` event; call `refresh()` after rewriting its options or `disabled`. Disabled `<option>`s render greyed out (`aria-disabled`) and are skipped by keyboard, hover and click.

## CMS dates

- Bind the date as text and add `data-date-format="month"` (or put the raw date in a `data-date` attribute); `formatDates()` from `src/utils/date.js` turns it into "Month YYYY".

## CMS detail popups

- Every CMS item that opens in a popup also has a real page: its CMS Template (`/people/<slug>`, `/research/<slug>`, `/news/<slug>`), built as the popup at full width with a close X that links to the listing. That page is what Google indexes and what shared links open.
- In the listing, the trigger is a real `<a href="/<base>/<slug>">`. The component opens the panel on click and syncs the URL and tab title with `detailRoute()` from `src/utils/route.js` (pushState on open, back closes). Never use a query param (`?person=`) as the item's URL; legacy params are only read to redirect to the path.
- SEO title of every template: `{Name} | Entrepreneurship Research Lab | Chicago Booth` (same as the title the popup sets).
- New listings use `detail-modal`: the popup fetches the item's template page and shows its `[data-detail-panel]`, so fields live only on the template (no hidden data blocks to keep in sync). People, Research and News still copy data blocks (older pattern; move them over when touched).
- Shared tidy rules for template content (`data-detail-cta`, `-optional`, `-list`, `-href`) live in `src/utils/detail.js` (`tidyDetail`); event-specific behavior (status, calendar, copy link) in `src/utils/event.js`.
- Anything that depends on today's date (upcoming vs past) is decided in JS, never with Collection List filters, so the page stays right without a republish.

## Error Handling

- Components wrap in try/catch — a failing component doesn't break others
- `global.js` loads with its own try/catch
- Use `console.log` for loading info, `console.warn` for non-critical issues, `console.error` for failures
- Production builds strip all `console.*` calls via Terser

## Scripts

- Node scripts live in `scripts/`
- Scripts use `picocolors` for terminal output coloring
- Scripts are Node-only, never bundled for the browser
