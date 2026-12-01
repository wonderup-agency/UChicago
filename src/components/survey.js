// --------------------------------------------------
// survey
// --------------------------------------------------
// Benchmark teaser on the home page. Only the first question is shown; the
// progress bar and counter are hidden. Each option is a real link to the
// benchmark page with the answer in the URL (?investor=vc, from data-value),
// where the rest of the questions live. Clicking marks the option active
// before the page changes.
//
// Webflow hooks:
// - root [data-component="survey"], optional data-survey-url (default
//   "/benchmark") and data-survey-key (param name, default "investor")
// - .survey_step (the first non-"done" step is used)
// - .survey_options .button (optional data-value; else the label is slugged)
// - [data-survey-bar] / [data-survey-count]: hidden here
// On the wide home card (.home-card.cc-survey) it also draws the Figma dot
// cloud behind the question panel (src/data/survey-dots.json: 783x402 frame,
// [x, y, r, opacity], from Figma Survey 11582:41041) on a canvas
// (.survey_dots). The dots drift and twinkle like the site particles (a slow
// wave along the cloud + per-dot sway), only while the card is on screen;
// static with reduced motion.
// --------------------------------------------------
import { loadJson, reducedMotion } from '../utils/motion.js'
import '../styles/survey.css'

const slug = (s) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

// Motion, in Figma frame px: a wave travels along the cloud (like the
// rivers) plus a small per-dot sway; sizes twinkle a little.
const DOT_MOTION = { wave: 5, sway: 1.6, speed: 0.7, twinkle: 0.18 }

async function drawDots(card) {
  let data
  try {
    data = await loadJson('survey-dots.json')
  } catch (error) {
    console.warn('[survey] dots failed to load', error)
    return
  }
  const canvas = document.createElement('canvas')
  canvas.className = 'survey_dots'
  canvas.setAttribute('aria-hidden', 'true')
  card.prepend(canvas)
  const ctx = canvas.getContext('2d')
  const color =
    window
      .getComputedStyle(canvas)
      .getPropertyValue('--_color---map--particle')
      .trim() || '#7ea0f0'
  // Stable per-dot phase from its position (no random flicker on reload).
  const dots = data.d.map(([x, y, r, a]) => ({
    x,
    y,
    r,
    a,
    p: ((x * 12.9898 + y * 78.233) % 6.283) + 6.283,
  }))

  let scale = 1
  const size = () => {
    const w = canvas.clientWidth
    if (!w) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    scale = w / data.w
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(data.h * scale * dpr)
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)
  }

  const M = DOT_MOTION
  const draw = (t) => {
    ctx.clearRect(0, 0, data.w, data.h)
    ctx.fillStyle = color
    for (const d of dots) {
      const k = t * M.speed
      const x = d.x + Math.sin(k * 0.8 + d.p) * M.sway
      const y =
        d.y +
        Math.sin(d.x * 0.012 - k) * M.wave +
        Math.cos(k * 0.9 + d.p) * M.sway
      const r = d.r * (1 + Math.sin(k * 1.3 + d.p * 2) * M.twinkle)
      ctx.globalAlpha = d.a
      ctx.beginPath()
      ctx.arc(x, y, Math.max(r, 0.3), 0, 6.2832)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  size()
  window.addEventListener('resize', () => {
    size()
    draw(time)
  })
  let time = 0
  draw(time)
  if (reducedMotion()) return

  let raf = 0
  let last = 0
  const loop = (now) => {
    time += Math.min(0.05, (now - last) / 1000)
    last = now
    draw(time)
    raf = window.requestAnimationFrame(loop)
  }
  new window.IntersectionObserver(([entry]) => {
    window.cancelAnimationFrame(raf)
    if (entry.isIntersecting) {
      last = window.performance.now()
      raf = window.requestAnimationFrame(loop)
    }
  }).observe(card)
}

export default function (elements) {
  elements.forEach((root) => {
    if (root.matches('.home-card.cc-survey')) drawDots(root)

    const steps = [...root.querySelectorAll('.survey_step')]
    const first = steps.find((s) => s.dataset.surveyStep !== 'done')
    if (!first) return

    // One question only: show the first step, hide the rest and the progress.
    steps.forEach((s) => s.classList.toggle('cc-active', s === first))
    const bar = root.querySelector('[data-survey-bar]')
    // The bar usually sits in a track: hide the track, never the root or a step.
    if (bar) {
      const track = bar.parentElement
      // In Webflow the bar sits straight in .survey next to the steps, so a
      // parent that holds any step is not a track.
      const safe =
        track &&
        track !== root &&
        !track.matches('.survey_step') &&
        !track.querySelector('.survey_step')
      // Inline display: a Webflow display class would override [hidden].
      ;(safe ? track : bar).style.display = 'none'
    }
    const count = root.querySelector('[data-survey-count]')
    if (count) count.style.display = 'none'

    const base = root.dataset.surveyUrl || '/benchmark'
    const key = root.dataset.surveyKey || 'investor'
    const options = [...first.querySelectorAll('.survey_options .button')]

    options.forEach((opt) => {
      const label = (opt.querySelector('.btn-text') || opt).textContent || ''
      const value = opt.dataset.value || slug(label)
      const url = new window.URL(base, window.location.origin)
      if (value) url.searchParams.set(key, value)
      const link = opt.matches('a') ? opt : opt.querySelector('a')
      if (link) {
        link.href = url.pathname + url.search
        link.removeAttribute('target')
      }
      opt.removeAttribute('role')
      opt.removeAttribute('aria-pressed')
      opt.addEventListener('click', () =>
        options.forEach((o) => o.classList.toggle('cc-active', o === opt))
      )
    })
  })
}
