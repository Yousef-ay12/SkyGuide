# Tests

Browser tests with Playwright (`npm i playwright`). Build the site and serve it on port 8765 first:

```
cd source && python3 build.py
cd out/site && python3 -m http.server 8765
```

| File | What it checks |
|---|---|
| `features.js` | 65 checks across the whole site (navigation, stories, science, sky map, Tonight, planner, My night, quiz, guides, settings, offline). `L=ar node features.js` runs it in Arabic. Prints JSON. |
| `events.js` | What's next in the sky: sorting, no past events, no duplicates, eclipses against NASA's list, countdown, local time, place change, event page, save, .ics, filters, month and year views, Arabic, top-bar button, search, a failing calculation. |
| `events-place-offline-layout.js` | Use my location (allowed and refused), offline with the service worker, layouts on iPad, iPhone and a 320 px phone in English and Arabic. |
| `export.js` | My night schedule downloads: CSV, PNG, PDF. |
