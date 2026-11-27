// --------------------------------------------------
// card-slider
// --------------------------------------------------
// Horizontal card row with prev / next chevrons (Figma Data spotlight,
// 11582:36782). The row scrolls natively (scroll-snap, swipe, trackpad);
// the chevrons scroll by one card and turn disabled at either end.
//
// Webflow hooks:
// - root [data-component="card-slider"] (the section)
// - [data-slider-track]: the scrolling row of cards
// - [data-slider-prev] / [data-slider-next]: <button>s; an empty one gets
//   the chevron icon injected
// --------------------------------------------------
import { reducedMotion } from '../utils/motion.js'
import '../styles/card-slider.css'

const chevron = (dir) =>
  `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="${
    dir === 'prev'
      ? 'M10 3.333L5.333 8L10 12.667'
      : 'M6 3.333L10.667 8L6 12.667'
  }" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`

export default function (elements) {
  elements.forEach((root) => {
    const track = root.querySelector('[data-slider-track]')
    const prev = root.querySelector('[data-slider-prev]')
    const next = root.querySelector('[data-slider-next]')
    if (!track || !prev || !next) return
    ;[
      [prev, 'prev', 'Previous'],
      [next, 'next', 'Next'],
    ].forEach(([btn, dir, label]) => {
      if (!btn.innerHTML.trim()) btn.innerHTML = chevron(dir)
      if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', label)
      if (btn.tagName === 'BUTTON') btn.type = 'button'
    })

    // One card + the row gap per click.
    const step = () => {
      const card = track.firstElementChild
      if (!card) return track.clientWidth
      const gap = parseFloat(window.getComputedStyle(track).columnGap) || 0
      return card.getBoundingClientRect().width + gap
    }
    const go = (dir) =>
      track.scrollBy({
        left: dir * step(),
        behavior: reducedMotion() ? 'auto' : 'smooth',
      })

    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2
      const atStart = track.scrollLeft <= 2
      const atEnd = track.scrollLeft >= max
      ;[
        [prev, atStart],
        [next, atEnd],
      ].forEach(([btn, off]) => {
        btn.classList.toggle('is-disabled', off)
        btn.setAttribute('aria-disabled', String(off))
      })
      // Nothing to scroll: hide the controls.
      root.classList.toggle('is-static', max <= 2)
    }

    prev.addEventListener('click', () => go(-1))
    next.addEventListener('click', () => go(1))
    track.addEventListener('scroll', update, { passive: true })
    update()
  })

  return {
    resize() {
      elements.forEach((root) =>
        root
          .querySelector('[data-slider-track]')
          ?.dispatchEvent(new window.Event('scroll'))
      )
    },
  }
}
