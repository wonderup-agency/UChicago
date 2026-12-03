// --------------------------------------------------
// event helpers
// --------------------------------------------------
// Events collection: upcoming vs past, the status tag, Add to calendar
// (Google Calendar link) and Copy link. Used by event-list (listing),
// detail-page (/events/<slug>) and detail-modal (the same page in a popup).
//   [data-event-page]       panel root with bound data-event-start / -end /
//                           -title / -place / -summary
//   [data-event-status]     tag: "Upcoming" or "Past"
//   [data-event-calendar]   Button: opens Google Calendar prefilled
//   [data-event-copy]       Button: copies the event URL
// Times: Webflow prints dates in the site timezone (Chicago), so the
// calendar link sends local times with ctz=America/Chicago.
// --------------------------------------------------
import { linkIn, hideEl } from './detail.js'

const TZ = 'America/Chicago'

/** Parses a Webflow date string ("December 11, 2026", "2026-12-11",
 *  "Dec 11, 2026 3:00 PM"). Returns { date, timed } or null. */
export function parseDate(value) {
  if (!value) return null
  const v = value.trim()
  // "2026-12-11" alone is read as UTC by Date.parse: keep it local.
  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (iso) return { date: new Date(+iso[1], iso[2] - 1, +iso[3]), timed: false }
  const t = Date.parse(v.replace(/\s+(am|pm)$/i, ' $1').replace(' at ', ' '))
  if (Number.isNaN(t)) return null
  const date = new Date(t)
  return { date, timed: /\d:\d/.test(v) }
}

/** True while the event has not ended (end date, or start when no end). */
export function isUpcoming(end, start, now = new Date()) {
  const d = parseDate(end) || parseDate(start)
  if (!d) return true
  const last = new Date(d.date)
  if (!d.timed) last.setHours(23, 59, 59, 999)
  return last >= now
}

const pad = (n) => String(n).padStart(2, '0')
const day = (d) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
const stamp = (d) => `${day(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`

export function calendarUrl({ title, start, end, place, details }) {
  const s = parseDate(start)
  if (!s) return ''
  const e = parseDate(end)
  let dates
  if (s.timed) {
    const stop =
      e && e.timed && e.date > s.date
        ? e.date
        : new Date(s.date.getTime() + 3600000)
    dates = `${stamp(s.date)}/${stamp(stop)}`
  } else {
    // All-day: Google's end date is exclusive.
    const stop = new Date((e || s).date)
    stop.setDate(stop.getDate() + 1)
    dates = `${day(s.date)}/${day(stop)}`
  }
  const params = new window.URLSearchParams({
    action: 'TEMPLATE',
    text: title || '',
    dates,
    details: details || '',
    location: place || '',
  })
  if (s.timed) params.set('ctz', TZ)
  return `https://calendar.google.com/calendar/render?${params}`
}

const setLabel = (host, label) => {
  const el = host.querySelector('.btn-text') || host
  el.textContent = label
}

/** Wires the event panel inside root. url = the event's canonical URL. */
export function wireEvent(root, url = window.location.href) {
  const page = root.matches('[data-event-page]')
    ? root
    : root.querySelector('[data-event-page]')
  if (!page) return
  const d = page.dataset
  const upcoming = isUpcoming(d.eventEnd, d.eventStart)

  page.querySelectorAll('[data-event-status]').forEach((tag) => {
    tag.textContent = upcoming ? 'Upcoming' : 'Past'
    tag.classList.toggle('cc-teal', upcoming)
    tag.classList.toggle('is-past', !upcoming)
  })

  const cal = page.querySelector('[data-event-calendar]')
  if (cal) {
    const href = upcoming
      ? calendarUrl({
          title: d.eventTitle,
          start: d.eventStart,
          end: d.eventEnd,
          place: d.eventPlace,
          details: [d.eventSummary, url].filter(Boolean).join('\n\n'),
        })
      : ''
    if (!href) hideEl(cal)
    else {
      const link = linkIn(cal)
      if (link) {
        link.href = href
        link.target = '_blank'
        link.rel = 'noopener'
      } else {
        cal.addEventListener('click', () =>
          window.open(href, '_blank', 'noopener')
        )
      }
    }
  }

  // Registration is closed once the event is over.
  if (!upcoming) {
    page
      .querySelectorAll('.event-info_actions [data-detail-cta]')
      .forEach(hideEl)
  }

  const copy = page.querySelector('[data-event-copy]')
  if (copy) {
    const link = linkIn(copy)
    if (link) link.setAttribute('href', url)
    const label = (copy.querySelector('.btn-text') || copy).textContent
    let timer
    copy.addEventListener('click', async (e) => {
      e.preventDefault()
      try {
        await window.navigator.clipboard.writeText(url)
        setLabel(copy, 'Link copied')
        window.clearTimeout(timer)
        timer = window.setTimeout(() => setLabel(copy, label), 1800)
      } catch {
        // Clipboard blocked: the link itself still carries the URL.
      }
    })
  }

  // Hide the actions row if nothing is left in it.
  const row = page.querySelector('.event-info_actions')
  if (row && ![...row.children].some((c) => !c.hidden)) row.hidden = true
}
