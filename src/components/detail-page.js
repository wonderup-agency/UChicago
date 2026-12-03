// --------------------------------------------------
// detail-page
// --------------------------------------------------
// CMS Template pages that mirror a popup at full width (People Template
// /people/<slug>, Projects Template /research/<slug>). Webflow renders all
// the content server-side (that is what Google indexes); this only tidies
// what bindings can't:
//   [data-date-format="month"]  date → "Month YYYY"
//   [data-detail-cta]           link buttons; hidden when label or URL is
//                               empty, external URLs open in a new tab.
//                               ="fallback": shown only when no other CTA
//                               in the same parent is shown
//   [data-detail-optional]      hidden when its text is empty
//                               (="parent": hides its parent block instead)
//   [data-detail-list]          Collection List; when it has no items its
//                               parent block (and the divider right before
//                               that block) is hidden
//   [data-detail-href]          link whose href is <data-detail-base>/<value>
//                               (closest [data-detail-base]), for links to
//                               another collection's item page
//   [data-detail-names]         Collection List of names: "A, B and C" (CSS)
// --------------------------------------------------
import { formatDates } from '../utils/date.js'
import '../styles/project-profile.css'
import '../styles/detail-page.css'

const text = (el) => (el ? el.textContent.trim() : '')
// The Webflow Button component puts custom attributes on its root <div>;
// the real <a> is the .u-link-cover inside it.
const linkIn = (el) => (el.matches('a') ? el : el.querySelector('a'))
const isEmpty = (el) => !text(el) || el.classList.contains('w-dyn-bind-empty')

/**
 * @param {HTMLElement[]} elements - All elements matching [data-component='detail-page']
 */
export default function (elements) {
  elements.forEach((root) => {
    formatDates(root)

    const hide = (el) => {
      el.hidden = true
      el.style.display = 'none'
    }
    const ctas = [...root.querySelectorAll('[data-detail-cta]')]
    const shown = new Set()
    ctas.forEach((host) => {
      const link = linkIn(host)
      const href = link ? link.getAttribute('href') || '' : ''
      const label = text(host.querySelector('.btn-text') || host)
      if (!link || !label || !href || href === '#') return hide(host)
      shown.add(host)
      if (/^https?:\/\//.test(href) && !href.includes(window.location.host)) {
        link.target = '_blank'
        link.rel = 'noopener'
      }
    })
    ctas
      .filter((host) => host.getAttribute('data-detail-cta') === 'fallback')
      .forEach((host) => {
        const other = ctas.some(
          (c) =>
            c !== host &&
            c.parentElement === host.parentElement &&
            c.getAttribute('data-detail-cta') !== 'fallback' &&
            shown.has(c)
        )
        if (other) hide(host)
      })
    // Hide a CTA row left with no buttons.
    ctas.forEach((host) => {
      const row = host.parentElement
      if (row && ![...row.children].some((c) => !c.hidden)) row.hidden = true
    })

    root.querySelectorAll('[data-detail-optional]').forEach((el) => {
      if (!isEmpty(el)) return
      const target =
        el.getAttribute('data-detail-optional') === 'parent'
          ? el.parentElement
          : el
      target.hidden = true
    })

    root.querySelectorAll('[data-detail-list]').forEach((list) => {
      if (list.querySelector('.w-dyn-item')) return
      const block = list.parentElement
      if (!block || block === root) {
        list.hidden = true
        return
      }
      block.hidden = true
      const prev = block.previousElementSibling
      if (prev && /_divider\b/.test(prev.className)) prev.hidden = true
    })

    root.querySelectorAll('[data-detail-href]').forEach((host) => {
      const link = linkIn(host)
      const value = host.getAttribute('data-detail-href')
      if (!link || !value) return
      const baseEl = host.closest('[data-detail-base]')
      const base = baseEl ? baseEl.getAttribute('data-detail-base') : ''
      link.href = value.startsWith('/') ? value : `${base}/${value}`
      link.removeAttribute('target')
    })
  })
}
