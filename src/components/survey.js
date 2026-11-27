// --------------------------------------------------
// survey
// --------------------------------------------------
// Benchmark teaser on the home page. Only the first question is shown; the
// progress bar and counter are hidden. Each option is a real link to the
// benchmark page with the answer in the URL (?investor=venture-capital),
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
// cloud behind the question panel (src/data/survey-dots.json: 783x403 frame,
// [x, y, r, opacity], from Figma Survey 11582:41041) into .survey_dots.
// --------------------------------------------------
import { loadJson } from '../utils/motion.js'
import '../styles/survey.css'

const slug = (s) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

const SVG_NS = 'http://www.w3.org/2000/svg'

async function drawDots(card) {
  let data
  try {
    data = await loadJson('survey-dots.json')
  } catch (error) {
    console.warn('[survey] dots failed to load', error)
    return
  }
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', 'survey_dots')
  svg.setAttribute('viewBox', `0 0 ${data.w} ${data.h}`)
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  svg.innerHTML = data.d
    .map(
      ([x, y, r, a]) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill-opacity="${a}"/>`
    )
    .join('')
  card.prepend(svg)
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
