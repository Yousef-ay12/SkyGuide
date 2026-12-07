# Sky Guide: APIs and data sources

Sky Guide is a static site on GitHub Pages. It has **no backend, no serverless functions and no API keys**: nothing secret is stored anywhere in the code. Everything the site shows is either built into the site's files (static data), calculated in the visitor's browser, or fetched from a public service that needs no key.

How to read the "Type" column:

- **Static**: data shipped inside the site's files, made from published sources. It changes only when the site is rebuilt.
- **Calculated**: worked out in the browser from formulas. It is always current and works offline. No network.
- **Live**: fetched from an outside service when needed.
- **Cached**: a live result kept in the browser for a while.
- **Manually maintained**: written or curated by hand (stories, translations).

## 1. Upcoming astronomical events (What's next in the sky)

### Why no live event API

These sources were looked at for the events feature:

| Source | What it offers | Why it is not called live |
|---|---|---|
| NASA GSFC Eclipse Web Site (eclipse.gsfc.nasa.gov) | Eclipse catalogues, maps, local circumstances | Web pages and PDFs, no public API, no CORS: a browser page cannot read them. Used instead to **check** Sky Guide's own eclipse calculations. |
| NASA JPL Horizons / SBDB APIs (ssd.jpl.nasa.gov) | Precise positions, comet and asteroid orbits | No CORS headers, so a static page cannot call them; would need a server or serverless proxy. |
| Minor Planet Center (minorplanetcenter.net) | Comet orbits and discoveries | Same: needs a server to fetch and reshape the data. |
| International Meteor Organization (imo.net) | Meteor shower calendar and working list | Published yearly as a web page and PDF, no API. |
| US Naval Observatory API (aa.usno.navy.mil) | Moon phases, eclipses, rise/set | Service has been intermittent; depending on it would make the feature fail without warning. |

So the events are **calculated in the browser** from published astronomical algorithms, and checked against NASA's catalogue. This keeps the feature free, keyless, private (the visitor's location never leaves the device) and working offline. Comets are the one category that cannot be done this way; see the limitation below.

### Sources actually used

| Name | Link | Provides | Used by | Key | Restrictions | Updated | Type |
|---|---|---|---|---|---|---|---|
| Jean Meeus, *Astronomical Algorithms*, 2nd ed. (1998), ch. 25 (Sun) and ch. 47 (Moon, main periodic terms) | https://en.wikipedia.org/wiki/Jean_Meeus | Formulas for Sun and Moon positions, Moon phases, distances | `EPH.sunEcl`, `EPH.moonEcl` in `src/js/05b-events-engine.js` | No | Published book; formulas implemented in the code | Formulas do not change | Calculated |
| NASA JPL, *Approximate Positions of the Planets* (E. M. Standish), Table 1 | https://ssd.jpl.nasa.gov/planets/approx_pos.html | Orbital elements of the planets, valid 1800–2050 | `EPH.planetEcl`; also the older `SKY.planet` (`05-sky-engine.js`) | No | Public NASA data | Fixed table | Static (elements) + Calculated |
| International Meteor Organization, Working List of Visual Meteor Showers | https://www.imo.net/resources/calendar/ | Peak solar longitude, ZHR, radiant, speed, parent body for 10 major showers | `EPH.SHOWERS` in `05b-events-engine.js` | No | Values copied into the code with credit | IMO revises the list yearly; **the values in the code must be checked by hand each year** | Manually maintained (values) + Calculated (dates) |
| NASA GSFC, Five Millennium Canon of Solar and Lunar Eclipses (Espenak and Meeus) | https://eclipse.gsfc.nasa.gov/eclipse.html | Reference list used to verify the calculated eclipses (2026–2035: all dates and types match; greatest eclipse within about two minutes) | Testing only; linked from the event pages | No | Public | — | Reference (not called by the site) |

### How event data is produced, cached and expired

1. **Build**: `EVENTS` (`src/js/12e-events.js`) calls `EPH` for a window from 120 days ago to 420 days ahead (eclipses and transits: 10 years ahead). Each category is calculated separately, so one failure leaves the others.
2. **Cache**: the list is saved in `localStorage` (`osms-ev`) with the time it was made, and rebuilt when it is more than a day old or when the code's version number changes. The cache stores only the global events; what a place sees is recalculated for the chosen place.
3. **Expired events**: the upcoming lists show only events from 6 hours ago onwards. Past events stay available for four months under "Recently" and in the calendar, greyed out.
4. **Duplicates**: each event has a stable id from its kind, body and UTC date (for example `solar-total-20270802`). Ids are unique in the list; the same id is reused across rebuilds, so saved events keep working.
5. **Last updated**: every events view shows "Calculated on this device", the time it was worked out and the place.
6. **Errors**: if a category fails to calculate, the page says which categories are missing; if nothing can be calculated, it says so and suggests reloading. Nothing is filled in with placeholders.

### Accuracy

- Eclipses: times to about a minute; local type (total, annular, partial, penumbral, none) from a minute-by-minute scan. Totality at Luxor on 2 August 2027 comes out at 6 min 24 s (published: about 6 min 20 s). Near the edge of an eclipse path the result can be wrong; the page tells visitors to check NASA.
- Planets: a few arcminutes (JPL's table), enough for conjunctions, oppositions and elongations to within minutes to hours.
- Meteor shower peaks: as good as the IMO's solar longitude, which the IMO itself gives to about a degree (a day).
- Times use each place's standard UTC offset from the site's place list, **without daylight saving**. "My location" uses the device's current offset.

### Limitations

- **Comets: not implemented.** They need live orbit data (MPC or JPL) through a server. The events page says so instead of listing anything.
- **Supermoon** uses Sky Guide's own definition (full Moon closer than 360,000 km). Definitions vary.
- **Occultations** are checked for five bright stars (Aldebaran, Regulus, Spica, Antares, the Pleiades) and the bright planets only.
- **Reminders and notifications: not implemented.** Visitors can add an event to their own calendar (.ics file with a one-hour alarm), which their calendar app then reminds them about. Push notifications would need a push service, a server to send them, and the visitor's permission.

## 2. Weather forecast

| Name | Link | Provides | Used by | Key | Restrictions | Updated | Type |
|---|---|---|---|---|---|---|---|
| Open-Meteo forecast API (ECMWF IFS model, falling back to Open-Meteo's best model) | https://open-meteo.com | Hourly cloud cover (low, mid, high), precipitation, temperature, dew point, humidity, wind, for 15 days | `WX.get` and `WX.box` in `src/js/06b-weather.js`; shown on Tonight, the Sky calendar, Plan a night and event pages (events within 6 days) | No | Free for non-commercial use, fair use (about 10,000 calls a day) | Model runs several times a day | Live, cached 1 hour in `localStorage` (`osms-wx`, 8 most recent places) |

Requires an internet connection. Without one, the forecast box says it cannot load and the rest of the page works.

## 3. Pictures

| Name | Link | Provides | Used by | Key | Restrictions | Type |
|---|---|---|---|---|---|---|
| Wikipedia REST API (page summary) | https://en.wikipedia.org/api/rest_v1/ | Lead picture and short description for deep-sky objects and Cosmology topics | `09-deep-sky.js` (`DSO_IMG`), `09h-cosmo-pics.js` (`COS_PIC`) | No | Wikimedia's API rules (no heavy automated use); pictures under their own licences, credited on the page | Live, cached by the offline helper (up to 300 pictures) |
| Wikimedia Commons files | https://commons.wikimedia.org | Planet and moon pictures | `09-deep-sky.js`, `09b-moons.js` (addresses built by `wmFile` in `00-core.js`) | No | Picture licences as credited | Live, cached |
| CDS hips2fits (DSS2 colour sky survey) | https://alasky.cds.unistra.fr/hips-image-services/hips2fits | Sky-survey cut-outs around deep-sky objects | `DSO_SKY` in `09-deep-sky.js` | No | Credit to CDS / DSS | Live, cached (up to 40) |
| ESA/Webb | https://esawebb.org | Webb pictures of some objects | `09-deep-sky.js` | No | CC BY 4.0 | Live, cached |

"Save pictures for offline" in Settings (`PICSAVE`, `12c-offline-pics.js`) downloads all of these once into a store that is never trimmed.

## 4. Feedback

| Name | Provides | Used by | Key | Notes |
|---|---|---|---|---|
| Google Forms (form response endpoint) | Receives the feedback form | `fbSend` in `13-feedback.js` | No (public form address) | Sent with `no-cors`, so the page cannot read Google's reply; a completed request counts as sent. Requires internet. |

### Visitor count

| Name | Provides | Used by | Key | Notes |
|---|---|---|---|---|
| GoatCounter (`skyguide.goatcounter.com/count`; its script is a copy in `00c-goatcounter.js`) | Anonymous page counts for the site's maker | `STATS` in `00b-stats.js`, called from `writeHash()` and the Home page | No key; the account name (`skyguide`) is `NAME` in `00b-stats.js`; set it to `''` to switch counting off | Counts only on `yousef-ay12.github.io` and only when `NAME` is set, never in previews or on localhost. Each page counts once per change (`/`, `/Ori-arab`, `/events/<id>`). No cookies, nothing stored on the device. Visits made offline are not counted. |

## 5. Links out (not called by the site)

Stellarium Web (`10-stellarium.js`) opens a star, object or constellation in stellarium-web.org at the chosen place and time. Story and science sources link to their pages (Wikipedia, Perseus, ctext.org, sacred-texts.com, the Urjuza site, NASA, ESA, and others listed in the Sources panel).

## 6. Static data in the site

| Data | File | Source | Type |
|---|---|---|---|
| Stories of seven cultures, poems, Quran verses, star-name lore | `source/data/lore.json` | Primary and secondary sources listed in the site's Sources panel and under each story | Manually maintained |
| Star facts (magnitude, distance, spectral type, temperature, luminosity), deep-sky objects, exoplanet counts | `source/data/lore.json` (`sci`) | HYG database (Hipparcos, Yale, Gliese), OpenNGC, NASA Exoplanet Archive (as credited on the pages) | Static |
| Star charts | `source/data/lore.json` (`charts`) | Made from the star catalogue | Static |
| Constellation art positions, al-Sufi lines | `source/data/chartart.json` | `tools/mkchartart.py` from `pointsky.json` | Static (generated) |
| Stars, lines and names for the sky views | `source/data/pointsky.json` | Hipparcos via d3-celestial (BSD); lines from Stellarium sky cultures; Arab figures placed with Khalid al-Ajaji's data (CC BY-ND 4.0) | Static (generated) |
| Constellation art | `source/art/` | Western: Johan Meuris (Free Art License). Arab: al-Sufi, *Book of the Fixed Stars* (public domain) | Static |
| Places (224 cities with time zone and sky darkness) | `source/data/cal.json` | Maintained; Bortle estimates from city size, certified dark-sky places from DarkSky International | Manually maintained |
| Constellation positions in each culture's sky | `source/data/positions.json` | Calculated for each culture's place and era | Static |
| Meteor shower values | in code, `EPH.SHOWERS` | IMO Working List | Manually maintained (check yearly) |
| Planet orbital elements | in code, `EPH` and `SKY` | NASA JPL (Standish) | Static |

## 7. Environment variables and deployment

None. The site needs no environment variables, keys or server configuration. Deployment is: build with `source/build.py`, copy the output to the repository root, push to GitHub; GitHub Pages serves it. The offline helper (`sw.js`) must be served from the site's root, which GitHub Pages does.
