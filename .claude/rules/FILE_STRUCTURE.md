# File Structure

```
├── src/
│   ├── main.js                    Entry point — loads global.js then components
│   ├── components.js              Component registry (auto-managed by create-component)
│   ├── config.js                  Shared project config (API keys, endpoints, flags)
│   ├── components/
│   │   └── global.js              Runs on every page before components load (imports global styles)
│   ├── data/                      JSON fetched at runtime (emitted to dist/data/): ecosystem-map (Figma map geometry), survey-dots (Benchmark dot cloud), benchmark (Benchmark page questions, privacy-safe options and survey shares), particles, atlas (lab data, built by atlas-build), atlas-world (110m TopoJSON)
│   ├── styles/
│   │   ├── buttons.css            Button extras Webflow can't do: arrow nudge, link underline, disabled, cc-round
│   │   ├── card-slider.css        Data spotlight row: scroll-snap, chevron size
│   │   ├── cards.css              Card hover glow, country report link reveal, Team avatar float
│   │   ├── detail-page.css        CMS template pages (popup at full width): [hidden] beats display flex
│   │   ├── dropdown.css           Custom dropdown popup (used by utils/dropdown.js)
│   │   ├── event-list.css         /events: conference cards stretch inside .w-dyn-item
│   │   ├── list-row.css           Shared row pattern: numbering (01, 02…) + hover
│   │   ├── news-article.css       News article template: authors commas, body subtitles
│   │   ├── project-profile.css    Research project panel: avatars + milestones timeline
│   │   └── research-filter.css    Research region filters: active state, arrow, card hover
│   ├── utils/
│   │   ├── motion.js              Shared motion + data helpers (loadJson, reducedMotion, countUp)
│   │   ├── dropdown.js            enhanceSelect(): native <select> → accessible custom dropdown
│   │   ├── date.js                monthYear() / formatDates(): CMS dates → "Month YYYY"
│   │   ├── detail.js              tidyDetail() / detailHref(): CMS template tidy shared by detail-page and detail-modal
│   │   ├── event.js               Events: upcoming vs past, status tag, Google Calendar link, copy link
│   │   └── route.js               detailRoute(): popup ↔ real CMS page URL (/people/<slug>), title, legacy ?param
│   └── pages/
│       └── .gitkeep               Per-page standalone bundles go here
│
├── dist/                          Build output (committed to git, cleaned by prod build)
│   ├── main.js                    Bundled entry point
│   ├── styles.css                 Extracted CSS
│   └── *.js                       Page bundles and code-split chunks
│
├── .github/
│   └── workflows/
│       ├── setup.yml              Auto-patches repo name on first push (self-deletes after)
│       └── purge-cdn.yml          Purges jsDelivr CDN cache after every push to main that touches dist/
│
├── prototype/
│   ├── particle-lab/              Reference prototype of the homepage particle field (not bundled, excluded from Prettier)
│   └── ecosystem-platform/        Lab's platform prototype (index.html holds window.ATLAS, the source for atlas.json)
│
├── docs/
│   └── migration-prompt.md        Two-phase Claude Code prompt for the Figma → Webflow migration
│
├── scripts/
│   ├── setup.js                   One-time project initialisation (repo name, CDN URLs)
│   ├── create-component.js        Scaffolds component + registers in components.js
│   ├── create-page.js             Scaffolds page bundle in src/pages/
│   └── atlas-build.js             Builds src/data/atlas.json from the lab's platform export
│
├── .claude/
│   ├── CLAUDE.md                  Project instructions for Claude
│   ├── skills/                    Claude skill definitions
│   └── rules/
│       ├── ARCHITECTURE.md        System design and data flow
│       ├── CONVENTIONS.md         Code standards and patterns
│       ├── FILE_STRUCTURE.md      This file
│       ├── ROLLUP.md              Build configuration
│       ├── SCRIPTS.md             Scaffolding scripts (create-component, create-page)
│       ├── TECH_STACK.md          Tools and frameworks
│       ├── components/            Component documentation (one .md per component)
│       └── pages/                 Page bundle documentation (one .md per page)
│
├── rollup.config.dev.js           Dev build config (sourcemaps, no minification)
├── rollup.config.prod.js          Prod build config (minified, no console)
├── eslint.config.js               ESLint flat config
├── .prettierignore                Excludes dist/, markdown and prototype/ from Prettier formatting
├── package.json                   Dependencies, scripts, project metadata
├── webflow-snippet.html           Copy-paste snippet for Webflow head section
├── CLAUDE.md                      Project instructions for Claude
├── CHANGELOG.md                   Release notes
└── README.md                      Project documentation
```

## Where things go

| What                   | Where                                                         |
| ---------------------- | ------------------------------------------------------------- |
| New component          | `src/components/<name>.js` (use `npm run create-component`)   |
| Component subdirectory | `src/components/<group>/<name>.js` (e.g., `forms/contact.js`) |
| Component registration | `src/components.js` (auto-managed by create-component)        |
| Global site-wide code  | `src/components/global.js`                                    |
| Page-specific bundle   | `src/pages/<name>.js` (use `npm run create-page`)             |
| Nested page bundle     | `src/pages/<section>/<name>.js` (e.g., `blog/post.js`)        |
| Project config         | `src/config.js`                                               |
| CSS                    | Import in any JS file — extracts to `dist/styles.css`         |
| Global CSS             | `src/styles/<name>.css`, imported from `global.js`            |
| Node scripts           | `scripts/`                                                    |
| Component docs         | `.claude/rules/components/<name>.md`                          |
| Page docs              | `.claude/rules/pages/<name>.md`                               |
| Architecture docs      | `.claude/rules/`                                              |
| Reference prototypes   | `prototype/<name>/` (never imported by `src/`)                |
| Working docs / prompts | `docs/`                                                       |
