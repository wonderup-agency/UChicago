// --------------------------------------------------
// event-list
// --------------------------------------------------
// /events listing. The three Collection Lists show every Event; this keeps
// in each one only the items that belong, using today's date, so the page
// never needs a republish when an event ends:
//   [data-events-list="conferences"]  type Conference, not ended yet
//   [data-events-list="other"]        any other type, not ended yet
//   [data-events-list="past"]         ended, most recent first
// Items: [data-event-item] with bound data-type (option name) and data-end
// (+ optional data-start). [data-events-empty="<list>"] shows when its list
// is left empty. Rows keep their 01, 02… numbering (list-row.css counts
// visible items only). Openers get their real href (/events/<slug>);
// detail-modal turns them into the popup.
// --------------------------------------------------
import { isUpcoming, parseDate } from '../utils/event.js'
import { detailHref } from '../utils/detail.js'
import '../styles/list-row.css'
import '../styles/event-list.css'

const belongs = {
  conferences: (e) => e.upcoming && e.conference,
  other: (e) => e.upcoming && !e.conference,
  past: (e) => !e.upcoming,
}

/**
 * @param {HTMLElement[]} elements - All elements matching [data-component='event-list']
 */
export default function (elements) {
  elements.forEach((root) => {
    root.querySelectorAll('[data-events-list]').forEach((list) => {
      const name = list.getAttribute('data-events-list')
      const keep = belongs[name]
      if (!keep) return
      const items = [...list.querySelectorAll('.w-dyn-item')]
      let count = 0
      items.forEach((wrap) => {
        const item = wrap.querySelector('[data-event-item]') || wrap
        const d = item.dataset
        const event = {
          upcoming: isUpcoming(d.end, d.start),
          conference: /conference/i.test(d.type || ''),
        }
        const show = keep(event)
        wrap.hidden = !show
        wrap.style.display = show ? '' : 'none'
        if (show) count++
      })

      // Past: most recent first.
      if (name === 'past') {
        const time = (w) => {
          const p = parseDate(
            (w.querySelector('[data-event-item]') || w).dataset.end
          )
          return p ? p.date.getTime() : 0
        }
        const parent = items[0]?.parentElement
        if (parent) {
          items
            .slice()
            .sort((a, b) => time(b) - time(a))
            .forEach((w) => parent.appendChild(w))
        }
      }

      const empty = root.querySelector(`[data-events-empty="${name}"]`)
      if (empty) {
        empty.hidden = count > 0
        empty.style.display = count > 0 ? 'none' : ''
      }
      // Webflow's own "No items found" block stays out of the way.
      list.querySelectorAll('.w-dyn-empty').forEach((el) => {
        el.style.display = 'none'
      })
      list.classList.toggle('is-empty', count === 0)
    })

    root.querySelectorAll('[data-detail-open]').forEach((a) => {
      const href = detailHref(a)
      if (href) a.href = href
    })
  })
}
