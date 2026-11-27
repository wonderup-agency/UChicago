# ecosystem-map

`src/components/ecosystem-map.js` + `src/styles/ecosystem-map.css`. Data: `src/data/ecosystem-map.json` (served from `dist/data/`).

Webflow: `data-component="ecosystem-map"` on the map card (`.map_card`) of the Digital Maps section. The metric toggle (`.map_bar`) sits bottom-left inside the card, uppercase (Figma). Hooks: `[data-map-canvas]` (SVG target), `[data-map-metric]` (metric A / B toggle), `[data-map-tip]` (tooltip).

## How it works

- Draws the map from the Figma map component (Location=Homepage, 11582:89635), not a projection: `ecosystem-map.json` holds the Figma land shape (`land`, one path, fill `Map/Land`), the highlighted countries (`tracked`, `Secondary/Light Blue`), the Grids/Globe lines (`grid`) and each city's position, all in card units 1360×834 (the SVG viewBox; `.map_canvas` keeps that aspect). Beacons: tier by rank in the current metric (top 4 r14 Beacon Dark, next 3 r12 Regular, next 3 r10 Light, rest r8 Lighter) with a 2px white ring, like the Figma data dots; sizes follow the data, not Figma's illustrative ones. Labels IBM Plex Sans 14px (`Fonts/Secondary Font`), maroon on hover; the tooltip puts the city name on its own line. To change a city position or the land, re-export the Figma node and rebuild the JSON (keys `land`, `tracked`, `grid`, `cities[{n,x,y,a,b}]`).
- Metric toggle swaps the scored metric (A: Ecosystem Vitality Index, B: Startup Activity) and animates marker size and color.
- Tooltip on hover/focus shows city, metric and value; each marker also carries an `aria-label` with the value.
- Mobile (`max-width: 767px`): zoomed regions (Americas, Europe & Africa, Asia, World) instead of the full map.

## Labels

Figma (Feedback 3): only the city name is drawn next to each marker. `LABEL_SIDE` picks the side per city (a/b/l/r) so names never collide; `placeLabel` puts the name where the value used to sit. The value element (`.map_city-value`) still exists but is hidden in CSS; values live in the tooltip and `aria-label`.

Reduced motion: no marker transitions.
