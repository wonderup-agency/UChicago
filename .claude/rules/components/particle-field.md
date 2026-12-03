# particle-field

`src/components/particle-field.js` + `src/styles/particle-field.css`. Data: `src/data/particles.json` (served from `dist/data/`).

Webflow: `data-component="particle-field"` on the fixed `.particle-field` host. Shapes are anchored with `data-particles-state="hero|flow|research|dust|team|arc|off"` (+ `data-dir="1|-1"` on flows, `data-shape` on `arc` anchors).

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
- **Cursor wake** (hero only, 27 nov, "like a hand through water"; replaced the cursor gravity): the pointer path drops a point every `P.wakeStep` (30) px, at most one per `P.wakeGap` (0.07 s), `WAKE_N` (24) alive, each passed as `uWake[i]` = (x, y, age, strength) + `uWakeV[i]` (stroke direction). Around each point the particles are carried along the stroke (gaussian of `P.wakeRadius` 85 px, `P.wakeDrag` 5.5 px per point, peaking `P.wakeRise` 0.26 s later and settling), and a short damped train of ring waves (`P.wakeAmp` 4.2 px, `P.wakeLen` 115 px apart, `P.wakeSpeed` 165 px/s, fading with distance over `P.wakeFall` 300 px) spreads from it and dies over `P.wakeLife` (2.4 s). Summed along the path: about 10 px on the stroke, 4-5 px in the waves 120 px away, calm again ~2.5 s after the hand stops. Strength follows pointer speed (0.35 to 1 at 700 px/s), so slow strokes make small waves. Weight per state in `WAKE` (hero 1, everything else 0). Not with reduced motion or touch.
- **Cursor ripples** (picked by Pablo in the hero lab, 27 nov; replaced the cursor ring, which replaced the mouse repulsion): moving the pointer drops a ripple every `P.rippleStep` (110) px of travel, max 6 alive. Each is passed as `uRip[i]` = (x, y, age); its front travels outward at `P.rippleSpeed` (380 px/s) for `P.rippleLife` (1.8 s), and each particle it crosses swells outward once and eases back (`tau·e^(1-tau)`, peak `P.rippleRise` 0.24 s after the front; `P.rippleAmp` 10 px, decaying over `P.rippleRadius` 162 px): about 8 px next to the cursor, 3 px at 200 px. This reproduces the spring response of the hero lab playground (27 nov: the first port used a ringing sine with 14 px and read as exaggerated). Nothing happens with the pointer still or on touch. Weight per state in `RIPPLE`: research 1 (the hero uses the wake since 27 nov), dust 0.6, everything else 0, so rivers, Team and the arc have no cursor interaction (Pastel #17).
- **Rivers** (`flow`): particles stream along the Figma band while the band rolls like a travelling wave in the flow direction (`riverWave`: two sine harmonics on the centre line, width breathing). Lane speeds are close (0.8–1.2×), so the flow reads even.
- **Rush**: the first river after research runs on its own clock, `P.rush` (1.9×) faster with a gust every ~11s and more spread between lanes (`uRush`). Direction still comes from `data-dir` on the Flow Divider (Pastel #11/#12: that river should go right → left, `-1`; the next one left → right, `1`).
- **Team bend**: same wave idea on the arc (radius ripples along the bend).

## Other pages

- Header illustrations (`arc` anchors, always layers, never part of the traveler). The shape comes from `data-shape` on the anchor; without it the anchor draws the old Union arc (`particles.json` → `arc`). Shapes live in `particles.json` → `illus.<name>` (`n`, `w`, `h`, `fit`, `b`), already placed in their Figma frame px. They come from the Figma component "hero Illustration" (11619:15298), read from the vector subpaths (one circle per subpath: center, radius, fill opacity) and sampled to ~1,700 dots:
  - `galaxy` (variant Default) → Events (`/events`), `globe` (Variant3) → Research (`/research`). `fit: hero`: frame 991×853 ("Masked Hero asset" at x 608 of the 1440 page), anchor `.particle-anchor[data-particles-state="arc"]` absolute at the top of `.page-wrapper` (53.3rem tall), right-aligned, scale `min(1.25, vw/1440)` (×1.6 on mobile), clipped to the frame via `uClip`.
  - `terrain` (Variant2) → News featured card. `fit: card`: frame 750×572 (Figma "Frame 1"), anchor = `.news-featured_media` itself; the frame covers the element (object-fit: cover, centered) and is clipped to it with the card's corner radius. The media and the card are transparent in Webflow so the canvas shows through; the light glow stays at 55%.
  - All fade in like the other layers and breathe gently (`MOT` 0.6), no cursor interaction. To swap a shape: re-run the extraction on the Figma variant (frame offset + scale of the instance) and replace `illus.<name>`.

## Hero readability

Hero glow (Figma 11582:36690, back on 27 nov after being removed by mistake): `.hero_content::before` is a white pill blurred 50px at 80% opacity behind the title and subtitle, 933 × 272 in the 1440 frame. It is sized from the content box (`inset: -5.25rem -2.05% 6.75rem`) so it follows the copy when it wraps, and sits above the canvas and below the text (`isolation: isolate`). The canvas fades in over 400ms once it renders. The hero secondary button needs no override: the Secondary variant is solid white by default and solid light blue on hover (Figma Button States 2), so particles never show through it.

Reduced motion: static shapes, no loop. No WebGL / software GPU: no canvas. DPR max 2, paused when the tab is hidden.

## Lifecycle

No hooks returned; listens to `resize`, `pointermove` (cursor ripples), `visibilitychange` and `research:change` itself.
