# particle-field

`src/components/particle-field.js` + `src/styles/particle-field.css`. Data: `src/data/particles.json` (served from `dist/data/`).

Webflow: `data-component="particle-field"` on the fixed `.particle-field` host. Shapes are anchored with `data-particles-state="hero|flow|research|dust|team|arc|off"` (+ `data-dir="1|-1"` on flows).

## How it works

One fixed WebGL canvas (Three.js) behind the page, in two parts:

1. **Traveler** (every anchor up to and including the research graphics): ONE particle set that morphs between states as you scroll, with a spring and 22% holds (original behavior).
   - Hero: loop ring → world → africa → south america → europe.
   - Our mission: the particles spread while travelling.
   - Research: the same particles form the region graphic of the active tab and morph on tab change (`research:change`). After research they stay on the graphic and scroll away with it.
   - A river placed before research (older layout) is also part of the traveler.
2. **Layers** (every anchor after research: rivers, team): independent shapes anchored to their element. When the element is 15% inside the viewport, every particle fades in at its own random moment (`uReveal` 0 → 1 over ~1.4s, per-particle seed); it fades out the same way (~0.8s) once the element leaves. `dust`/`off` anchors are ignored here.
   - Team: the river bend is clipped in the fragment shader to the `.home-card` that contains the anchor (rounded rect via `uClip` + `uClipR`, CSS px), so it reads as `overflow: hidden`. The avatars (`.team_bubble`) float gently via `cards.css`.
   - There is no background dust layer: Figma only has particles in the hero, research graphic, rivers and the Team card.

## Motion (after Google Antigravity, 27 nov)

Both vertex shaders share one GLSL block (`COMMON`: helpers, `state()`, `idleMotion()`, `ring()`, `palette()`), so the traveler and the layers move the same way.

- **Idle**: curl noise at two scales + a low sine ripple (`P.wave` 1.2px) + a size twinkle from noise.
- **Color**: dots stay round (Figma) but each one takes a blue from a slow noise field across three Figma-derived blues (`P.colors`: light, mid, lavender), lighter than the old single `#7ea0f0` (Caro: the dark tone hurt the hero title).
- **Cursor gravity** (hero only, "Gravedad" in the hero lab, 27 nov): particles within ~`P.gravRadius` (200px, gaussian falloff) lean toward the cursor with a slight swirl, up to `P.gravAmp` (14px), the resting offset of the lab's spring. The pull point (`uGrav` = x, y, strength) trails the pointer (`P.gravFollow` 6/s) and fades in/out (`P.gravFade` 3/s); weight per state in `GRAVITY` (hero 1, everything else 0). Not with reduced motion or touch.
- **Cursor ripples** (picked by Pablo in the hero lab, 27 nov; replaced the cursor ring, which replaced the mouse repulsion): moving the pointer drops a ripple every `P.rippleStep` (110) px of travel, max 6 alive. Each is passed as `uRip[i]` = (x, y, age); its front travels outward at `P.rippleSpeed` (380 px/s) for `P.rippleLife` (1.8 s), and each particle it crosses swells outward once and eases back (`tau·e^(1-tau)`, peak `P.rippleRise` 0.24 s after the front; `P.rippleAmp` 10 px, decaying over `P.rippleRadius` 162 px): about 8 px next to the cursor, 3 px at 200 px. This reproduces the spring response of the hero lab playground (27 nov: the first port used a ringing sine with 14 px and read as exaggerated). Nothing happens with the pointer still or on touch. Weight per state in `RIPPLE`: research 1 (the hero uses gravity since 27 nov), dust 0.6, everything else 0, so rivers, Team and the arc have no cursor interaction (Pastel #17).
- **Rivers** (`flow`): particles stream along the Figma band while the band rolls like a travelling wave in the flow direction (`riverWave`: two sine harmonics on the centre line, width breathing). Lane speeds are close (0.8–1.2×), so the flow reads even.
- **Rush**: the first river after research runs on its own clock, `P.rush` (1.9×) faster with a gust every ~11s and more spread between lanes (`uRush`). Direction still comes from `data-dir` on the Flow Divider (Pastel #11/#12: that river should go right → left, `-1`; the next one left → right, `1`).
- **Team bend**: same wave idea on the arc (radius ripples along the bend).

## Other pages

- Research (`/research`): its own `.particle-field` host and an `arc` anchor (`.particle-anchor[data-particles-state="arc"]`, absolute at the top of `.page-wrapper`, 53.3rem tall). The arc is the Figma "Masked Hero asset" (secondary hero tier, still a placeholder per the designer): 1,875 dots from the Union vector, stored in `particles.json` → `arc` (`n`, `w` 991, `h` 853, `b`) in frame px. It is always a layer (never part of the traveler): right-aligned, scale `min(1.25, vw/1440)` (×1.6 on mobile), clipped to its 991×853 frame via `uClip`, fades in like the other layers and breathes gently (`MOT` 0.6). The union lost per-dot opacity, so opacity is derived from dot size. To swap the final asset: re-export the node as SVG and rebuild the `arc` entry (circle subpaths → x, y, r, op).

## Hero readability

`particle-field.css` adds a subtle white radial glow behind `.hero_content` (`::before`: white 78% → 50% at 45% → transparent, `inset: -12% -8% -4%`). Softened 27 nov (Pastel #6) so the shape behind the title still reads; it used to be solid white to 55%. `.hero_content` gets `position: relative` + `isolation: isolate` so the glow sits above the canvas and below the text. The hero secondary button needs no override: the Secondary variant is solid white by default and solid light blue on hover (Figma Button States 2), so particles never show through it.

Reduced motion: static shapes, no loop. No WebGL / software GPU: no canvas. DPR max 2, paused when the tab is hidden.

## Lifecycle

No hooks returned; listens to `resize`, `pointermove` (cursor ripples), `visibilitychange` and `research:change` itself.
