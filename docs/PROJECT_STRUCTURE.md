# Sky Guide: project structure

Sky Guide is a static website: plain HTML, CSS and JavaScript with no framework and no server code. The readable source lives in `source/`; `source/build.py` joins and minifies it into the files at the top of the repository, which GitHub Pages serves.

```
SkyGuide/
├── index.html                 built page (do not edit: made by source/build.py)
├── sw.js                      built offline helper (service worker)
├── assets/                    built, fingerprinted code, styling and data
│   ├── app.<hash>.js          all of source/src/js/*.js, joined in name order and minified
│   ├── site.<hash>.css        all of source/src/css/*.css, joined and minified
│   ├── stories.<hash>.js      data/lore.json, figchart.json, chartart.json
│   ├── sky.<hash>.js          data/positions.json, cal.json, patterns.json
│   └── pointsky.<hash>.js     data/pointsky.json (loaded only when a sky view opens)
├── art/                       constellation art (copied from source/art by the build)
├── fonts/                     Readex Pro (all text), Amiri (classical verse), Tiro Devanagari (Sanskrit), and older fonts, with their OFL licences
├── icons/                     app icons; icons/choice/ holds the alternative icons
├── manifest*.webmanifest      install manifests, one per app icon
├── README.md
├── docs/                      this documentation
└── source/                    everything you edit
    ├── build.py               builds the site files above from src/ and data/
    ├── README.md
    ├── src/
    │   ├── head.html          <head> contents (title, meta, manifest, fonts)
    │   ├── body.html          the page frame: top bar, settings panel, list, card, sources/credits/feedback/privacy panels
    │   ├── font-fallback.html
    │   ├── error-handler.js   shows a message if a script fails to load
    │   ├── sw.js              template of the offline helper (__VERSION__ and __FILES__ are filled by build.py)
    │   ├── css/               styles, joined in name order
    │   └── js/                code, joined in name order into one script (so the order matters)
    ├── data/                  JSON data (stories, charts, star positions, places, patterns)
    ├── art/                   constellation art and the Home pictures (art/home)
    ├── tools/                 Python/Node scripts that make the data files (and mkfuncdir.py, which lists the code's functions for docs/FUNCTION_DIRECTORY.md)
    └── tests/                 Playwright browser tests (see tests/README.md)
```

## How a page is made

There is one HTML page. The URL hash says which page to show (`#Ori-arab`, `#COS-science`, `#events`, `#events/<id>`, `#plan`…). `readHash()` (`src/js/00-core.js`) turns the hash into `state` (`state.con` = constellation or page key, `state.cul` = culture or tool page, `state.lang`), and `render()` (`src/js/15-render-init.js`) draws the main card for that state. `writeHash()` puts the state back into the address bar. The Home page is an overlay (`WELCOME`, `src/js/04b-welcome.js`) shown when the site opens without a hash.

## Where to find things

| What | Where |
|---|---|
| Pages (rendering) | `src/js/15-render-init.js` (`render()`): constellation and story pages; tool pages are drawn by their modules (`PLAN.render`, `QUIZ.render`, `GUIDES.render`, `EVENTS.render`, `calHTML`, `AG.guideHTML`); overviews in `12b-overviews.js` (Stories, Tonight) and `09g-science-overview.js` (Science) |
| Visitor count (GoatCounter) | `src/js/00b-stats.js` (settings; `NAME = ''` switches it off), `src/js/00c-goatcounter.js` (GoatCounter's script, copied unchanged) |
| Home page | `src/js/04b-welcome.js`, data in `04a-home-data.js`, pictures in `source/art/home/` |
| Navigation (sections, page chips, top bar, phone bottom bar) | `src/js/04-nav.js` |
| Back button | `src/js/04f-back.js` |
| Site-wide search | `src/js/04c-search.js` |
| Constellation page parts (fact tiles, culture tabs, seven skies) | `src/js/04j-con-page.js` |
| Constellation art on charts | `src/js/04h-chart-art.js`, positions in `data/chartart.json` (made by `tools/mkchartart.py`) |
| Science content | `08-science.js` (stars), `09-deep-sky.js` (Solar System, deep sky, Why stars shine), `09b-moons.js`, `09c/d/e-cosmo-*.js` (Cosmology text), `09f-cosmo-view.js`, `09h-cosmo-pics.js`, `09j-cosmo-glossary.js`, `09k-cosmo-kids.js` |
| Stories, poems, Quran, figures, al-Anwa' | `data/lore.json`; `04d-poem-meaning.js`, `04e-sky-poems.js`, `04g-figures.js`, poem parts in `04-nav.js` |
| Sky positions (low precision, charts) | `src/js/05-sky-engine.js` (`SKY`) |
| Upcoming events: calculations | `src/js/05b-events-engine.js` (`EPH`) |
| Upcoming events: pages, Home section, place picker | `src/js/12e-events.js` (`EVENTS`), styles `src/css/09-events.css` |
| Visibility of star patterns, tour planner maths | `src/js/06-visibility.js` (`VIS`) |
| Weather forecast | `src/js/06b-weather.js` (`WX`) |
| Sky calendar and the shared place | `src/js/07-calendar.js` (`calInit`, `placeObj`, `CAL.st.place`) |
| Sky map (whole sky) | `src/js/10d-sky-dome.js` (`DOME`) |
| Point at the sky (live view) | `src/js/10c-point-sky.js` (`PSKY`), data `data/pointsky.json` |
| Stellarium Web links | `src/js/10-stellarium.js` |
| Plan a night | `src/js/11-plan.js` (`PLAN`) |
| My night lists | `src/js/12-saved-lists.js` (`AG`) |
| Observing schedule, exports (PDF, PNG, CSV), guide mode | `src/js/12a-schedule.js` (`SCHED`) |
| Quiz | `src/js/02-quiz.js`, `09i-quiz-extra.js` |
| For guides pages | `src/js/14-guides.js` (`GUIDES`) |
| Tour ("How to use") | `src/js/01-tour.js` (`TOUR`) |
| Install, app icons, offline helper registration | `src/js/03-install.js` (`APP`), `src/sw.js` |
| Save pictures for offline | `src/js/12c-offline-pics.js` (`PICSAVE`) |
| Share links | `src/js/12d-share.js` (`SHARE`) |
| Feedback form | `src/js/13-feedback.js` |
| Translations | Each module keeps its own English and Arabic strings next to the code (objects such as `CALT`, `TX`, `T`, or `tx(en, ar)` / `ar ? … : …` inline). Constellation names: `data/lore.json` (`constellations[].ar`); star names: `data/lore.json` (`starAr`); top-bar labels: `applyChrome()` in `04-nav.js`. There is no separate translation file. |
| Styles | `src/css/00-fonts.css` (fonts), `01-site.css` (base), `02-guides.css`, `04-weather.css`, `05-shell.css` (frame), `06-overviews.css`, `07-cosmology.css`, `08-modern.css` (the current design: colours, type, layouts), `09-events.css` (events) |
| Data | `source/data/*.json` (see `docs/API_AND_DATA_SOURCES.md`) |
| API integrations | Weather: `06b-weather.js` (Open-Meteo). Pictures: Wikipedia REST in `09-deep-sky.js` and `09h-cosmo-pics.js`, sky-survey cut-outs (CDS hips2fits) in `09-deep-sky.js`. Feedback: Google Forms in `13-feedback.js`. No other network calls. |
| Documentation | `docs/` (this folder), `README.md`, `source/README.md` |

## Data files (`source/data/`)

| File | Contents | Made by |
|---|---|---|
| `lore.json` | Constellation list, stories for seven cultures, science facts (stars, deep-sky objects, exoplanets), star charts (SVG), Arabic star names | maintained by hand with the sources in the site's Sources panel |
| `figchart.json` | Charts for "Figures across the sky" | `tools/mkfigures.py` |
| `chartart.json` | Where each constellation drawing sits on its chart, and al-Sufi's figure lines | `tools/mkchartart.py` |
| `positions.json` | Where each constellation stood in each culture's sky (place, era, height) | maintained with the stories |
| `cal.json` | Star and constellation grid for the Sky calendar, and the list of 224 places with time zones and sky darkness | maintained |
| `patterns.json` | Star patterns for the tour planner | maintained |
| `pointsky.json` | Stars (Hipparcos), names, constellation lines and art for the sky views | `tools/mk_pointsky.py` |

## Building

```
cd source
python3 build.py          # writes out/site/
```

Then copy `out/site/index.html`, `out/site/sw.js`, `out/site/assets/*` (and any changed `art/`) to the top of the repository and remove the old fingerprinted assets. `SKY_DEBUG=1 python3 build.py` skips minifying.

## Settings kept in the browser (localStorage)

| Key | What |
|---|---|
| `osms-lang` | language (en, ar; af on South African pages) |
| `osms-skin` | screen colours |
| `osms-cal` | the chosen place, sky darkness and tour times (shared by every page) |
| `osms-myloc` | the visitor's own position, if they used "Use my location" |
| `osms-ev` | the calculated events list (rebuilt after a day) |
| `osms-evsave` | saved events |
| `osms-ag` | My night lists and schedules |
| `osms-plan` | Plan a night progress |
| `osms-kids` | kids mode |
| `osms-quiz`, `osms-qzpromo` | quiz settings, quiz banner seen |
| `osms-cart` | constellation art choice (al-Sufi, Western, none) |
| `osms-dome`, `osms-psky` | sky map and Point at the sky layers |
| `osms-cos`, `osms-gpage` | last Cosmology part, last For guides page |
| `osms-wx` | weather forecasts for the 8 most recent places (refreshed after an hour) |
| `osms-tour`, `osms-welcome`, `osms-install`, `osms-icon`, `osms-iconready`, `osms-last` | tour seen, Home seen, install tip, app icon, last page |
