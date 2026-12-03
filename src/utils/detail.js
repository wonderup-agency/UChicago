// --------------------------------------------------
// detail helpers
// --------------------------------------------------
// Shared by the CMS Template pages (detail-page) and the popups that load
// those pages (detail-modal). Webflow renders every field server-side; this
// tidies what bindings can't:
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
// --------------------------------------------------
import { formatDates } from './date.js'

const text = (el) => (el ? el.textContent.trim() : '')
// The Webflow Button component puts custom attributes on its root <div>;
// the real <a> is the .u-link-cover inside it.
export const linkIn = (el) => (el.matches('a') ? el : el.querySelector('a'))
const isEmpty = (el) => !text(el) || el.classList.contains('w-dyn-bind-empty')

export const hideEl = (el) => {
  el.hidden = true
  el.style.display = 'none'
}

/** Builds the href of a [data-detail-href] link (null when it has no value). */
export function detailHref(host) {
  const value = host.getAttribute('data-detail-href')
  if (!value) return null
  if (value.startsWith('/')) return value
  const baseEl = host.closest('[data-detail-base]')
  const base = baseEl ? baseEl.getAttribute('data-detail-base') : ''
  return `${base.replace(/\/+$/, '')}/${value}`
}

export function tidyDetail(root) {
  formatDates(root)

  const ctas = [...root.querySelectorAll('[data-detail-cta]')]
  const shown = new Set()
  ctas.forEach((host) => {
    const link = linkIn(host)
    const href = link ? link.getAttribute('href') || '' : ''
    const label = text(host.querySelector('.btn-text') || host)
    if (!link || !label || !href || href === '#') return hideEl(host)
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
      if (other) hideEl(host)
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
    const href = detailHref(host)
    if (!link || !href) return
    link.href = href
    link.removeAttribute('target')
  })
}
