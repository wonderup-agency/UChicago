// --------------------------------------------------
// benchmark
// --------------------------------------------------
// Benchmark page step form (Figma Benchmark 11481:24137): five questions,
// then the visitor's peer-group results. Questions, options and shares come
// from src/data/benchmark.json (prototype lab_website_upd_0208: aggregates
// from the survey + the privacy-safe answer scheme).
//
// Webflow hooks (component "Section / Benchmark Quiz"):
//   [data-component="benchmark"]   root (optional data-bench-key, default "investor")
//   [data-bench-quiz]              sidebar + question panel (hidden on results)
//   [data-bench-step="type|focus|region|size|risk"]  sidebar items (div, upgraded to <button>)
//   [data-bench-count]             "Step N of 5" (shown on mobile instead of the list)
//   [data-bench-panel]             question panel; the JS renders the h2 + radio options
//   [data-bench-back] / [data-bench-next]  Button instances (Wrapper Element "button")
//   [data-bench-result]            results; fills [data-bench-title], [data-bench-summary],
//                                  [data-bench-size-title], [data-bench-size-bars],
//                                  [data-bench-risk-bars], [data-bench-profile-name],
//                                  [data-bench-profile-text]
//
// Deep link: ?investor=vc|pe|angel (home survey) answers step 1 and opens step 2.
// Privacy-safe: region and size options depend on type + focus; a step left
// with a single option is answered automatically and skipped.
// --------------------------------------------------
import { loadJson, reducedMotion } from '../utils/motion.js'
import '../styles/benchmark.css'

const STEPS = ['type', 'focus', 'region', 'size', 'risk']
const LEGACY = {
  'venture-capital': 'vc',
  'private-equity-growth': 'pe',
  'private-equity': 'pe',
}

const fmt = (n) => Number(n).toLocaleString('en-US')

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text != null) node.textContent = text
  return node
}

// ---- data ---------------------------------------------------------------

function makeModel(data) {
  const answers = {}
  const branch = () => data.branches[`${answers.type}|${answers.focus}`] || {}

  function question(id) {
    switch (id) {
      case 'type':
        return {
          q: 'What type of investor are you?',
          options: Object.entries(data.types).map(([v, t]) => ({
            v,
            label: t.label,
            note: `${fmt(t.count)} of ${fmt(data.total)} respondents`,
          })),
        }
      case 'focus':
        return {
          q: 'What is your market focus?',
          options: Object.entries(data.focus).map(([v, f]) => ({
            v,
            label: f.label,
            note: f.note,
          })),
        }
      case 'region':
        return {
          q: 'Where are you based?',
          grid: true,
          options: branch().region || data.regionsFull,
        }
      case 'size': {
        const angel = answers.type === 'angel'
        return {
          q: angel
            ? 'What is your typical check size?'
            : "What is your firm's AUM?",
          options: branch().size || data.sizeFull[angel ? 'angel' : 'vcpe'],
        }
      }
      case 'risk':
        return {
          q: 'How do you primarily manage political and currency risk?',
          options: data.risk.options,
        }
    }
    return null
  }

  function profile() {
    const { type, focus, risk } = answers
    const p = data.profiles
    if (type === 'angel' && focus === 'em') return p.emAngel
    if (focus === 'em' && (risk === 'mitigate' || risk === 'diversify'))
      return p.emNavigator
    if (focus === 'dm' && risk === 'avoid') return p.dmSpecialist
    if (focus === 'global') return p.globalGeneralist
    return p.contrarian
  }

  return { data, answers, question, profile }
}

// ---- component ----------------------------------------------------------

function init(root, data) {
  const model = makeModel(data)
  const { answers } = model
  const quiz = root.querySelector('[data-bench-quiz]')
  const panel = root.querySelector('[data-bench-panel]')
  const result = root.querySelector('[data-bench-result]')
  const count = root.querySelector('[data-bench-count]')
  const back = root.querySelector('[data-bench-back]')
  const next = root.querySelector('[data-bench-next]')
  if (!quiz || !panel || !result || !next) return

  // Sidebar items become real buttons (only completed steps are enabled).
  const steps = STEPS.map((id) => {
    const old = root.querySelector(`[data-bench-step="${id}"]`)
    if (!old) return null
    const btn = el('button', old.className)
    btn.type = 'button'
    btn.dataset.benchStep = id
    while (old.firstChild) btn.appendChild(old.firstChild)
    old.replaceWith(btn)
    btn.addEventListener('click', () => {
      if (!btn.disabled) go(STEPS.indexOf(id))
    })
    return btn
  })
  const sizeLabel = steps[3] && steps[3].querySelector('span:last-child')
  const sizeLabelText = sizeLabel ? sizeLabel.textContent : ''

  const isAuto = (id) => model.question(id).options.length <= 1
  let step = 0
  const done = new Set()

  function setDisabled(btn, off) {
    if (!btn) return
    btn.disabled = off
    btn.setAttribute('aria-disabled', String(off))
    btn.classList.toggle('is-disabled', off)
  }

  function updateSidebar() {
    steps.forEach((btn, i) => {
      if (!btn) return
      const current = i === step
      const complete = done.has(STEPS[i]) && !current
      btn.classList.toggle('is-current', current)
      btn.classList.toggle('is-done', complete)
      btn.disabled = !complete
      if (current) btn.setAttribute('aria-current', 'step')
      else btn.removeAttribute('aria-current')
    })
    if (sizeLabel)
      sizeLabel.textContent =
        answers.type === 'angel' ? 'Check size' : sizeLabelText
    if (count) count.textContent = `Step ${step + 1} of ${STEPS.length}`
    if (back) back.style.display = step === 0 ? 'none' : ''
    setDisabled(next, !answers[STEPS[step]])
    next.querySelectorAll('.btn-text').forEach((t) => {
      t.textContent = step === STEPS.length - 1 ? 'See results' : 'Next'
    })
  }

  function renderStep(focus) {
    const id = STEPS[step]
    const q = model.question(id)
    const headingId = `bench-q-${id}`
    panel.replaceChildren()
    const h2 = el('h2', 'h5 u-mb-0', q.q)
    h2.id = headingId
    h2.tabIndex = -1
    const group = el('div', `bench_options${q.grid ? ' cc-grid' : ''}`)
    group.setAttribute('role', 'radiogroup')
    group.setAttribute('aria-labelledby', headingId)
    // Drop an answer that the new branch no longer offers.
    if (answers[id] && !q.options.some((o) => o.v === answers[id]))
      delete answers[id]
    q.options.forEach((o) => {
      const label = el('label', 'bench_option')
      const input = el('input', 'bench_input')
      input.type = 'radio'
      input.name = `bench-${id}`
      input.value = o.v
      input.checked = answers[id] === o.v
      const text = el('span', 'bench_option-text')
      text.appendChild(el('span', 'bench_option-title', o.label))
      if (o.note) text.appendChild(el('span', 'bench_option-note', o.note))
      const radio = el('span', 'bench_radio')
      radio.setAttribute('aria-hidden', 'true')
      label.append(input, text, radio)
      input.addEventListener('change', () => {
        answers[id] = o.v
        if (id === 'type' || id === 'focus') {
          // Region and size options depend on type + focus.
          delete answers.region
          delete answers.size
          done.delete('region')
          done.delete('size')
        }
        updateSidebar()
      })
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && answers[id]) {
          e.preventDefault()
          advance()
        }
      })
      group.appendChild(label)
    })
    panel.append(h2, group)
    panel.classList.remove('is-entering')
    void panel.offsetWidth
    panel.classList.add('is-entering')
    updateSidebar()
    if (focus) h2.focus({ preventScroll: true })
  }

  function go(i, focus = true) {
    step = i
    renderStep(focus)
  }

  function advance() {
    const id = STEPS[step]
    if (!answers[id]) return
    done.add(id)
    let i = step + 1
    // Auto-answer steps the privacy scheme collapsed to a single option.
    while (i < STEPS.length && isAuto(STEPS[i])) {
      answers[STEPS[i]] = model.question(STEPS[i]).options[0]?.v
      done.add(STEPS[i])
      i++
    }
    if (i >= STEPS.length) showResult()
    else go(i)
  }

  function retreat() {
    let i = step - 1
    while (i > 0 && isAuto(STEPS[i])) i--
    go(Math.max(0, i))
  }

  next.addEventListener('click', (e) => {
    e.preventDefault()
    advance()
  })
  if (back)
    back.addEventListener('click', (e) => {
      e.preventDefault()
      retreat()
    })

  // ---- results ----------------------------------------------------------

  function bar(label, pct, you) {
    const row = el('div', 'bench_bar')
    const head = el('div', 'bench_bar-head')
    const name = el('p', 'bench_bar-label', label)
    if (you) {
      name.append(' — ')
      name.appendChild(el('strong', null, 'you'))
    }
    const value = el('p', `bench_bar-value${you ? ' cc-you' : ''}`, `${pct}%`)
    head.append(name, value)
    const track = el('div', 'bench_bar-track')
    track.setAttribute('role', 'presentation')
    const fill = el('div', `bench_bar-fill${you ? ' cc-you' : ''}`)
    fill.dataset.width = pct
    track.appendChild(fill)
    row.append(head, track)
    return row
  }

  const sum = (shares, members) =>
    members.reduce((t, m) => t + (shares[m] ?? 0), 0)

  function showResult() {
    const { type, focus, region, size, risk } = answers
    const t = data.types[type]
    const f = data.focus[focus]
    const set = (sel, text) => {
      const node = result.querySelector(sel)
      if (node) node.textContent = text
    }

    set(
      '[data-bench-title]',
      `You are one of ${fmt(t.count)} ${t.short} investors in our survey`
    )

    const regionOpts = model.question('region').options
    const regionOpt = regionOpts.find((o) => o.v === region)
    let regionPhrase = ''
    if (regionOpts.length > 1 && regionOpt) {
      const where =
        {
          row: 'outside North America and Europe',
          nweu: 'in North America or Europe',
          mena: 'in the Middle East',
        }[regionOpt.v] || `in ${regionOpt.label}`
      regionPhrase = `, and ${sum(data.regionShare, regionOpt.members || [region])}% are based ${where}`
    }
    set(
      '[data-bench-summary]',
      `${f.share}% of respondents share your market focus${regionPhrase}. Here is how your peer group — ${t.short} investors focused on ${f.peer} — answered:`
    )

    const angel = type === 'angel'
    set(
      '[data-bench-size-title]',
      angel
        ? 'Typical check size (among angels)'
        : 'Assets under management (among VC & PE firms)'
    )
    const src = angel ? data.check : data.aum
    const sizeShares = src[focus] || src.overall
    const sizeBars = result.querySelector('[data-bench-size-bars]')
    const sizeOpts = model.question('size').options
    if (sizeBars) {
      sizeBars.replaceChildren(
        ...sizeOpts.map((o) =>
          bar(o.label, sum(sizeShares, o.members || [o.v]), o.v === size)
        )
      )
      // A collapsed size question has nothing to compare.
      sizeBars.parentElement.style.display = sizeOpts.length > 1 ? '' : 'none'
    }

    const riskShares = data.risk[focus] || data.risk.overall
    const riskBars = result.querySelector('[data-bench-risk-bars]')
    if (riskBars)
      riskBars.replaceChildren(
        ...data.risk.options.map((o) =>
          bar(o.label, riskShares[o.v] ?? 0, o.v === risk)
        )
      )

    const [name, text] = model.profile()
    set('[data-bench-profile-name]', name)
    set('[data-bench-profile-text]', text)

    quiz.style.display = 'none'
    result.classList.add('is-visible')
    const title = result.querySelector('[data-bench-title]')
    if (title) {
      title.tabIndex = -1
      title.focus({ preventScroll: true })
    }
    root.querySelector('.bench_card')?.scrollIntoView({
      behavior: reducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })

    const fills = [...result.querySelectorAll('.bench_bar-fill')]
    const draw = () =>
      fills.forEach((fl) => {
        fl.style.width = `${fl.dataset.width}%`
      })
    if (reducedMotion()) draw()
    else window.requestAnimationFrame(() => window.setTimeout(draw, 60))
  }

  // ---- start ------------------------------------------------------------

  const key = root.dataset.benchKey || 'investor'
  const raw = (
    new window.URLSearchParams(window.location.search).get(key) || ''
  )
    .trim()
    .toLowerCase()
  const pre = LEGACY[raw] || raw
  if (data.types[pre]) {
    answers.type = pre
    done.add('type')
    go(1, false)
  } else {
    go(0, false)
  }
}

export default function (elements) {
  elements.forEach(async (root) => {
    try {
      const data = await loadJson('benchmark.json')
      init(root, data)
    } catch (error) {
      console.warn('[benchmark] data failed to load', error)
    }
  })
}
