// --------------------------------------------------
// Component Registry
// --------------------------------------------------
// Each entry maps a data-component attribute to a lazy import.
// Components only load when their selector exists on the page.
//
// 2 ways to add a component:
//
// 1. Ask Claude  → "create a component called calculator"
// 2. Terminal    → npm run create-component -- calculator
//
// Both scaffold the file and add an entry here automatically.
// --------------------------------------------------

export default [
  {
    selector: "[data-component='event-list']",
    importFn: () => import('./components/event-list.js'),
  },
  {
    selector: "[data-component='detail-modal']",
    importFn: () => import('./components/detail-modal.js'),
  },
  {
    selector: "[data-component='detail-page']",
    importFn: () => import('./components/detail-page.js'),
  },
  {
    selector: "[data-component='benchmark']",
    importFn: () => import('./components/benchmark.js'),
  },
  {
    selector: "[data-component='card-slider']",
    importFn: () => import('./components/card-slider.js'),
  },
  {
    selector: "[data-component='news-article']",
    importFn: () => import('./components/news-article.js'),
  },
  {
    selector: "[data-component='research-filter']",
    importFn: () => import('./components/research-filter.js'),
  },
  {
    selector: "[data-component='project-profile']",
    importFn: () => import('./components/project-profile.js'),
  },
  {
    selector: "[data-component='ecosystem-atlas']",
    importFn: () => import('./components/ecosystem-atlas.js'),
  },
  {
    selector: "[data-component='people-profile']",
    importFn: () => import('./components/people-profile.js'),
  },
  {
    selector: "[data-component='nav-scroll']",
    importFn: () => import('./components/nav-scroll.js'),
  },
  {
    selector: "[data-component='particle-field']",
    importFn: () => import('./components/particle-field.js'),
    // Above the fold: fetch its data while the chunk downloads.
    preload: ['particles.json'],
  },
  {
    selector: "[data-component='research-tabs']",
    importFn: () => import('./components/research-tabs.js'),
  },
  {
    selector: "[data-component='survey']",
    importFn: () => import('./components/survey.js'),
  },
  {
    selector: "[data-component='ecosystem-map']",
    importFn: () => import('./components/ecosystem-map.js'),
  },
  {
    selector: "[data-component='news-reveal']",
    importFn: () => import('./components/news-reveal.js'),
  },
  {
    // Country report cards: selector is the attribute, not data-component
    selector: '[data-dot-icon]',
    importFn: () => import('./components/dot-icon.js'),
  },
]
