# Sky Guide: function directory

This is a map of the code in `source/src/js/`. All names and line ranges are taken from the actual files (generated with `source/tools/mkfuncdir.py`, then described by hand). Line ranges are approximate once the code changes; re-run the tool to refresh them.

## How the code fits together

The site is **one page and one script**. `source/build.py` joins every file in `source/src/js/` in name order into `assets/app.<hash>.js`, so later files can use anything defined in earlier ones. There are no imports or frameworks. Data is loaded as three more scripts before it: `stories.<hash>.js` (defines `DATA`, `FIGC`, `CHART_ART`), `sky.<hash>.js` (`POS`, `CALD`, `CALP`), and, only when a sky view opens, `pointsky.<hash>.js`.

```
URL hash ──► readHash() ──► state {con, cul, lang} ──► render() ──► #card
   ▲                                                    │
   └──────────── writeHash() ◄── setCulture() / links ◄─┘

render()  ─┬─ constellation or story page: chart (DATA.charts + chartArt), fact tiles (conFacts), culture tabs (conTabs), story text (DATA.lore)
           ├─ Science pages: sciHTML, solarHTML, allDsos, shineHTML, cosHTML …
           ├─ overviews: culHubHTML (Stories), sciHubHTML (Science), astroHubHTML (Tonight)
           └─ tool pages: EVENTS.render, PLAN.render, calHTML, AG.guideHTML (+ SCHED), QUIZ.render, GUIDES.render

Sky positions:  SKY (low precision, charts and Tonight)      EPH (higher precision, events)
Place:          placeObj()  ◄── CAL.st.place  ◄── Sky calendar, Plan a night, EVENTS.openPlace (Use my location)
Home overlay:   WELCOME  (shows EVENTS.homeHTML)
Overlays:       DOME (sky map) ──► PSKY (point at the sky); SEARCH; TOUR; the place picker
Storage:        localStorage keys osms-* (see docs/PROJECT_STRUCTURE.md)
Network:        WX (Open-Meteo), DSO_IMG / COS_PIC (Wikipedia), DSO_SKY (CDS), fbSend (Google Forms); nothing else
Offline:        sw.js caches the page, code and data; events and sky positions are calculated, so they work offline
```

**Modules.** Larger features are modules: a constant holding an immediately run function that keeps its state private and returns a small set of functions, for example `EVENTS = (() => { …; return {render, open, …}; })()`. Other files call those returned functions (`EVENTS.open(id)`). Inside a module, helper functions are private.

**Language.** `state.lang` is `en` or `ar` (and `af` on South African story pages). Every module writes its own text in both languages (`ar ? '…' : '…'` or a `tx(en, ar)` helper); `applyChrome()` translates the page frame. Arabic pages get `dir="rtl"`.

**Events feature.** `EPH` does the astronomy; `EVENTS` turns it into pages. `EVENTS.list()` builds (or reads from the day's cache) the global events; `EVENTS.local(e)` works out what the chosen place sees; the page functions render it. `readHash`/`writeHash` handle `#events` and `#events/<id>`, `render()` calls `EVENTS.render()`, the Home page calls `EVENTS.homeHTML()` and `EVENTS.fillHome()`, the top-bar button `#evhd` and the Tonight overview card call `EVENTS.open()`.

## Important functions and components, by area

### Start-up, routing and navigation

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `init` | `source/src/js/15-render-init.js`:123–146 | Starts the site: settings, hash, navigation, list, first page or Home. | — |
| `render` | `source/src/js/15-render-init.js`:1–118 | Draws the main card for the current `state` (constellation, story, Science, or tool page). | `02-quiz.js`, `04-nav.js`, `04b-welcome.js`, `04e-sky-poems.js`, `04f-back.js`, `04g-figures.js`, `04j-con-page.js`, `07-calendar.js`, `08-science.js`, `09-deep-sky.js`, `09f-cosmo-view.js`, `09g-science-overview.js`, `10d-sky-dome.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12e-events.js`, `14-guides.js` |
| `readHash` | `source/src/js/00-core.js`:72–89 | Reads the URL hash into `state` (constellation, culture or tool page, Cosmology topic, events page and event id). | `04f-back.js`, `15-render-init.js` |
| `writeHash` | `source/src/js/00-core.js`:90–90 | Writes `state` back into the URL hash, syncs the navigation and counts the page view (`STATS.page`). | `04f-back.js`, `12e-events.js`, `14-guides.js`, `15-render-init.js` |
| `setCulture` | `source/src/js/04-nav.js`:164–173 | Switches culture or tool page (Stories culture, Science, Tonight pages including events) and redraws. | `01-tour.js`, `04c-search.js`, `07-calendar.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12e-events.js`, `15-render-init.js` |
| `goSection` | `source/src/js/04-nav.js`:19–24 | Opens a section (Stories, Science, Tonight) at its overview. | `04b-welcome.js` |
| `buildNav` | `source/src/js/04-nav.js`:25–44 | Builds the section tabs (top bar on wide screens, bottom bar on phones), including the Sky map tab. | `15-render-init.js` |
| `subnavHTML` | `source/src/js/04-nav.js`:45–52 | The row of page chips under the top bar for the current section. | — |
| `syncNav` | `source/src/js/04-nav.js`:111–126 | Marks the active section tab and page chip. | `00-core.js` |
| `secOf` | `source/src/js/04-nav.js`:17–17 | Which section (culture, science, astro/Tonight) a page belongs to. | `01-tour.js`, `04c-search.js`, `15-render-init.js` |
| `tabOf` | `source/src/js/04-nav.js`:18–18 | Which page chip is active for a page. | `01-tour.js` |
| `fitHeader` | `source/src/js/04-nav.js`:91–99 | Measures the top bar and switches to compact labels when they do not fit. | — |
| `watchHeader` | `source/src/js/04-nav.js`:102–109 | Re-fits the top bar on resize and when its buttons change. | — |
| `BACK` | `source/src/js/04f-back.js`:8–117 | Floating back button: remembers where you were (scroll, open folds) and names the page you came from (`write`, `sync`, `popped`). | `00-core.js`, `15-render-init.js` |
| `STATS` | `source/src/js/00b-stats.js`:4–26 | Anonymous visitor count with GoatCounter, only on the live site and only when `NAME` is set (`page`, `on`). | `00-core.js`, `04b-welcome.js` |
| `WELCOME` | `source/src/js/04b-welcome.js`:3–105 | The Home page overlay: hero, doors, What's next in the sky, Orion in seven cultures, facts (`show`, `hide`, `first`, `open`, `overlay`). | `01-tour.js`, `04-nav.js`, `04j-con-page.js`, `12e-events.js`, `15-render-init.js` |
| `TOUR` | `source/src/js/01-tour.js`:2–108 | "How to use": step-by-step tour of the interface (`start`, `end`, `note`). | `04b-welcome.js`, `15-render-init.js` |

### Search

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `SEARCH` | `source/src/js/04c-search.js`:3–114 | Site-wide search (top-bar button): pages, constellations, stars, objects, stories, Cosmology topics (`show`, `goTo`, `cosTopic`). | `00-core.js`, `04-nav.js`, `12b-overviews.js` |
| `buildList` | `source/src/js/04-nav.js`:128–152 | Builds the constellation list (with search filter) for the current culture or Science. | `04b-welcome.js`, `04e-sky-poems.js`, `04f-back.js`, `04g-figures.js`, `04j-con-page.js`, `09g-science-overview.js`, `10d-sky-dome.js`, `12b-overviews.js`, `15-render-init.js` |
| `searchLore` | `source/src/js/04-nav.js`:153–159 | Search inside the constellation list: names, stories and star names. | — |
| `markList` | `source/src/js/04-nav.js`:174–180 | Highlights the current constellation in the list. | `15-render-init.js` |

### Constellations, stories and culture

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `hasLore` | `source/src/js/04-nav.js`:160–160 | Whether a constellation has content for a culture (or Science). | `01-tour.js`, `04f-back.js`, `10d-sky-dome.js`, `15-render-init.js` |
| `inList` | `source/src/js/04-nav.js`:162–162 | Whether a constellation appears in the list for a culture. | `12-saved-lists.js` |
| `firstFor` | `source/src/js/04-nav.js`:163–163 | First constellation that has content for a culture. | `04f-back.js`, `15-render-init.js` |
| `conFacts` | `source/src/js/04j-con-page.js`:2–14 | Fact tiles on a constellation page (area, brightest star, distance, star count). | `15-render-init.js` |
| `conTabs` | `source/src/js/04j-con-page.js`:17–23 | Culture tabs on a constellation page (each culture with a story, plus Science). | `15-render-init.js` |
| `sevenSkiesHTML` | `source/src/js/04j-con-page.js`:30–45 | Stories overview: the seven cultures and Orion read seven ways. | `12b-overviews.js` |
| `culHubHTML` | `source/src/js/12b-overviews.js`:4–31 | Stories overview for a culture. | `15-render-init.js` |
| `skyPanel` | `source/src/js/04-nav.js`:221–250 | "In their sky" panel: where a constellation stood in a culture's sky, from `positions.json`. | `12-saved-lists.js`, `15-render-init.js` |
| `gauge` | `source/src/js/04-nav.js`:206–220 | Altitude gauge drawing in the "In their sky" panel. | — |
| `poemHTML` | `source/src/js/04-nav.js`:194–199 | Renders a poem with its verses, translation and meanings. | `12-saved-lists.js`, `15-render-init.js` |
| `poemMeaning` | `source/src/js/04-nav.js`:190–193 | Part-by-part meaning of a poem (from `04d-poem-meaning.js`). | `12-saved-lists.js`, `15-render-init.js` |
| `versHTML` | `source/src/js/04-nav.js`:252–255 | Renders Quran verses with translation. | `12-saved-lists.js`, `15-render-init.js` |
| `poeHTML` | `source/src/js/04e-sky-poems.js`:84–107 | The "Poems and the star calendar" page (Arab sources). | `15-render-init.js` |
| `poeAnwaHTML` | `source/src/js/04e-sky-poems.js`:42–51 | The al-Anwa' star calendar tab. | — |
| `figHTML` | `source/src/js/04g-figures.js`:77–89 | The "Figures across the sky" page. | `15-render-init.js` |
| `chartArt` | `source/src/js/04h-chart-art.js`:6–15 | Adds the constellation drawing (and al-Sufi's figure lines) to a chart SVG. | `15-render-init.js` |
| `chartArtBtns` | `source/src/js/04h-chart-art.js`:21–28 | The art switch under a chart. | `15-render-init.js` |
| `lineNote` | `source/src/js/04h-chart-art.js`:17–20 | Caption text saying which figure the chart lines follow. | `15-render-init.js` |
| `cartMode` | `source/src/js/04h-chart-art.js`:5–15 | Which constellation art is chosen for a culture (al-Sufi, Western, none). | — |
| `srcLinks` | `source/src/js/00-core.js`:95–96 | Turns a story's source line into links for the parts that match known sources. | `04-nav.js`, `04e-sky-poems.js`, `04g-figures.js`, `12-saved-lists.js`, `15-render-init.js` |
| `linkText` | `source/src/js/00-core.js`:97–99 | Links the first mention of each known source in free text. | `07-calendar.js`, `09-deep-sky.js` |

### Astronomy data and science pages

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `SKY` | `source/src/js/05-sky-engine.js`:2–86 | Low-precision sky engine for charts and Tonight: Sun, Moon, planets, alt-az, separations, Moon phases. | `05b-events-engine.js`, `06-visibility.js`, `06b-weather.js`, `07-calendar.js`, `10-stellarium.js`, `10c-point-sky.js`, `10d-sky-dome.js`, `11-plan.js`, `12a-schedule.js`, `12b-overviews.js` |
| `VIS` | `source/src/js/06-visibility.js`:2–123 | Visibility maths: sky brightness (Bortle/SQM), moonlight, limiting magnitude, which star patterns guests can recognise (tour planner). | `07-calendar.js`, `11-plan.js`, `12-saved-lists.js` |
| `sciHubHTML` | `source/src/js/09g-science-overview.js`:8–21 | The Science overview page. | `15-render-init.js` |
| `upTonightHTML` | `source/src/js/09g-science-overview.js`:23–41 | Bright planets up this evening and constellations at their best this month (Science overview). | — |
| `sciHTML` | `source/src/js/09-deep-sky.js`:493–507 | A constellation's Science page. | `11-plan.js`, `12-saved-lists.js`, `15-render-init.js` |
| `starCard` | `source/src/js/08-science.js`:218–244 | A star card on a Science page (distance, light travel time, size, colour, how to see it). | `09-deep-sky.js`, `12-saved-lists.js` |
| `starRadius` | `source/src/js/08-science.js`:125–128 | Star radius from luminosity and temperature. | `02-quiz.js`, `12-saved-lists.js` |
| `visTxt` | `source/src/js/08-science.js`:246–258 | When a constellation is best seen from the chosen place. | `09-deep-sky.js` |
| `solarHTML` | `source/src/js/09-deep-sky.js`:209–227 | The Solar System page. | — |
| `planetHTML` | `source/src/js/09-deep-sky.js`:191–208 | A planet section (Solar System page). | `11-plan.js`, `12-saved-lists.js` |
| `moonsHTML` | `source/src/js/09b-moons.js`:81–95 | Moons of the planets. | `09-deep-sky.js` |
| `shineHTML` | `source/src/js/09-deep-sky.js`:258–303 | The Why stars shine page. | — |
| `allDsos` | `source/src/js/09-deep-sky.js`:229–233 | Every deep-sky object for the Deep sky page, grouped by kind. | `12b-overviews.js`, `12c-offline-pics.js` |
| `dsoSectionHTML` | `source/src/js/09-deep-sky.js`:304–318 | A section of the Deep sky page. | — |
| `dsoCardHTML` | `source/src/js/09-deep-sky.js`:236–248 | A card on the Deep sky page. | — |
| `DSO_LAZY` | `source/src/js/09-deep-sky.js`:320–333 | Fills deep-sky lists only when opened (speed). | `04f-back.js` |
| `DSO_IMG` | `source/src/js/09-deep-sky.js`:414–491 | Loads object pictures (Wikipedia, Webb, sky survey) when visible. | `15-render-init.js` |
| `DSO_SKY` | `source/src/js/09-deep-sky.js`:235–248 | Sky-survey cut-out address for an object (CDS hips2fits). | — |
| `cosHTML` | `source/src/js/09f-cosmo-view.js`:174–199 | The Cosmology page. | `09-deep-sky.js` |
| `COS_PIC` | `source/src/js/09h-cosmo-pics.js`:33–71 | Pictures for Cosmology topics. | `09f-cosmo-view.js` |
| `cosGlossaryHTML` | `source/src/js/09j-cosmo-glossary.js`:46–50 | Cosmology glossary. | `09f-cosmo-view.js` |
| `cosKid` | `source/src/js/09k-cosmo-kids.js`:114–114 | Kids version of Cosmology. | `09f-cosmo-view.js` |
| `kidHd` | `source/src/js/08-science.js`:154–161 | Shows or hides the For kids button in the top bar. | — |
| `kidBtn` | `source/src/js/08-science.js`:153–153 | Marker that shows the For kids button on pages that have a kids version. | `02-quiz.js`, `11-plan.js`, `15-render-init.js` |
| `swHref` | `source/src/js/10-stellarium.js`:16–28 | Stellarium Web link for the place and time. | — |
| `swBtn` | `source/src/js/10-stellarium.js`:39–45 | The Stellarium Web button. | `07-calendar.js`, `08-science.js`, `09-deep-sky.js`, `11-plan.js`, `15-render-init.js` |

### Sky map and Point at the sky

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `DOME` | `source/src/js/10d-sky-dome.js`:4–225 | Sky map: the whole sky above the place as a round map; zoom, drag after zooming, search, layers, time of night (`open`, `close`, `isOpen`). | `04b-welcome.js` |
| `PSKY` | `source/src/js/10c-point-sky.js`:6–675 | Point at the sky: live view following the phone's compass and tilt, or drag; stars, lines, names, art, planets, targets (`open`, `close`, `btn`, `mini`, `coords`, `data`). | `08-science.js`, `09-deep-sky.js`, `10d-sky-dome.js`, `12a-schedule.js`, `15-render-init.js` |

### Location (the shared place)

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `placeObj` | `source/src/js/07-calendar.js`:32–32 | The chosen place (shared by every page): name, lat, lon, UTC offset, sky darkness. | `08-science.js`, `09g-science-overview.js`, `10-stellarium.js`, `10c-point-sky.js`, `10d-sky-dome.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12e-events.js` |
| `calInit` | `source/src/js/07-calendar.js`:20–30 | Sets up the Sky calendar state and loads saved settings, including the shared place. | `09g-science-overview.js`, `11-plan.js`, `12-saved-lists.js`, `12b-overviews.js`, `12e-events.js` |
| `calSave` | `source/src/js/07-calendar.js`:31–31 | Saves the Sky calendar settings (place, darkness, tour times). | `11-plan.js`, `12e-events.js` |

### Sky calendar, Tonight and tour planner

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `calHTML` | `source/src/js/07-calendar.js`:97–181 | The Sky calendar page. | `15-render-init.js` |
| `calBind` | `source/src/js/07-calendar.js`:182–197 | Wires the Sky calendar controls. | `15-render-init.js` |
| `calEvents` | `source/src/js/07-calendar.js`:72–89 | Key planet dates in the next 12 months for the Sky calendar. | — |
| `sunEvents` | `source/src/js/07-calendar.js`:46–59 | Sunset, sunrise and twilight times for a date and place. | `06b-weather.js`, `11-plan.js` |
| `planetInfo` | `source/src/js/07-calendar.js`:60–71 | Where a planet is on a date (evening, morning, all night, too close to the Sun). | `09g-science-overview.js`, `11-plan.js` |
| `moonIcon` | `source/src/js/07-calendar.js`:90–96 | Moon phase drawing. | `11-plan.js`, `12b-overviews.js` |
| `tourHTML` | `source/src/js/07-calendar.js`:218–246 | The tour planner: which star patterns guests can recognise tonight. | — |
| `tourRow` | `source/src/js/07-calendar.js`:202–217 | One row of the tour planner table. | `12-saved-lists.js` |
| `astroHubHTML` | `source/src/js/12b-overviews.js`:61–81 | The Tonight overview page (with the What's next card). | `15-render-init.js` |
| `tonightHTML` | `source/src/js/12b-overviews.js`:84–134 | Tonight's headline, darkness, altitude chart and objects. | — |
| `tonightMoreHTML` | `source/src/js/12b-overviews.js`:35–60 | More of tonight: brightest stars, objects, Moon. | — |
| `conAt` | `source/src/js/07-calendar.js`:33–37 | Which constellation contains a sky position (from the calendar grid). | `11-plan.js` |
| `fmtD` | `source/src/js/07-calendar.js`:40–44 | Formats a date in English or Arabic (cached formatters). | `06b-weather.js`, `10d-sky-dome.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12e-events.js` |
| `dirOf` | `source/src/js/07-calendar.js`:18–18 | Compass direction name for an azimuth. | `12a-schedule.js`, `12e-events.js` |

### Planner, My night, schedule and exports

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `PLAN` | `source/src/js/11-plan.js`:2–267 | Plan a night: place and night, then pick what is up, one by one, then add to My night (`render`, `list`). | `12-saved-lists.js`, `15-render-init.js` |
| `AG` | `source/src/js/12-saved-lists.js`:2–355 | My night lists: save items from anywhere, several lists, details, notes, share, paste (`btn`, `active`, `info`, `save`, `guideHTML`, `bindGuide`, `navBar`, …). | `07-calendar.js`, `08-science.js`, `09-deep-sky.js`, `09f-cosmo-view.js`, `09g-science-overview.js`, `11-plan.js`, `12a-schedule.js`, `12b-overviews.js`, `15-render-init.js` |
| `SCHED` | `source/src/js/12a-schedule.js`:6–530 | Observing schedule from a list: stops, times, notes; downloads as PDF, PNG or CSV; guide mode (`tabs`, `html`, `bind`, `guide`, `openSchedule`, `_make`). | `11-plan.js`, `12-saved-lists.js`, `12b-overviews.js` |
| `SHARE` | `source/src/js/12d-share.js`:3–17 | Share links: phone share sheet, or copy (`go`, `btn`). | `09f-cosmo-view.js`, `12-saved-lists.js`, `15-render-init.js` |

### Quiz and For guides

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `QUIZ` | `source/src/js/02-quiz.js`:2–296 | The quiz page: settings, questions of 12 kinds, scoring (`render`). | `15-render-init.js` |
| `GUIDES` | `source/src/js/14-guides.js`:2–577 | For guides pages: communication, equipment, telescopes and mounts, light pollution (`render`, `page`). | `00-core.js`, `13-feedback.js`, `15-render-init.js` |

### Language and translation

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `applyChrome` | `source/src/js/04-nav.js`:71–87 | Applies the language to the page frame: top bar, labels, settings, list, header buttons. | `15-render-init.js` |
| `culLbl` | `source/src/js/00-core.js`:43–43 | Name of a culture in the current language. | `04j-con-page.js`, `11-plan.js`, `15-render-init.js` |
| `cname` | `source/src/js/00-core.js`:37–37 | English name of a culture or tool page id (for labels). | `04-nav.js`, `04f-back.js`, `04j-con-page.js`, `12-saved-lists.js`, `12b-overviews.js`, `13-feedback.js`, `15-render-init.js` |
| `regionName` | `source/src/js/04-nav.js`:70–70 | Name of a list region (northern sky, zodiac…) in the current language. | — |
| `planetName` | `source/src/js/08-science.js`:130–130 | Planet name in the current language. | — |

### Settings, install and offline

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `applySkin` | `source/src/js/15-render-init.js`:120–122 | Applies the screen colours (Automatic, Light, Dark, Black, Sepia, Night red). | — |
| `APP` | `source/src/js/03-install.js`:3–116 | Installable app: registers the offline helper, Android install button, iPhone tip, app icon picker (`toast`, `iosTip`, `standalone`, `pick`). | `10-stellarium.js`, `12d-share.js`, `15-render-init.js` |
| `PICSAVE` | `source/src/js/12c-offline-pics.js`:3–99 | Save pictures for offline (Settings). | `04-nav.js` |

### API integrations

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `WX` | `source/src/js/06b-weather.js`:4–124 | Weather forecast from Open-Meteo, cached; draws the forecast box (`box`, `get`). | `07-calendar.js`, `11-plan.js`, `12b-overviews.js`, `12e-events.js` |
| `fbSend` | `source/src/js/13-feedback.js`:36–54 | Sends feedback to the Google Form. | — |
| `fbRender` | `source/src/js/13-feedback.js`:20–35 | Draws the feedback form. | `00-core.js`, `15-render-init.js` |
| `wmFile` | `source/src/js/00-core.js`:67–71 | Direct Wikimedia Commons addresses (thumbnails and original) for a file name. | `09-deep-sky.js`, `09h-cosmo-pics.js`, `12c-offline-pics.js` |
| `wmStd` | `source/src/js/00-core.js`:46–46 | Rounds a Wikimedia thumbnail width up to one Wikimedia serves. | `09-deep-sky.js`, `09h-cosmo-pics.js`, `12c-offline-pics.js` |

### Reusable helpers

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `esc` | `source/src/js/00-core.js`:100–100 | Escapes text for safe use in HTML. | `02-quiz.js`, `04-nav.js`, `04c-search.js`, `04e-sky-poems.js`, `04g-figures.js`, `04j-con-page.js`, `06b-weather.js`, `07-calendar.js`, `08-science.js`, `09-deep-sky.js`, `09b-moons.js`, `09f-cosmo-view.js`, `09g-science-overview.js`, `09h-cosmo-pics.js`, `09j-cosmo-glossary.js`, `10-stellarium.js`, `10c-point-sky.js`, `10d-sky-dome.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12c-offline-pics.js`, `12d-share.js`, `12e-events.js`, `13-feedback.js`, `14-guides.js`, `15-render-init.js` |
| `onPicked` | `source/src/js/00-core.js`:104–109 | Date/time inputs: keeps each value at once and redraws only when the picker closes (iPhone-friendly). | `07-calendar.js`, `11-plan.js`, `12a-schedule.js` |
| `srcA` | `source/src/js/00-core.js`:93–93 | A link to a source that opens in a new tab. | — |
| `factTable` | `source/src/js/09-deep-sky.js`:190–190 | A two-column table of facts in the current language. | — |
| `plainText` | `source/src/js/12b-overviews.js`:2–2 | Strips HTML tags. | `04c-search.js` |
| `cutText` | `source/src/js/12b-overviews.js`:3–3 | Shortens text at a word boundary. | — |

### Event calculation functions (`EPH`, `source/src/js/05b-events-engine.js`)

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `EPH` | `source/src/js/05b-events-engine.js`:7–309 | Events engine (higher precision): Sun and Moon (Meeus), planets (JPL), eclipses with local circumstances, oppositions, conjunctions, elongations, transits, supermoons, Moon approaches and occultations, meteor showers (IMO), rise/set crossings. | `12e-events.js` |
| `EPH.norm` | `source/src/js/05b-events-engine.js`:10–10 | Angle to 0–360°. | inside `EPH` |
| `EPH.jdUT` | `source/src/js/05b-events-engine.js`:11–11 | Julian day from a time. | inside `EPH` |
| `EPH.sunEcl` | `source/src/js/05b-events-engine.js`:14–19 | Sun's apparent ecliptic longitude and distance (Meeus ch. 25). | inside `EPH` |
| `EPH.moonEcl` | `source/src/js/05b-events-engine.js`:32–44 | Moon's ecliptic longitude, latitude and distance (Meeus ch. 47, main terms). | inside `EPH` |
| `EPH.helio` | `source/src/js/05b-events-engine.js`:55–62 | Heliocentric position of a planet from JPL elements. | inside `EPH` |
| `EPH.planetEcl` | `source/src/js/05b-events-engine.js`:63–73 | Geocentric ecliptic position, distance and magnitude of a planet (light-time corrected). | inside `EPH` |
| `EPH.eclEq` | `source/src/js/05b-events-engine.js`:75–79 | Ecliptic to equatorial coordinates. | inside `EPH` |
| `EPH.gmst` | `source/src/js/05b-events-engine.js`:80–80 | Greenwich sidereal time. | inside `EPH` |
| `EPH.altaz` | `source/src/js/05b-events-engine.js`:81–86 | Altitude and azimuth of a position for a place and time. | `12e-events.js` |
| `EPH.topo` | `source/src/js/05b-events-engine.js`:88–95 | Topocentric (seen from the place) position of the Moon, correcting parallax (Meeus ch. 40). | inside `EPH` |
| `EPH.sep` | `source/src/js/05b-events-engine.js`:96–96 | Angular separation of two positions. | inside `EPH` |
| `EPH.vec` | `source/src/js/05b-events-engine.js`:97–97 | Ecliptic position as a vector (km). | inside `EPH` |
| `EPH.cross` | `source/src/js/05b-events-engine.js`:98–98 | Vector cross product. | inside `EPH` |
| `EPH.sunEq` | `source/src/js/05b-events-engine.js`:99–100 | Sun in RA/Dec. | `12e-events.js` |
| `EPH.moonEq` | `source/src/js/05b-events-engine.js`:100–101 | Moon in RA/Dec. | `12e-events.js` |
| `EPH.planetEq` | `source/src/js/05b-events-engine.js`:101–102 | Planet in RA/Dec with magnitude. | `12e-events.js` |
| `EPH.elong` | `source/src/js/05b-events-engine.js`:103–103 | Moon's elongation from the Sun. | inside `EPH` |
| `EPH.illum` | `source/src/js/05b-events-engine.js`:104–105 | Moon's illuminated fraction. | inside `EPH` |
| `EPH.bisect` | `source/src/js/05b-events-engine.js`:106–106 | Root finder. | inside `EPH` |
| `EPH.wrap` | `source/src/js/05b-events-engine.js`:107–108 | Angle to −180…180°. | inside `EPH` |
| `EPH.phases` | `source/src/js/05b-events-engine.js`:109–116 | New Moon, quarters and full Moon times in a window. | `12e-events.js` |
| `EPH.solarGeom` | `source/src/js/05b-events-engine.js`:118–118 | Distance of the Moon's shadow axis from Earth's centre, and umbra/penumbra radii. | inside `EPH` |
| `EPH.lunarGeom` | `source/src/js/05b-events-engine.js`:125–125 | Moon's distance from the axis of Earth's shadow, and the shadow radii (2% enlargement). | inside `EPH` |
| `EPH.minimize` | `source/src/js/05b-events-engine.js`:131–131 | Minimum finder (ternary search). | inside `EPH` |
| `EPH.eclipses` | `source/src/js/05b-events-engine.js`:132–159 | All solar and lunar eclipses in a window: type, time of greatest eclipse, gamma, magnitudes, lunar contact times. | `12e-events.js` |
| `EPH.solarLocal` | `source/src/js/05b-events-engine.js`:161–183 | A solar eclipse from a place: visible or not, total/annular/partial, start, maximum, end, obscuration, Sun height, totality length. | `12e-events.js` |
| `EPH.lunarLocal` | `source/src/js/05b-events-engine.js`:184–191 | A lunar eclipse from a place: Moon height at each contact; whole, part (at moonrise/set) or not visible. | `12e-events.js` |
| `EPH.planetEvents` | `source/src/js/05b-events-engine.js`:194–229 | Oppositions, greatest elongations, planet–planet conjunctions under 2°, transits of Mercury and Venus. | `12e-events.js` |
| `EPH.moonApproaches` | `source/src/js/05b-events-engine.js`:232–244 | Moon passing within 2.5° of a bright planet or star. | `12e-events.js` |
| `EPH.moonLocal` | `source/src/js/05b-events-engine.js`:246–254 | A Moon approach from a place: closest topocentric distance, occultation or not, Moon and Sun heights. | `12e-events.js` |
| `EPH.supermoons` | `source/src/js/05b-events-engine.js`:256–258 | Full Moons closer than 360,000 km. | `12e-events.js` |
| `EPH.solarLonTime` | `source/src/js/05b-events-engine.js`:271–271 | Time when the Sun reaches a solar longitude (meteor shower peaks). | inside `EPH` |
| `EPH.showers` | `source/src/js/05b-events-engine.js`:277–284 | Peaks of the 10 IMO showers in a window, with Moon illumination. | `12e-events.js` |
| `EPH.showerLocal` | `source/src/js/05b-events-engine.js`:286–294 | Best hour, radiant height and Moon for a shower from a place. | `12e-events.js` |
| `EPH.crossings` | `source/src/js/05b-events-engine.js`:296–296 | Times a body crosses an altitude (rise, set, twilight) within 24 h. | `12e-events.js` |

### Event retrieval, location, calendar and storage (`EVENTS`, `source/src/js/12e-events.js`)

| Function / Component | File Location | Purpose | Called From |
|---|---|---|---|
| `EVENTS` | `source/src/js/12e-events.js`:5–456 | What's next in the sky: builds and caches the events, works out what the chosen place sees, renders Home section, events page (list, month, year), event page, place picker, saved events, .ics. | `00-core.js`, `04-nav.js`, `04b-welcome.js`, `04c-search.js`, `04f-back.js`, `15-render-init.js` |
| `EVENTS.ar` | `source/src/js/12e-events.js`:7–7 | Is the page in Arabic. | inside `EVENTS` |
| `EVENTS.addMyLoc` | `source/src/js/12e-events.js`:13–18 | Adds the visitor's own position to the place list as "My location". | inside `EVENTS` |
| `EVENTS.place` | `source/src/js/12e-events.js`:19–20 | The chosen place with its display name. | inside `EVENTS` |
| `EVENTS.tzLbl` | `source/src/js/12e-events.js`:20–21 | UTC offset label (UTC+2, UTC+5:30). | inside `EVENTS` |
| `EVENTS.loc` | `source/src/js/12e-events.js`:22–22 | Formats a time in the place's own time. | inside `EVENTS` |
| `EVENTS.fDate` | `source/src/js/12e-events.js`:23–23 | Date in the place's time. | inside `EVENTS` |
| `EVENTS.fDay` | `source/src/js/12e-events.js`:24–24 | Day and month. | inside `EVENTS` |
| `EVENTS.fTime` | `source/src/js/12e-events.js`:25–25 | Time hh:mm. | inside `EVENTS` |
| `EVENTS.fDT` | `source/src/js/12e-events.js`:26–26 | Date and time. | inside `EVENTS` |
| `EVENTS.localMidnight` | `source/src/js/12e-events.js`:27–28 | Start of the local day. | inside `EVENTS` |
| `EVENTS.dayKey` | `source/src/js/12e-events.js`:28–28 | Local date as YYYY-MM-DD (calendar). | inside `EVENTS` |
| `EVENTS.compass` | `source/src/js/12e-events.js`:29–29 | Compass direction name. | inside `EVENTS` |
| `EVENTS.pn` | `source/src/js/12e-events.js`:33–33 | Planet name. | inside `EVENTS` |
| `EVENTS.bodyName` | `source/src/js/12e-events.js`:35–35 | Planet or star name. | inside `EVENTS` |
| `EVENTS.svg` | `source/src/js/12e-events.js`:48–48 | An icon. | inside `EVENTS` |
| `EVENTS.kindIc` | `source/src/js/12e-events.js`:49–49 | Icon for an event kind. | inside `EVENTS` |
| `EVENTS.idOf` | `source/src/js/12e-events.js`:54–54 | Stable event id from kind, body and UTC date. | inside `EVENTS` |
| `EVENTS.build` | `source/src/js/12e-events.js`:57–73 | Calculates all events (each category separately) and caches them. | inside `EVENTS` |
| `EVENTS.failNote` | `source/src/js/12e-events.js`:74–74 | Message naming categories that failed. | inside `EVENTS` |
| `EVENTS.SH` | `source/src/js/12e-events.js`:75–75 | A meteor shower's data. | inside `EVENTS` |
| `EVENTS.list` | `source/src/js/12e-events.js`:76–81 | The events list: from the day's cache, or built. | inside `EVENTS` |
| `EVENTS.ready` | `source/src/js/12e-events.js`:85–86 | Builds the list after the page has drawn (idle time). | inside `EVENTS` |
| `EVENTS.upcoming` | `source/src/js/12e-events.js`:86–86 | Events from 6 hours ago onwards (not past). | inside `EVENTS` |
| `EVENTS.byId` | `source/src/js/12e-events.js`:87–87 | Finds an event by id. | `04f-back.js` |
| `EVENTS.local` | `source/src/js/12e-events.js`:91–119 | What the chosen place sees of an event (status, times, direction), cached per place. | inside `EVENTS` |
| `EVENTS.title` | `source/src/js/12e-events.js`:122–137 | Event name in the current language. | `04f-back.js` |
| `EVENTS.localLine` | `source/src/js/12e-events.js`:138–157 | One line on the event from the chosen place. | inside `EVENTS` |
| `EVENTS.globalLine` | `source/src/js/12e-events.js`:158–172 | One line on the event worldwide. | inside `EVENTS` |
| `EVENTS.visTag` | `source/src/js/12e-events.js`:173–177 | Visible / partly / not visible tag. | inside `EVENTS` |
| `EVENTS.nextMajor` | `source/src/js/12e-events.js`:174–177 | The next important event visible here, and a sooner one not visible here. | inside `EVENTS` |
| `EVENTS.whereSeen` | `source/src/js/12e-events.js`:179–191 | Sample cities where an eclipse can be seen, each calculated. | inside `EVENTS` |
| `EVENTS.art` | `source/src/js/12e-events.js`:194–218 | Picture drawn from the calculation (eclipse discs, shower, planets…). | inside `EVENTS` |
| `EVENTS.cd` | `source/src/js/12e-events.js`:221–221 | Countdown digits. | inside `EVENTS` |
| `EVENTS.cdBox` | `source/src/js/12e-events.js`:223–223 | Countdown element (updated every second). | inside `EVENTS` |
| `EVENTS.note` | `source/src/js/12e-events.js`:225–225 | "Calculated on this device" line with time, place and Change place. | inside `EVENTS` |
| `EVENTS.card` | `source/src/js/12e-events.js`:226–226 | Event card (Home). | inside `EVENTS` |
| `EVENTS.row` | `source/src/js/12e-events.js`:228–232 | Event row (lists). | inside `EVENTS` |
| `EVENTS.saveStore` | `source/src/js/12e-events.js`:236–237 | Saves the saved-events list. | inside `EVENTS` |
| `EVENTS.toggleSave` | `source/src/js/12e-events.js`:237–238 | Saves or unsaves an event. | inside `EVENTS` |
| `EVENTS.ics` | `source/src/js/12e-events.js`:240–248 | Makes an .ics calendar file (share sheet or download). | inside `EVENTS` |
| `EVENTS.openPlace` | `source/src/js/12e-events.js`:251–279 | Place picker: Use my location, or search 224 cities. | inside `EVENTS` |
| `EVENTS.setPlace` | `source/src/js/12e-events.js`:280–280 | Sets the shared place and redraws. | inside `EVENTS` |
| `EVENTS.rerender` | `source/src/js/12e-events.js`:281–281 | Redraws Home or the current page. | inside `EVENTS` |
| `EVENTS.homeInner` | `source/src/js/12e-events.js`:284–292 | Home section content. | inside `EVENTS` |
| `EVENTS.homeHTML` | `source/src/js/12e-events.js`:293–293 | Home section "What's next in the sky?". | `04b-welcome.js` |
| `EVENTS.fillHome` | `source/src/js/12e-events.js`:294–295 | Fills the Home section when the list is ready. | `04b-welcome.js` |
| `EVENTS.pageHTML` | `source/src/js/12e-events.js`:298–323 | The events page: head, next event, filters, list. | inside `EVENTS` |
| `EVENTS.calHTMLev` | `source/src/js/12e-events.js`:324–345 | Month and year views. | inside `EVENTS` |
| `EVENTS.sourcesHTML` | `source/src/js/12e-events.js`:346–346 | Where these dates come from. | inside `EVENTS` |
| `EVENTS.qa` | `source/src/js/12e-events.js`:354–407 | Event page questions (what, why, where, best time and direction, look, equipment, tips, science, sources). | inside `EVENTS` |
| `EVENTS.showerChart` | `source/src/js/12e-events.js`:408–414 | Radiant height through the night. | inside `EVENTS` |
| `EVENTS.detailHTML` | `source/src/js/12e-events.js`:415–430 | One event's page. | inside `EVENTS` |
| `EVENTS.renderPage` | `source/src/js/12e-events.js`:433–436 | Draws the events page or event page in the card. | inside `EVENTS` |
| `EVENTS.open` | `source/src/js/12e-events.js`:438–438 | Opens the events page or one event (and leaves Home). | `04-nav.js`, `04c-search.js` |

## Appendix: every top-level function and module

Generated by `source/tools/mkfuncdir.py`. Line ranges are for the source files in `source/src/js/`.


**`source/src/js/00-core.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `cname` | 37–37 | English name of a culture or tool page id (for labels). | `04-nav.js`, `04f-back.js`, `04j-con-page.js`, `12-saved-lists.js`, `12b-overviews.js`, `13-feedback.js`, `15-render-init.js` |
| `culLbl` | 43–43 | Name of a culture in the current language. | `04j-con-page.js`, `11-plan.js`, `15-render-init.js` |
| `wmStd` | 46–46 | Rounds a Wikimedia thumbnail width up to one Wikimedia serves. | `09-deep-sky.js`, `09h-cosmo-pics.js`, `12c-offline-pics.js` |
| `md5` | 49–66 | MD5 hash, used to build direct Wikimedia Commons file addresses. | — |
| `wmFile` | 67–71 | Direct Wikimedia Commons addresses (thumbnails and original) for a file name. | `09-deep-sky.js`, `09h-cosmo-pics.js`, `12c-offline-pics.js` |
| `readHash` | 72–89 | Reads the URL hash into `state` (constellation, culture or tool page, Cosmology topic, events page and event id). | `04f-back.js`, `15-render-init.js` |
| `writeHash` | 90–90 | Writes `state` back into the URL hash, syncs the navigation and counts the page view (`STATS.page`). | `04f-back.js`, `12e-events.js`, `14-guides.js`, `15-render-init.js` |
| `srcA` | 93–93 | A link to a source that opens in a new tab. | — |
| `srcLinks` | 95–96 | Turns a story's source line into links for the parts that match known sources. | `04-nav.js`, `04e-sky-poems.js`, `04g-figures.js`, `12-saved-lists.js`, `15-render-init.js` |
| `linkText` | 97–99 | Links the first mention of each known source in free text. | `07-calendar.js`, `09-deep-sky.js` |
| `esc` | 100–100 | Escapes text for safe use in HTML. | `02-quiz.js`, `04-nav.js`, `04c-search.js`, `04e-sky-poems.js`, `04g-figures.js`, `04j-con-page.js`, `06b-weather.js`, `07-calendar.js`, `08-science.js`, `09-deep-sky.js`, `09b-moons.js`, `09f-cosmo-view.js`, `09g-science-overview.js`, `09h-cosmo-pics.js`, `09j-cosmo-glossary.js`, `10-stellarium.js`, `10c-point-sky.js`, `10d-sky-dome.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12c-offline-pics.js`, `12d-share.js`, `12e-events.js`, `13-feedback.js`, `14-guides.js`, `15-render-init.js` |
| `onPicked` | 104–109 | Date/time inputs: keeps each value at once and redraws only when the picker closes (iPhone-friendly). | `07-calendar.js`, `11-plan.js`, `12a-schedule.js` |

**`source/src/js/00b-stats.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `STATS` | 4–26 | Anonymous visitor count with GoatCounter, only on the live site and only when `NAME` is set (`page`, `on`). | `00-core.js`, `04b-welcome.js` |
| `STATS.page` | — | Counts one page view (`/` for Home, `/Ori-arab`, `/events/<id>`); skips repeats and pages under the open Home page. | `00-core.js`, `04b-welcome.js` |

**`source/src/js/01-tour.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `TOUR` | 2–108 | "How to use": step-by-step tour of the interface (`start`, `end`, `note`). | `04b-welcome.js`, `15-render-init.js` |

**`source/src/js/02-quiz.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `QUIZ` | 2–296 | The quiz page: settings, questions of 12 kinds, scoring (`render`). | `15-render-init.js` |

**`source/src/js/03-install.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `APP` | 3–116 | Installable app: registers the offline helper, Android install button, iPhone tip, app icon picker (`toast`, `iosTip`, `standalone`, `pick`). | `10-stellarium.js`, `12d-share.js`, `15-render-init.js` |

**`source/src/js/04-nav.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `secOf` | 17–17 | Which section (culture, science, astro/Tonight) a page belongs to. | `01-tour.js`, `04c-search.js`, `15-render-init.js` |
| `tabOf` | 18–18 | Which page chip is active for a page. | `01-tour.js` |
| `goSection` | 19–24 | Opens a section (Stories, Science, Tonight) at its overview. | `04b-welcome.js` |
| `buildNav` | 25–44 | Builds the section tabs (top bar on wide screens, bottom bar on phones), including the Sky map tab. | `15-render-init.js` |
| `subnavHTML` | 45–52 | The row of page chips under the top bar for the current section. | — |
| `qzPromo` | 53–63 | Shows the quiz banner the first time. | — |
| `regionName` | 70–70 | Name of a list region (northern sky, zodiac…) in the current language. | — |
| `applyChrome` | 71–87 | Applies the language to the page frame: top bar, labels, settings, list, header buttons. | `15-render-init.js` |
| `fitHeader` | 91–99 | Measures the top bar and switches to compact labels when they do not fit. | — |
| `fitSoon` | 101–109 | Schedules `fitHeader` after fonts and layout settle. | — |
| `watchHeader` | 102–109 | Re-fits the top bar on resize and when its buttons change. | — |
| `syncNav` | 111–126 | Marks the active section tab and page chip. | `00-core.js` |
| `buildList` | 128–152 | Builds the constellation list (with search filter) for the current culture or Science. | `04b-welcome.js`, `04e-sky-poems.js`, `04f-back.js`, `04g-figures.js`, `04j-con-page.js`, `09g-science-overview.js`, `10d-sky-dome.js`, `12b-overviews.js`, `15-render-init.js` |
| `searchLore` | 153–159 | Search inside the constellation list: names, stories and star names. | — |
| `hasLore` | 160–160 | Whether a constellation has content for a culture (or Science). | `01-tour.js`, `04f-back.js`, `10d-sky-dome.js`, `15-render-init.js` |
| `inList` | 162–162 | Whether a constellation appears in the list for a culture. | `12-saved-lists.js` |
| `firstFor` | 163–163 | First constellation that has content for a culture. | `04f-back.js`, `15-render-init.js` |
| `setCulture` | 164–173 | Switches culture or tool page (Stories culture, Science, Tonight pages including events) and redraws. | `01-tour.js`, `04c-search.js`, `07-calendar.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12e-events.js`, `15-render-init.js` |
| `markList` | 174–180 | Highlights the current constellation in the list. | `15-render-init.js` |
| `poemFold` | 183–188 | A folding block for a long poem. | `12-saved-lists.js`, `15-render-init.js` |
| `poemMeaning` | 190–193 | Part-by-part meaning of a poem (from `04d-poem-meaning.js`). | `12-saved-lists.js`, `15-render-init.js` |
| `poemHTML` | 194–199 | Renders a poem with its verses, translation and meanings. | `12-saved-lists.js`, `15-render-init.js` |
| `gauge` | 206–220 | Altitude gauge drawing in the "In their sky" panel. | — |
| `skyPanel` | 221–250 | "In their sky" panel: where a constellation stood in a culture's sky, from `positions.json`. | `12-saved-lists.js`, `15-render-init.js` |
| `versHTML` | 252–255 | Renders Quran verses with translation. | `12-saved-lists.js`, `15-render-init.js` |

**`source/src/js/04b-welcome.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `WELCOME` | 3–105 | The Home page overlay: hero, doors, What's next in the sky, Orion in seven cultures, facts (`show`, `hide`, `first`, `open`, `overlay`). | `01-tour.js`, `04-nav.js`, `04j-con-page.js`, `12e-events.js`, `15-render-init.js` |

**`source/src/js/04c-search.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `SEARCH` | 3–114 | Site-wide search (top-bar button): pages, constellations, stars, objects, stories, Cosmology topics (`show`, `goTo`, `cosTopic`). | `00-core.js`, `04-nav.js`, `12b-overviews.js` |

**`source/src/js/04e-sky-poems.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `poeDay` | 7–7 | A calendar date ("13 Feb") as a day of a plain year. | — |
| `poeNow` | 8–11 | Which al-Anwa' items are current today. | — |
| `poeBayt` | 12–17 | Formats a verse line (two halves). | — |
| `poeLink` | 18–22 | A link from a poem to its constellation. | — |
| `poeParts` | 24–28 | Part-by-part meaning of a verse: each phrase with what it says. | — |
| `poePoemItem` | 29–32 | One poem in the poems list, with its meaning. | `04g-figures.js` |
| `poeCalRow` | 34–41 | One folded row of the al-Anwa' calendar (number, name, date). | — |
| `poeAnwaHTML` | 42–51 | The al-Anwa' star calendar tab. | — |
| `poePic` | 62–62 | Icon or small chart for a poem or station. | — |
| `poeIndex` | 63–83 | Index of poem groups. | — |
| `poeHTML` | 84–107 | The "Poems and the star calendar" page (Arab sources). | `15-render-init.js` |
| `poeConLinks` | 109–119 | Links from poems to constellation pages. | `15-render-init.js` |

**`source/src/js/04f-back.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `BACK` | 8–117 | Floating back button: remembers where you were (scroll, open folds) and names the page you came from (`write`, `sync`, `popped`). | `00-core.js`, `15-render-init.js` |

**`source/src/js/04g-figures.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `figPoeItem` | 6–6 | Finds a poem item referenced by a figure. | — |
| `figChart` | 7–21 | Chart of a figure that spans several constellations. | `04e-sky-poems.js` |
| `figMonths` | 22–31 | Months a figure can be seen, as text. | — |
| `figSection` | 32–57 | One figure section on the Figures page. | — |
| `figMonthsOk` | 59–63 | Months each figure can be seen whole at 9 pm. | — |
| `figIndex` | 65–76 | Index of the figures. | — |
| `figHTML` | 77–89 | The "Figures across the sky" page. | `15-render-init.js` |
| `figConLinks` | 91–95 | Links from figures to constellation pages. | `15-render-init.js` |

**`source/src/js/04h-chart-art.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `cartMode` | 5–15 | Which constellation art is chosen for a culture (al-Sufi, Western, none). | — |
| `chartArt` | 6–15 | Adds the constellation drawing (and al-Sufi's figure lines) to a chart SVG. | `15-render-init.js` |
| `lineNote` | 17–20 | Caption text saying which figure the chart lines follow. | `15-render-init.js` |
| `chartArtBtns` | 21–28 | The art switch under a chart. | `15-render-init.js` |

**`source/src/js/04j-con-page.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `conFacts` | 2–14 | Fact tiles on a constellation page (area, brightest star, distance, star count). | `15-render-init.js` |
| `ordinal` | 15–15 | English ordinal (1st, 2nd…). | — |
| `conTabs` | 17–23 | Culture tabs on a constellation page (each culture with a story, plus Science). | `15-render-init.js` |
| `sevenSkiesHTML` | 30–45 | Stories overview: the seven cultures and Orion read seven ways. | `12b-overviews.js` |

**`source/src/js/05-sky-engine.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `SKY` | 2–86 | Low-precision sky engine for charts and Tonight: Sun, Moon, planets, alt-az, separations, Moon phases. | `05b-events-engine.js`, `06-visibility.js`, `06b-weather.js`, `07-calendar.js`, `10-stellarium.js`, `10c-point-sky.js`, `10d-sky-dome.js`, `11-plan.js`, `12a-schedule.js`, `12b-overviews.js` |

**`source/src/js/05b-events-engine.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `EPH` | 7–309 | Events engine (higher precision): Sun and Moon (Meeus), planets (JPL), eclipses with local circumstances, oppositions, conjunctions, elongations, transits, supermoons, Moon approaches and occultations, meteor showers (IMO), rise/set crossings. | `12e-events.js` |

**`source/src/js/06-visibility.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `VIS` | 2–123 | Visibility maths: sky brightness (Bortle/SQM), moonlight, limiting magnitude, which star patterns guests can recognise (tour planner). | `07-calendar.js`, `11-plan.js`, `12-saved-lists.js` |

**`source/src/js/06b-weather.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `WX` | 4–124 | Weather forecast from Open-Meteo, cached; draws the forecast box (`box`, `get`). | `07-calendar.js`, `11-plan.js`, `12b-overviews.js`, `12e-events.js` |

**`source/src/js/07-calendar.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `dirOf` | 18–18 | Compass direction name for an azimuth. | `12a-schedule.js`, `12e-events.js` |
| `calInit` | 20–30 | Sets up the Sky calendar state and loads saved settings, including the shared place. | `09g-science-overview.js`, `11-plan.js`, `12-saved-lists.js`, `12b-overviews.js`, `12e-events.js` |
| `calSave` | 31–31 | Saves the Sky calendar settings (place, darkness, tour times). | `11-plan.js`, `12e-events.js` |
| `placeObj` | 32–32 | The chosen place (shared by every page): name, lat, lon, UTC offset, sky darkness. | `08-science.js`, `09g-science-overview.js`, `10-stellarium.js`, `10c-point-sky.js`, `10d-sky-dome.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12e-events.js` |
| `conAt` | 33–37 | Which constellation contains a sky position (from the calendar grid). | `11-plan.js` |
| `localUTC` | 38–38 | UTC time for a local date and hour at a fixed UTC offset. | `10d-sky-dome.js`, `11-plan.js`, `12b-overviews.js` |
| `fmtD` | 40–44 | Formats a date in English or Arabic (cached formatters). | `06b-weather.js`, `10d-sky-dome.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12e-events.js` |
| `sunEvents` | 46–59 | Sunset, sunrise and twilight times for a date and place. | `06b-weather.js`, `11-plan.js` |
| `planetInfo` | 60–71 | Where a planet is on a date (evening, morning, all night, too close to the Sun). | `09g-science-overview.js`, `11-plan.js` |
| `calEvents` | 72–89 | Key planet dates in the next 12 months for the Sky calendar. | — |
| `moonIcon` | 90–96 | Moon phase drawing. | `11-plan.js`, `12b-overviews.js` |
| `calHTML` | 97–181 | The Sky calendar page. | `15-render-init.js` |
| `calBind` | 182–197 | Wires the Sky calendar controls. | `15-render-init.js` |
| `hhmm` | 201–201 | Time as hh:mm. | `12b-overviews.js` |
| `tourRow` | 202–217 | One row of the tour planner table. | `12-saved-lists.js` |
| `tourHTML` | 218–246 | The tour planner: which star patterns guests can recognise tonight. | — |

**`source/src/js/08-science.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `nf` | 23–23 | Number formatting. | `02-quiz.js`, `09-deep-sky.js`, `09b-moons.js`, `12-saved-lists.js`, `14-guides.js` |
| `sig` | 24–24 | Rounds to significant figures. | `02-quiz.js`, `10-stellarium.js`, `12-saved-lists.js` |
| `arY` | 25–25 | Arabic singular/plural for years. | — |
| `bigYears` | 26–35 | Large numbers of years in words (thousand, million…). | `09-deep-sky.js` |
| `distTxt` | 36–41 | Distance in words. | `09-deep-sky.js`, `12-saved-lists.js` |
| `leftAt` | 42–48 | "The light left it in…" text. | `12-saved-lists.js` |
| `bvColour` | 49–55 | Star colour from B–V index. | `02-quiz.js`, `12-saved-lists.js` |
| `typeTxt` | 56–64 | Spectral type in words. | `09-deep-sky.js`, `12-saved-lists.js` |
| `plTxt` | 65–72 | Text about known exoplanets in a constellation. | — |
| `scopeFor` | 83–83 | What instrument shows an object. | `07-calendar.js`, `09-deep-sky.js`, `12-saved-lists.js`, `12a-schedule.js` |
| `scopeMM` | 84–84 | Telescope aperture wording. | — |
| `dsoScope` | 89–94 | Instrument for a deep-sky object. | `09-deep-sky.js`, `12a-schedule.js` |
| `splitScope` | 95–100 | Splits an instrument recommendation into parts. | — |
| `dblTxt` | 101–113 | Double-star text. | `12-saved-lists.js` |
| `bcV` | 117–123 | Bolometric correction from temperature (for star sizes). | — |
| `starRadius` | 125–128 | Star radius from luminosity and temperature. | `02-quiz.js`, `12-saved-lists.js` |
| `planetName` | 130–130 | Planet name in the current language. | — |
| `sizeSVG` | 131–139 | Size comparison drawing (star vs Sun). | — |
| `sizeTxt` | 140–149 | Size comparison text. | `02-quiz.js` |
| `kidBtn` | 153–153 | Marker that shows the For kids button on pages that have a kids version. | `02-quiz.js`, `11-plan.js`, `15-render-init.js` |
| `kidHd` | 154–161 | Shows or hides the For kids button in the top bar. | — |
| `kidStar` | 165–187 | Kids version of a star card. | — |
| `kidWordsHTML` | 208–210 | Kids word list for star pages. | `09-deep-sky.js` |
| `kidPlanet` | 212–217 | Kids version of a planet card. | `09-deep-sky.js` |
| `starCard` | 218–244 | A star card on a Science page (distance, light travel time, size, colour, how to see it). | `09-deep-sky.js`, `12-saved-lists.js` |
| `latTxt` | 245–245 | A latitude as text (N/S). | `07-calendar.js` |
| `visTxt` | 246–258 | When a constellation is best seen from the chosen place. | `09-deep-sky.js` |

**`source/src/js/09-deep-sky.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `dsoMore` | 123–128 | Extra facts and picture for a deep-sky object card. | — |
| `dsoFold` | 130–134 | A folding deep-sky object card. | — |
| `dsoHTML` | 135–146 | Deep-sky objects in a constellation. | `12-saved-lists.js` |
| `partHTML` | 147–175 | One part of a constellation's Science page. | — |
| `newMoonNear` | 177–177 | The new Moon nearest a date. | — |
| `fmtDate` | 178–178 | Date formatting. | — |
| `moonHTML` | 179–189 | The Moon section. | — |
| `factTable` | 190–190 | A two-column table of facts in the current language. | — |
| `planetHTML` | 191–208 | A planet section (Solar System page). | `11-plan.js`, `12-saved-lists.js` |
| `solarHTML` | 209–227 | The Solar System page. | — |
| `allDsos` | 229–233 | Every deep-sky object for the Deep sky page, grouped by kind. | `12b-overviews.js`, `12c-offline-pics.js` |
| `DSO_SKY2` | 234–235 | Second sky-survey picture address (STScI DSS) if the first fails. | — |
| `DSO_SKY` | 235–248 | Sky-survey cut-out address for an object (CDS hips2fits). | — |
| `dsoCardHTML` | 236–248 | A card on the Deep sky page. | — |
| `dsoCatOf` | 255–255 | Catalogue of an object (Messier, Caldwell, NGC, IC…). | — |
| `dsoNum` | 256–256 | Catalogue number, for sorting. | — |
| `shineHTML` | 258–303 | The Why stars shine page. | — |
| `dsoSectionHTML` | 304–318 | A section of the Deep sky page. | — |
| `DSO_LAZY` | 320–333 | Fills deep-sky lists only when opened (speed). | `04f-back.js` |
| `DSOS` | 334–349 | Deep-sky name search helper. | `04c-search.js` |
| `DSO_IMG` | 414–491 | Loads object pictures (Wikipedia, Webb, sky survey) when visible. | `15-render-init.js` |
| `sciHTML` | 493–507 | A constellation's Science page. | `11-plan.js`, `12-saved-lists.js`, `15-render-init.js` |

**`source/src/js/09b-moons.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `moonsHTML` | 81–95 | Moons of the planets. | `09-deep-sky.js` |

**`source/src/js/09f-cosmo-view.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `cosHTML` | 174–199 | The Cosmology page. | `09-deep-sky.js` |

**`source/src/js/09g-science-overview.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `sciHubHTML` | 8–21 | The Science overview page. | `15-render-init.js` |
| `upTonightHTML` | 23–41 | Bright planets up this evening and constellations at their best this month (Science overview). | — |

**`source/src/js/09h-cosmo-pics.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `COS_PIC` | 33–71 | Pictures for Cosmology topics. | `09f-cosmo-view.js` |

**`source/src/js/09j-cosmo-glossary.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `cosGlossaryHTML` | 46–50 | Cosmology glossary. | `09f-cosmo-view.js` |

**`source/src/js/09k-cosmo-kids.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `cosKid` | 114–114 | Kids version of Cosmology. | `09f-cosmo-view.js` |

**`source/src/js/10-stellarium.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `swStarName` | 3–8 | Star name as Stellarium Web knows it. | `08-science.js` |
| `swDsoName` | 9–9 | Object name for Stellarium Web. | `09-deep-sky.js` |
| `swConName` | 10–15 | Constellation name for Stellarium Web. | `11-plan.js`, `15-render-init.js` |
| `swHref` | 16–28 | Stellarium Web link for the place and time. | — |
| `fitEyebrow` | 31–37 | Fits a long page label on phones. | `15-render-init.js` |
| `swBtn` | 39–45 | The Stellarium Web button. | `07-calendar.js`, `08-science.js`, `09-deep-sky.js`, `11-plan.js`, `15-render-init.js` |

**`source/src/js/10c-point-sky.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `PSKY` | 6–675 | Point at the sky: live view following the phone's compass and tilt, or drag; stars, lines, names, art, planets, targets (`open`, `close`, `btn`, `mini`, `coords`, `data`). | `08-science.js`, `09-deep-sky.js`, `10d-sky-dome.js`, `12a-schedule.js`, `15-render-init.js` |

**`source/src/js/10d-sky-dome.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `DOME` | 4–225 | Sky map: the whole sky above the place as a round map; zoom, drag after zooming, search, layers, time of night (`open`, `close`, `isOpen`). | `04b-welcome.js` |

**`source/src/js/11-plan.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `PLAN` | 2–267 | Plan a night: place and night, then pick what is up, one by one, then add to My night (`render`, `list`). | `12-saved-lists.js`, `15-render-init.js` |

**`source/src/js/12-saved-lists.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `AG` | 2–355 | My night lists: save items from anywhere, several lists, details, notes, share, paste (`btn`, `active`, `info`, `save`, `guideHTML`, `bindGuide`, `navBar`, …). | `07-calendar.js`, `08-science.js`, `09-deep-sky.js`, `09f-cosmo-view.js`, `09g-science-overview.js`, `11-plan.js`, `12a-schedule.js`, `12b-overviews.js`, `15-render-init.js` |

**`source/src/js/12a-schedule.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `SCHED` | 6–530 | Observing schedule from a list: stops, times, notes; downloads as PDF, PNG or CSV; guide mode (`tabs`, `html`, `bind`, `guide`, `openSchedule`, `_make`). | `11-plan.js`, `12-saved-lists.js`, `12b-overviews.js` |

**`source/src/js/12b-overviews.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `plainText` | 2–2 | Strips HTML tags. | `04c-search.js` |
| `cutText` | 3–3 | Shortens text at a word boundary. | — |
| `culHubHTML` | 4–31 | Stories overview for a culture. | `15-render-init.js` |
| `tonightMoreHTML` | 35–60 | More of tonight: brightest stars, objects, Moon. | — |
| `astroHubHTML` | 61–81 | The Tonight overview page (with the What's next card). | `15-render-init.js` |
| `tonightHTML` | 84–134 | Tonight's headline, darkness, altitude chart and objects. | — |

**`source/src/js/12c-offline-pics.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `PICSAVE` | 3–99 | Save pictures for offline (Settings). | `04-nav.js` |

**`source/src/js/12d-share.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `SHARE` | 3–17 | Share links: phone share sheet, or copy (`go`, `btn`). | `09f-cosmo-view.js`, `12-saved-lists.js`, `15-render-init.js` |

**`source/src/js/12e-events.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `EVENTS` | 5–456 | What's next in the sky: builds and caches the events, works out what the chosen place sees, renders Home section, events page (list, month, year), event page, place picker, saved events, .ics. | `00-core.js`, `04-nav.js`, `04b-welcome.js`, `04c-search.js`, `04f-back.js`, `15-render-init.js` |

**`source/src/js/13-feedback.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `fbPlace` | 16–19 | Page name sent with feedback. | — |
| `fbRender` | 20–35 | Draws the feedback form. | `00-core.js`, `15-render-init.js` |
| `fbSend` | 36–54 | Sends feedback to the Google Form. | — |

**`source/src/js/14-guides.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `GUIDES` | 2–577 | For guides pages: communication, equipment, telescopes and mounts, light pollution (`render`, `page`). | `00-core.js`, `13-feedback.js`, `15-render-init.js` |

**`source/src/js/15-render-init.js`**

| Name | Lines | Purpose | Called From |
|---|---|---|---|
| `render` | 1–118 | Draws the main card for the current `state` (constellation, story, Science, or tool page). | `02-quiz.js`, `04-nav.js`, `04b-welcome.js`, `04e-sky-poems.js`, `04f-back.js`, `04g-figures.js`, `04j-con-page.js`, `07-calendar.js`, `08-science.js`, `09-deep-sky.js`, `09f-cosmo-view.js`, `09g-science-overview.js`, `10d-sky-dome.js`, `11-plan.js`, `12-saved-lists.js`, `12a-schedule.js`, `12b-overviews.js`, `12e-events.js`, `14-guides.js` |
| `applySkin` | 120–122 | Applies the screen colours (Automatic, Light, Dark, Black, Sepia, Night red). | — |
| `init` | 123–146 | Starts the site: settings, hash, navigation, list, first page or Home. | — |