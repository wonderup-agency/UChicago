// --------------------------------------------------
// detail-page
// --------------------------------------------------
// CMS Template pages that mirror a popup at full width (People /people/<slug>,
// Projects /research/<slug>, Events /events/<slug>). Webflow renders all the
// content server-side (that is what Google indexes); this only tidies what
// bindings can't (see utils/detail.js) and, on events, wires the status tag,
// Add to calendar and Copy link (utils/event.js).
//   [data-detail-names]   Collection List of names: "A, B and C" (CSS)
// --------------------------------------------------
import { tidyDetail } from '../utils/detail.js'
import { wireEvent } from '../utils/event.js'
import '../styles/project-profile.css'
import '../styles/detail-page.css'

/**
 * @param {HTMLElement[]} elements - All elements matching [data-component='detail-page']
 */
export default function (elements) {
  elements.forEach((root) => {
    tidyDetail(root)
    const canonical = window.location.origin + window.location.pathname
    wireEvent(root, canonical)
  })
}
