// --------------------------------------------------
// detail-modal
// --------------------------------------------------
// Generic popup for a CMS listing whose items already have a full CMS
// Template page (today: Events). Instead of copying every field into hidden
// data blocks, it fetches /<base>/<slug> (the real page, same origin) and
// shows that page's [data-detail-panel] inside the popup. One source of
// truth: the template is what Google indexes, what refresh / share open,
// and what the popup shows.
//   [data-component="detail-modal"][data-base="/events"]   dialog root
//     [data-profile-panel]   empty panel, filled with the fetched panel
//     [data-profile-close]   overlay + X;  [data-profile-next|prev]  rail
//   [data-detail-open]       link in each Collection item, with
//                            data-detail-href = slug (base from the closest
//                            [data-detail-base] or the dialog's data-base)
// Clicks open the popup and pushState /<base>/<slug>; modified clicks and
// no-JS go to the page. Prev/next walk the visible items in page order
// (event-list hides the ones that don't belong). Hover / focus prefetches.
// --------------------------------------------------
import { reducedMotion } from '../utils/motion.js'
import { detailRoute } from '../utils/route.js'
import { tidyDetail, detailHref } from '../utils/detail.js'
import { wireEvent } from '../utils/event.js'
import '../styles/people-profile.css'
import '../styles/project-profile.css'
import '../styles/detail-page.css'

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

const cache = new Map()
function load(href) {
  if (!cache.has(href)) {
    const p = window
      .fetch(href, { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(`${res.status} ${href}`)
        return res.text()
      })
      .then((html) => {
        const doc = new window.DOMParser().parseFromString(html, 'text/html')
        const panel = doc.querySelector('[data-detail-panel]')
        if (!panel) throw new Error(`no [data-detail-panel] in ${href}`)
        return panel
      })
    p.catch(() => cache.delete(href))
    cache.set(href, p)
  }
  return cache.get(href)
}

/**
 * @param {HTMLElement[]} elements - All elements matching [data-component='detail-modal']
 */
export default function (elements) {
  elements.forEach((root) => init(root))
}

function init(root) {
  const base = (root.dataset.base || '').replace(/\/+$/, '')
  const panel = root.querySelector('[data-profile-panel]')
  if (!base || !panel) {
    console.warn('[detail-modal] needs data-base and [data-profile-panel]')
    return
  }
  document.body.appendChild(root)
  root.querySelectorAll('button').forEach((b) => (b.type = 'button'))
  // The fetched panel uses the Template's .cc-page look; inside the popup it
  // takes the popup's own panel styles.
  root.classList.add('cc-detail-modal')

  const route = detailRoute(root, 'slug')
  // Every opener link of this listing, one entry per item.
  const openers = () => {
    const seen = new Set()
    return [...document.querySelectorAll('[data-detail-open]')]
      .filter((a) => {
        const scope = a.closest('[data-detail-base]')
        const b = scope ? scope.getAttribute('data-detail-base') : base
        return b.replace(/\/+$/, '') === base
      })
      .map((a) => ({ a, slug: a.getAttribute('data-detail-href') || '' }))
      .filter(({ slug }) => slug && !seen.has(slug) && seen.add(slug))
  }
  const visible = () =>
    openers().filter(
      ({ a }) => a.offsetParent !== null && !a.closest('[hidden]')
    )

  let current = ''
  let lastFocus = null
  let pushed = false
  let token = 0

  const render = (src, slug) => {
    const frag = document.createDocumentFragment()
    ;[...src.childNodes].forEach((n) =>
      frag.appendChild(document.importNode(n, true))
    )
    panel.replaceChildren(frag)
    // The page's H1 is the dialog's heading here.
    const h1 = panel.querySelector('h1')
    if (h1) {
      const h2 = document.createElement('h2')
      ;[...h1.attributes].forEach((at) => h2.setAttribute(at.name, at.value))
      h2.replaceChildren(...h1.childNodes)
      h1.replaceWith(h2)
      h2.id = h2.id || `${root.id || 'detail-modal'}-title`
      root.setAttribute('aria-labelledby', h2.id)
      root.removeAttribute('aria-label')
    }
    // Copy the template panel's data-* (event dates, title...) onto the
    // popup panel so the helpers read them the same way.
    ;[...src.attributes]
      .filter(
        (at) => at.name.startsWith('data-') && at.name !== 'data-detail-panel'
      )
      .forEach((at) => panel.setAttribute(at.name, at.value))
    tidyDetail(panel)
    wireEvent(panel, route.url(slug))
    panel.scrollTop = 0
    return h1 ? panel.querySelector('h2')?.textContent.trim() : ''
  }

  const clearPanelData = () =>
    [...panel.attributes]
      .filter(
        (at) => at.name.startsWith('data-') && at.name !== 'data-profile-panel'
      )
      .forEach((at) => panel.removeAttribute(at.name))

  const show = async (slug, { push = true } = {}) => {
    const wasOpen = current !== ''
    current = slug
    const mine = ++token
    if (!wasOpen) {
      lastFocus = document.activeElement
      root.classList.add('is-open')
      root.setAttribute('aria-hidden', 'false')
      document.documentElement.classList.add('is-profile-open')
      window.requestAnimationFrame(() => root.classList.add('is-visible'))
      panel.focus({ preventScroll: true })
    }
    const first = push && !wasOpen
    route.enter(slug, '', { push: first })
    if (first) pushed = true

    panel.setAttribute('aria-busy', 'true')
    root.classList.add('is-loading')
    try {
      const src = await load(route.href(slug))
      if (mine !== token) return
      clearPanelData()
      const name = render(src, slug)
      route.enter(slug, name, { push: false })
    } catch (err) {
      console.error('[detail-modal]', err)
      if (mine === token) window.location.assign(route.href(slug))
    } finally {
      if (mine === token) {
        panel.removeAttribute('aria-busy')
        root.classList.remove('is-loading')
      }
    }
  }

  const hide = ({ fromHistory = false } = {}) => {
    if (!current) return
    current = ''
    token++
    root.classList.remove('is-visible')
    root.setAttribute('aria-hidden', 'true')
    document.documentElement.classList.remove('is-profile-open')
    const done = () => root.classList.remove('is-open')
    if (reducedMotion()) done()
    else window.setTimeout(done, 350)
    const wasPushed = pushed
    pushed = false
    route.leave({ replace: !fromHistory && !wasPushed })
    if (!fromHistory && wasPushed) window.history.back()
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true })
  }

  const step = (dir) => {
    const list = visible()
    if (!list.length) return
    const i = list.findIndex((o) => o.slug === current)
    const n = list.length
    show(list[(((i === -1 ? 0 : i + dir) % n) + n) % n].slug, { push: false })
  }

  // ── wiring ───────────────────────────────────────────────────────
  openers().forEach(({ a, slug }) => {
    a.href = detailHref(a) || route.href(slug)
    a.setAttribute('aria-haspopup', 'dialog')
    const prefetch = () => load(route.href(slug)).catch(() => {})
    a.addEventListener('pointerenter', prefetch, { once: true })
    a.addEventListener('focus', prefetch, { once: true })
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return
      e.preventDefault()
      show(slug)
    })
  })

  // Whole row / card opens the popup too (not its own links and buttons).
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.target.closest('a, button')) return
    const item = e.target.closest('[data-event-item], .w-dyn-item')
    const a = item && item.querySelector('[data-detail-open]')
    if (!a || !openers().some((o) => o.a === a)) return
    a.click()
  })

  root
    .querySelectorAll('[data-profile-close]')
    .forEach((el) => el.addEventListener('click', () => hide()))
  root
    .querySelector('[data-profile-next]')
    ?.addEventListener('click', () => step(1))
  root
    .querySelector('[data-profile-prev]')
    ?.addEventListener('click', () => step(-1))

  root.addEventListener('keydown', (e) => {
    if (!current) return
    if (e.key === 'Escape') {
      e.preventDefault()
      hide()
      return
    }
    if (e.key === 'Tab') {
      const items = [...root.querySelectorAll(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null && !el.closest('[hidden]')
      )
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
  })

  window.addEventListener('popstate', () => {
    const slug = route.slug()
    if (!slug) hide({ fromHistory: true })
    else show(slug, { push: false })
  })

  // Legacy ?slug=<slug> deep link.
  const initial = route.slug()
  if (initial) show(initial, { push: false })
}
