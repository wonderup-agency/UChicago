// --------------------------------------------------
// route
// --------------------------------------------------
// Real URLs for CMS popups. /<base>/<slug> is the CMS Template page (full
// page, indexed by Google); the listing page opens the same item in a panel
// and pushState()s to that URL, so links, refresh and sharing all hit the
// real page. Legacy ?<param>=<slug> links still open the panel and are
// rewritten to the path.
//   base  = root[data-base] or the listing path ("/people", "/research", "/news")
//   param = legacy query param ("person", "project", "article")
// --------------------------------------------------
const SITE = 'Entrepreneurship Research Lab | Chicago Booth'

export function detailRoute(root, param) {
  const base = (root.dataset.base || window.location.pathname).replace(
    /\/+$/,
    ''
  )
  const listTitle = document.title
  const strip = (href) => {
    const url = new window.URL(href)
    url.searchParams.delete(param)
    return url.toString()
  }
  // Where closing the panel goes back to (keeps ?region= and the like).
  let listUrl = strip(window.location.href)
  let open = false

  const href = (slug) => `${base}/${encodeURIComponent(slug)}`

  return {
    href,
    // Absolute URL, for sharing.
    url: (slug) =>
      new window.URL(href(slug), window.location.origin).toString(),

    // Slug in the current URL: /base/slug or the legacy ?param=slug.
    slug() {
      const url = new window.URL(window.location.href)
      const legacy = url.searchParams.get(param)
      if (legacy) return legacy
      const path = url.pathname.replace(/\/+$/, '')
      return path.startsWith(`${base}/`)
        ? decodeURIComponent(path.slice(base.length + 1))
        : ''
    },

    // Panel shows an item. push: new history entry (first open from a click).
    enter(slug, name, { push = false } = {}) {
      if (!open) listUrl = strip(window.location.href)
      open = true
      const state = { [param]: slug }
      if (push) window.history.pushState(state, '', href(slug))
      else window.history.replaceState(state, '', href(slug))
      if (name) document.title = `${name} | ${SITE}`
    },

    // Panel closed. replace: rewrite the URL back to the listing (when the
    // panel was not opened with pushState, e.g. a legacy deep link).
    leave({ replace = false } = {}) {
      open = false
      document.title = listTitle
      if (replace) window.history.replaceState(null, '', listUrl)
    },
  }
}
