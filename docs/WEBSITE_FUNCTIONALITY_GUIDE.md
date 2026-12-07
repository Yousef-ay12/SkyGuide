# Sky Guide: website functionality guide

**One Sky, Many Stories.** Sky Guide brings together the science of the night sky and the stories seven cultures told about it, in English and Arabic.

This guide explains every feature: what it does, where it is, how to use it, what it needs, and its limits. Each feature has a status:

- **Fully functional**: works and has been tested.
- **Partially functional**: works, with a limit described under it.
- **Planned / not implemented**: not in the site; listed so you know it is missing.
- **Requires external configuration**: needs something outside the site (an account, a key, a server).

"Internet" says whether the feature needs a connection. Once the site has been opened (or installed) it keeps its own files, so most features work offline. "Location" says whether it asks for the device's location; only "Use my location" ever does.

---

## 1. The frame: top bar, sections and navigation

### 1.1 Top bar
- **What it does**: always at the top. Left: the Sky Guide logo (tap it to open Home). Middle on wide screens: the four sections. Right: language switch (عربي / EN), **What's next** (calendar icon with a gold dot), **For kids** (only on pages that have a kids version), **Search**, **Settings**.
- **Where**: every page.
- **Status**: Fully functional. **Internet**: no. **Location**: no.

### 1.2 Sections
Sky Guide has three sections of pages plus the sky map:
| Section | What is in it | Address |
|---|---|---|
| **Stories** | The seven cultures' skies and every constellation story | `#CUL-arab` (overview), `#Ori-arab`… |
| **Science** | All 88 constellations, the Solar System, Why stars shine, Deep sky, Cosmology | `#SCI-science`, `#Ori-science`… |
| **Tonight** | Tonight's sky, What's next in the sky, Plan a night, My night, Sky calendar, Quiz, For guides | `#astro`, `#events`, `#plan`, `#guide`, `#calendar`, `#quiz`, `#guides-comm` |
| **Sky map** | The whole sky above you (opens over the page) | — |

- **How**: on a computer, click a section in the top bar. On a phone, use the **bottom bar** (Stories, Science, Tonight, Sky map). Under the top bar a row of **page chips** lists the pages of the current section (for Tonight: Overview, What's next, Plan a night, My night, Sky calendar, Quiz, For guides).
- **Status**: Fully functional.

### 1.3 Constellation list
- **What it does**: on Stories and Science pages, the **Constellations** pill opens a list of every constellation that has content for the current culture (or all 88 in Science), grouped by sky region, with a search box (English or Arabic names, star names and story words).
- **How**: tap the pill, type or scroll, tap a name. The list closes and the page opens at the top.
- **Status**: Fully functional. In a culture, only constellations with that culture's stories are listed; the note under the search box says so and points to all 88 in Science.

### 1.4 Back button
- **What it does**: after you follow a link inside the site, a floating "← Back to …" button names the page you came from and takes you back to the same place on it (scroll position and open folds).
- **When it appears**: only when a link takes you to a different screen (for example from Deep sky to a constellation, or from the events list to one event). Switching culture tabs on the same constellation (Arab, Greek, Science…), the section tabs, the page chips and the constellation list do not add a back step.
- **Status**: Fully functional. The browser's own back button works too.

### 1.5 Site-wide search
- **Where**: the magnifier in the top bar.
- **What it does**: searches pages, constellations, stars, deep-sky objects, stories and Cosmology topics in English and Arabic. Words like "eclipse", "meteor", "كسوف" find What's next in the sky.
- **How**: tap the magnifier, type, use the arrow keys or tap a result. Escape closes it.
- **Status**: Fully functional. **Internet**: no.

### 1.6 Language
- **Where**: عربي / EN in the top bar (and on Home).
- **What it does**: switches the whole site between English and Arabic, staying on the same page. Arabic uses a right-to-left layout, Arabic constellation and star names, and Arabic text for every page and control. On South African story pages an extra switch offers **Afrikaans** for those stories.
- **Status**: Fully functional. Remembered for next time.

### 1.7 Settings
- **Where**: the sliders icon in the top bar.
- **Controls**:
  - **Screen**: Automatic, Light, Dark, Black, Sepia, **Night red** (keeps your eyes adapted to the dark when observing).
  - **How to use**: starts the step-by-step tour of the interface.
  - **Install app**: shown on phones and browsers that can install the site as an app (Android Chrome; on iPhone it explains Add to Home Screen). Lets you pick one of several **app icons**.
  - **Save pictures for offline**: downloads every deep-sky, planet and Cosmology picture once so they show with no internet.
  - The count of constellations and stories.
- **Status**: Screen colours, tour: Fully functional. Install: Partially functional (depends on the browser; the button hides where installing is not possible). Save pictures: Partially functional (needs internet and Wikimedia to answer; tested only that the button and progress work, not a full download).

### 1.8 Kids mode
- **Where**: the **For kids** button in the top bar appears on pages that have a kids version (star cards, planets, Cosmology).
- **What it does**: switches to simpler words and comparisons across the whole site. Tap again to switch back.
- **Status**: Fully functional.

### 1.9 Footer panels
- **Sources**: every source the stories, verses, science and events come from, with links. **Credits**: pictures, art, fonts and data, with their licences. **Feedback**: a form (see 9.2). **Privacy**: what the site keeps (only settings and lists in your own browser).
- **Status**: Fully functional.

### 1.10 Tour
- **Where**: Settings → How to use; it also offers itself once to new visitors.
- **What it does**: highlights each part of the interface in turn with a short explanation.
- **Status**: Fully functional.

---

## 2. Home page

Opens every time the site is opened without a page address. Tap **Enter Sky Guide** (top right) or Escape to go to the site.

| Part | What it does | Status |
|---|---|---|
| Hero "One Sky. Many Stories." | Real star field. **Explore the stories** opens Stories; **Open the sky map** opens the sky map. | Fully functional |
| Three doors | Stories, Science, Tonight. | Fully functional |
| **What's next in the sky?** | The next important event you can see from your place, with a picture, date, live countdown, category, visibility and one line on what to expect; a note if something sooner is happening elsewhere on Earth but not where you are; three more upcoming events; "All upcoming events". See section 5. | Fully functional |
| Orion in seven cultures | Choose a culture to see its figure drawn over a real picture of Orion and its story. | Fully functional |
| Facts | A few numbers about Orion's stars. | Fully functional |
| Language switch | EN / عربي. | Fully functional |

**Internet**: no (the pictures come with the site). **Location**: no (uses the chosen place).

---

## 3. Cultural astronomy (Stories)

### 3.1 Stories overview ("Seven skies")
- **Where**: Stories (top bar or bottom bar). Address `#CUL-arab` (or any culture).
- **What it does**: the seven traditions (Arab, Greek, Ancient Egyptian, Chinese, Japanese, Indian, Southern African) as cards; **The same stars, seven ways** shows Orion as each culture saw it; the culture's own overview lists its constellations and sources.
- **How**: tap a culture card to open its sky; tap a constellation to open its story.
- **Status**: Fully functional.

### 3.2 A constellation's story page
- **Where**: e.g. `#Ori-arab`.
- **Parts**:
  - **Title over the star chart** (real star positions). The Arabic name in gold.
  - **Art switch** under the chart: al-Sufi's art (Arab pages), Western art, or no art. With al-Sufi's art the chart draws **al-Sufi's own figure lines**; the caption says which lines are shown.
  - **Fact tiles**: area, brightest star, distance, number of named stars.
  - **Culture tabs**: every culture with a story for this constellation, and Science. Tap one to read the same stars through another culture.
  - **In their sky**: where the constellation stood in that culture's sky (place, era, how high, best month), with a small altitude drawing.
  - **What they saw**: names and figures, with traditional star names.
  - **Stories**, each with its **source** linked underneath.
  - **Poems and verses**: Arabic poetry in classical type, with translation and a part-by-part meaning; the full Urjuza of Ibn al-Sufi folds open; Quran verses with translation where relevant.
  - **+ My night**, **Share**, **Point at the sky** buttons.
- **Status**: Fully functional. Mythology is presented as each culture's story, with its source; the science is on the Science tab.

### 3.3 Arab sources pages
- **The Quran and the sky**, **Poems and the star calendar** (with the al-Anwa' star calendar: the stations of the year and today's), **Figures across the sky** (figures that span several modern constellations, with charts and months).
- **Where**: at the top of the Arab constellation list.
- **Status**: Fully functional.

### 3.4 Compare cultures
- From any constellation, the **culture tabs** switch between traditions for the same stars. Home and the Stories overview show Orion in all seven at once.
- **Status**: Fully functional.

---

## 4. Astronomy explorer (Science)

### 4.1 Science overview
- **Where**: Science. Address `#SCI-science`.
- **What it does**: tiles for Constellations, Solar System, Why stars shine, Deep sky, Cosmology, and **what is up tonight** from your place (bright planets, constellations at their best this month).
- **Status**: Fully functional.

### 4.2 The 88 constellations
- **Where**: Science → Constellations list, or any `#<key>-science` page.
- **What it does**: chart, fact tiles, then each **star card**: name and designation, magnitude, distance and when the light you see left it, spectral type and colour, temperature, size compared with the Sun (drawing), luminosity, double-star notes, how to see it, a Stellarium Web link; the constellation's **deep-sky objects** with pictures; known **exoplanets**; when it is best seen from your place; Point at the sky.
- **Status**: Fully functional. Pictures need internet the first time.

### 4.3 Solar System
- **Where**: Science → Solar System (`#SOL-science`).
- **What it does**: the Sun, the Moon (phase, next new Moon) and each planet with facts, pictures, where it is tonight, and the planets' moons.
- **Status**: Fully functional. Pictures need internet the first time.

### 4.4 Why stars shine
- **Where**: `#STAR-science`. Brightness, colour and twinkling explained with the site's own star data.
- **Status**: Fully functional.

### 4.5 Deep sky
- **Where**: `#DSO-science`.
- **What it does**: every deep-sky object in the site (the Messier list and more), grouped by kind, each with picture (Webb, Wikipedia or sky survey), facts, instrument needed and its constellation; a search box.
- **Status**: Fully functional. Pictures need internet the first time (or Save pictures for offline).

### 4.6 Cosmology
- **Where**: `#COS-science`. Parts with topics, drawings you can interact with, a glossary and a kids version. Each topic has a share link.
- **Status**: Fully functional.

### 4.7 Stellarium Web links
- Opens a star, object or constellation in Stellarium Web at your place and the current time. **Internet**: yes (opens another site). **Status**: Fully functional.

---

## 5. What's next in the sky (upcoming astronomical events)

New. Answers "What is happening next in the sky, and can I see it from here?".

### 5.1 Where to find it
- **Home**: the "What's next in the sky?" section.
- **Top bar**: the calendar icon with a gold dot.
- **Tonight**: the **What's next** page chip, and the card on the Tonight overview.
- **Search**: "eclipse", "meteor", "كسوف"…
- **Address**: `#events` (list), `#events/<id>` (one event, for example `#events/solar-total-20270802`).

### 5.2 What it covers
| Category | Events | Status |
|---|---|---|
| Eclipses | Solar (total, annular, hybrid, partial) and lunar (total, partial, penumbral), 10 years ahead | Fully functional |
| Meteor showers | Quadrantids, Lyrids, Eta Aquariids, Southern Delta Aquariids, Perseids, Draconids, Orionids, Leonids, Geminids, Ursids | Fully functional (peak values must be checked against the IMO each year) |
| Planets | Oppositions (Mars to Neptune), greatest elongations (Mercury, Venus), conjunctions closer than 2° | Fully functional |
| The Moon | Supermoons (full Moon closer than 360,000 km), the Moon passing or covering (occulting) a bright planet or Aldebaran, Regulus, Spica, Antares, the Pleiades; new and full Moons in the calendar | Fully functional |
| Transits | Mercury and Venus across the Sun (next: Mercury, 13 November 2032) | Fully functional |
| Comets | — | **Planned / not implemented**: needs live orbit data through a server; the page says so |

Every date is **calculated on your device**. Nothing is typed in by hand, so the list keeps itself up to date and works offline. Past events drop off the upcoming list by themselves.

### 5.3 The events page (`#events`)
1. **Head**: the title and your place (tap it to change place).
2. **Calculated on this device**: when the list was worked out, for which place, and **Change place**.
3. **Next one you can see from [place]**: picture, date, countdown, what you will see, **Explore the event**, **Add to calendar**.
4. **Views**: **List**, **Month**, **Year**.
5. **Filters** (tap to switch on or off): **Visible from here**, **Saved**, and the categories (Eclipses, Meteor showers, Planets, The Moon, Transits).
6. **List view**: upcoming events by month, each row with date, icon, name, one line for your place (or the worldwide line if not visible), and a tag: **Visible from here**, **Partly visible** or **Not visible here**. Then the **Comets** note, **Further ahead: eclipses and transits**, and **Recently** (past events, greyed).
7. **Month view**: a calendar grid with events on their days (new and full Moons in small type) and the month's events below. ‹ › change month.
8. **Year view**: twelve small months with coloured days; tap a month to open it.
9. **Where these dates come from**: the methods and sources.

### 5.4 One event (`#events/<id>`)
- **Top**: category, name, date in your place's time and its UTC offset, **countdown**, visibility tag, what you see from your place, what happens worldwide.
- **Buttons**: **Add to calendar** (see 5.7), **Save** (see 5.6), your place (tap to change).
- **Solar eclipses from your place**: begins, greatest, ends, duration, how much of the Sun is covered, the Sun's height, and how long totality or the ring lasts.
- **Lunar eclipses**: the time of each stage (enters penumbra, enters umbra, totality begins, greatest, totality ends, leaves umbra, leaves penumbra) and the Moon's height at each from your place; how long totality lasts.
- **Observing conditions**: the weather forecast for that night, when the event is less than six days away (needs internet).
- **Questions answered**: What is happening? Why does it happen? Where can it be seen? Best time and direction (with a chart of the radiant's height through the night for meteor showers). What will it look like? Equipment. Observing tips. The science in numbers. Sources.
- **Eclipses**: **Seen from these cities**: a sample of cities, each calculated, with the kind of eclipse each sees.
- **Picture**: drawn from the calculation (for a solar eclipse, the Sun and Moon as they overlap from your place).
- **Status**: Fully functional.

### 5.5 Location and visibility
- **Change place**: from the events page, an event, or the Home section, tap your place. The picker offers:
  - **Use my location**: asks the browser for your position (only when you tap it). If you allow it, "My location" is added to the list of places and chosen; it is remembered on this device. If you refuse, the picker says so and you can pick a city.
  - **Search a city or country**: 224 places (cities and certified dark-sky places), in English or Arabic.
- The place is **shared by the whole site**: Tonight, the Sky calendar, Plan a night, the sky map and Point at the sky all use it.
- **Visibility**: each event is worked out for your place: whether you can see it, partly see it (for example only at moonrise, or with the radiant low), or not; the best time; the direction and height; the duration.
- **Global vs local**: every event shows both a line for your place and a worldwide line; Home tells you when a sooner event is happening elsewhere but not where you are.
- **Status**: Fully functional. **Location**: only if you tap Use my location. **Limit**: times use each place's standard UTC offset, without daylight saving; "My location" uses your device's offset at the time you set it.

### 5.6 Saving events
- **How**: on an event's page tap **Save** (it changes to **Saved**). On the events page, the **Saved** filter shows only saved events. Saved events older than four months stay in the Saved view with a note and a **Remove** button.
- **Where kept**: in this browser only. **Status**: Fully functional.

### 5.7 Add to calendar
- **How**: **Add to calendar** makes a calendar file (.ics) with the event's best time for your place, the place name, a description and a reminder one hour before. On phones it opens the share sheet (choose Calendar); on computers it downloads the file, which your calendar app opens.
- **Status**: Fully functional on the live site. (In the claude.ai preview frame downloads are blocked, so the button does nothing there.)

### 5.8 Reminders and notifications
- **Status**: **Planned / not implemented**. The calendar file's one-hour alarm is the reminder. Push notifications would need a push service, a server to send them and the visitor's permission; there is no button for them.

### 5.9 Accuracy and sources
Sun and Moon from Jean Meeus, *Astronomical Algorithms*; planets from NASA JPL's approximate positions; meteor showers from the International Meteor Organization. Eclipses were checked against NASA's Five Millennium Canon for 2026–2035: every date and type matches and greatest eclipse is within about two minutes. Near the edge of an eclipse path, check NASA or a local observatory. Details: `docs/API_AND_DATA_SOURCES.md`.

---

## 6. Tonight

### 6.1 Tonight overview (`#astro`)
- **What it does**: a headline about tonight (Moon and darkness), key numbers, a chart of how high the planets, bright stars and deep-sky objects climb tonight (each with **+** to add it to My night), **My night** beside it, the weather forecast, Moon phases, more of tonight's sky, and cards for What's next, Plan a night, Sky calendar, Quiz and For guides. **Change place** sets the shared place.
- **Status**: Fully functional. Weather needs internet.

### 6.2 Sky calendar (`#calendar`)
- **Controls**: Place, Sky (darkness: dark countryside, suburbs, city, or a sky-quality number), Month.
- **What it shows**: constellations at their best this month (and those that never rise from your place), the planets this month, key planet dates in the next 12 months, the Moon this month, how much of each constellation you can see at 9 pm, midnight and 4 am, and the **tour planner**: which star patterns guests can recognise tonight.
- **Status**: Fully functional.

### 6.3 Plan a night (`#plan`)
1. **Place and night**: place, date, tour start and end, sky darkness, show science or stories first. Shows the Moon, sunset and the forecast.
2. **Pick**: everything above the horizon during your tour (constellations easy for guests, planets); tap one or more, or add any constellation.
3. **One by one**: each pick with its science or story, connected stories, and Next.
4. **All done**: **Add to My night and build the schedule**.
- **Status**: Fully functional. Progress is kept if you leave.

### 6.4 My night (`#guide`)
- **Lists**: everything you saved with **+** anywhere on the site. Several lists (**+ New list**, rename, delete), notes on each item, details, compare.
- **Share a list**: **Copy list link** (others open it and can keep it); **Paste a shared list**.
- **Schedule**: make **stops**, put items into them, set the date, start time and minutes per stop; each stop gets a time, direction and height.
- **Downloads (exporting schedules)**: **PDF** (printable schedule), **Picture** (PNG), **Spreadsheet** (CSV for Excel or Google Sheets), in English, Arabic or both. Phones open the share sheet.
- **Guide mode**: steps through the stops one by one while you present.
- **Status**: Fully functional (PDF, PNG and CSV tested).

### 6.5 Quiz (`#quiz`)
- Twelve kinds of question (which constellation is this, which constellation a star is in, distance, size, compare two stars, colours and heat, stories and names, planets and the Sun, deep-sky objects, moons of the planets, Cosmology…), easy or hard, how many questions; score at the end.
- **Status**: Fully functional.

### 6.6 For guides (`#guides-comm` …)
- Four pages: **Communication 101** (with a scale calculator), **Astronomy equipment**, **Using telescopes and mounts**, **Light pollution**.
- **Status**: Fully functional.

---

## 7. Sky map and Point at the sky

### 7.1 Sky map
- **Where**: Sky map in the top bar or bottom bar; **Open the sky map** on Home.
- **What it does**: the whole sky above your place as a round map (horizon at the edge, overhead in the middle, north at the top). Stars, constellation lines (Western or Arab figures), names, the Moon and planets.
- **Controls**: **+ / −** or pinch / scroll to zoom; **drag to move once zoomed in** (the map stays centred until you zoom); **search** a star, planet or constellation (the map zooms to it, or says it is below the horizon); **layers** (culture lines, names, stars, planets); **date** and a **time slider** from evening to dawn, **play**, **Now**; tap anything for an info card with **Open its page** and **Point at the sky**.
- **Status**: Fully functional. **Internet**: no (after the first load).

### 7.2 Point at the sky
- **Where**: **Point at the sky** buttons on constellation pages, in the sky map's info card, and on the sky map.
- **What it does**: hold your phone up and see the stars, lines, names and constellation art in that direction, following the phone's compass and tilt; or drag on a computer. It can point you to a chosen constellation.
- **Status**: Fully functional on phones with a compass and motion sensors (iPhone asks for motion permission). On computers it works by dragging. **Location**: no (uses the chosen place).

---

## 8. Install and offline

- **Offline**: after the site has been opened once, its offline helper keeps the page, code, data and fonts, so every page works with no internet, including What's next in the sky (it is calculated). Pictures you have seen are kept (up to 300; sky surveys up to 40); **Save pictures for offline** keeps all of them.
- **Needs internet**: the weather forecast, pictures not yet seen, Stellarium Web, outside source links, the feedback form.
- **Install**: Settings → Install app (Android), or Share → Add to Home Screen (iPhone). Several app icons to choose from.
- **Status**: Offline: Fully functional (tested with the connection switched off). Install: Partially functional (depends on the browser).

---

## 9. Sharing and feedback

### 9.1 Share
- **Share** buttons on constellation and story pages, Cosmology topics and My night lists open the phone's share sheet, or copy the link on computers.
- **Status**: Fully functional.

### 9.2 Feedback
- **Where**: Feedback at the bottom of every page. A short form (name, type: suggestion, mistake in the content, something not working or other; message; email only if you want a reply) sent to the site owner's Google Form, with the page you were on.
- **Status**: Fully functional. **Internet**: yes. The page cannot read Google's reply, so it reports the message as sent once the request completes.

---

## 10. What is not implemented

| Item | Status | What it would need |
|---|---|---|
| Comets in What's next | Planned / not implemented | A server or scheduled job to fetch comet orbits from the Minor Planet Center or JPL and publish them for the site |
| Push notifications and in-site reminders | Planned / not implemented | A push service, a server to send notifications, the visitor's permission |
| Daylight saving in event times | Not implemented | A time-zone database per place (the site's places use standard UTC offsets) |
| Accounts or syncing saved events and lists between devices | Not implemented | A backend with sign-in; today everything stays in the visitor's own browser |
