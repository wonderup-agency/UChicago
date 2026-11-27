// --------------------------------------------------
// news-reveal
// --------------------------------------------------
// News section: the title lights up word by word as it scrolls into view
// ([data-news-title]) and each article row ([data-news-row]) slides in.
// On hover, a row's thumbnail (.news_thumb img, hidden in the row; Figma
// "Floating IMG" 300x200) follows the cursor. Rows without a real image
// show nothing. Skipped on touch screens.
// --------------------------------------------------
import { reducedMotion } from '../utils/motion.js'
import '../styles/news-reveal.css'

// Webflow's empty Image element points to its placeholder asset.
const realSrc = (img) =>
  img && img.getAttribute('src') && !/placeholder/i.test(img.src)
    ? img.currentSrc || img.src
    : ''

function floatThumbs(section, rows) {
  if (!window.matchMedia('(hover: hover)').matches) return
  const items = rows
    .map((row) => ({ row, src: realSrc(row.querySelector('.news_thumb')) }))
    .filter((x) => x.src)
  if (!items.length) return

  const box = document.createElement('div')
  box.className = 'news_float'
  box.setAttribute('aria-hidden', 'true')
  const img = document.createElement('img')
  img.alt = ''
  box.append(img)
  document.body.append(box)

  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    raf = 0
  const loop = () => {
    x += (tx - x) * 0.18
    y += (ty - y) * 0.18
    box.style.transform = `translate3d(${x}px, ${y}px, 0)`
    raf =
      Math.abs(tx - x) + Math.abs(ty - y) > 0.5
        ? requestAnimationFrame(loop)
        : 0
  }
  // Sits right of and below the cursor, like the Figma frame.
  const aim = (e) => {
    tx = e.clientX + 24
    ty = e.clientY - box.offsetHeight / 2
    if (!raf) raf = requestAnimationFrame(loop)
  }
  items.forEach(({ row, src }) => {
    row.addEventListener('pointerenter', (e) => {
      img.src = src
      tx = x = e.clientX + 24
      ty = y = e.clientY - box.offsetHeight / 2
      box.style.transform = `translate3d(${x}px, ${y}px, 0)`
      box.classList.add('is-visible')
    })
    row.addEventListener('pointermove', aim)
    row.addEventListener('pointerleave', () =>
      box.classList.remove('is-visible')
    )
  })
}

export default function (elements) {
  elements.forEach((section) =>
    floatThumbs(section, [...section.querySelectorAll('[data-news-row]')])
  )
  if (reducedMotion()) return

  elements.forEach((section) => {
    const title = section.querySelector('[data-news-title]')
    const rows = [...section.querySelectorAll('[data-news-row]')]

    if (title) {
      const text = title.textContent.trim()
      title.setAttribute('aria-label', text)
      title.textContent = ''
      const words = text.split(/\s+/).map((w, i) => {
        const span = document.createElement('span')
        span.className = 'news_word'
        span.setAttribute('aria-hidden', 'true')
        span.textContent = w
        if (i) title.append(' ')
        title.append(span)
        return span
      })
      let ticking = false
      const update = () => {
        ticking = false
        const r = title.getBoundingClientRect()
        const p =
          1 - (r.top - window.innerHeight * 0.35) / (window.innerHeight * 0.45)
        words.forEach((w, i) =>
          w.classList.toggle('is-lit', p > (i + 1) / (words.length + 1))
        )
      }
      window.addEventListener(
        'scroll',
        () => {
          if (!ticking) {
            ticking = true
            requestAnimationFrame(update)
          }
        },
        { passive: true }
      )
      update()
    }

    if (rows.length) {
      rows.forEach((row) => row.classList.add('is-hidden'))
      const io = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            const i = rows.indexOf(entry.target)
            entry.target.style.transitionDelay = `${i * 90}ms`
            entry.target.classList.remove('is-hidden')
            io.unobserve(entry.target)
          }),
        { threshold: 0.3 }
      )
      rows.forEach((row) => io.observe(row))
    }
  })
}
