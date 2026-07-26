# HackTrail

**Find what's worth applying to, and exactly how to get there.**

HackTrail is a single-page finder for hackathons and tech events across India — built to fix the gap between a hand-curated event list (which can never cover every small college fest) and a live search (which surfaces everything, at the cost of trust). It does both.

🔗 **Live site:**(https://hacktrail.vercel.app/)

---

## Features

- **State-first filtering** — pick a state, or leave it on "All States" to see everything.
- **Proximity sort** — opt in to location access and every event re-sorts by real distance from you (Haversine, straight-line).
- **Date-range picker** — your own window instead of a fixed 30 days, defaulting to today → +30 days.
- **Level & category tags** — filter by Beginner/Intermediate/Advanced and by AI/ML, Web3, Sustainability, Space, Fintech, or General.
- **Live data feed with fallback** — event data can be swapped for a live Google Sheet feed (via `opensheet.elk.sh`); if the feed is unset or unreachable, the site silently falls back to a hand-verified dataset baked into the page.
- **Multi-platform live search** — when no dedicated event is verified for a state, direct scoped search links open for Unstop, Devfolio, HackerEarth, and Reskilll.
- **Shareable filter links** — "Copy share link" encodes state/date/level/category into the URL so a filtered view can be bookmarked or sent to someone else.
- **Notify me** — email signup (wired to a form backend of your choice, e.g. Formspree) for alerts when a new event matches saved filters.
- **Past events** — anything that's already wrapped up gets its own section with a "Notify me when this returns" prompt.
- **Road trip estimates** — rough one-way fuel/bus/train cost and a budget-stay ballpark per event, alongside real Google Maps directions and bus/train search links.
- **Social proof** — a lightweight "I'm interested" counter per event, stored per-browser.
- **Light/dark theme toggle**, card entrance animation, and a `G` keyboard shortcut for location sort.

## Tech

Plain HTML/CSS/JS — no build step, no framework, no dependencies beyond Google Fonts. Everything lives in `index.html`.

## Running locally

Just open `index.html` in a browser. Geolocation requires a secure context (`https://` or `localhost`), so for the location-sort feature to work locally, serve it rather than opening the file directly:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploying

Deploys as a static site with zero configuration on Netlify or Vercel — import this repo, no build command needed. See `hacktrail-deployment-guide.md` (if included) for the full walkthrough, including how to wire up the live Google Sheet data feed and the Formspree notify-me endpoint.

## Data

The baked-in event list is hand-verified against each organiser's own page — no scraped or invented contact details. It will never be exhaustive; that's what the live-search links and the optional live data feed are for.

## Disclaimer

Distances are straight-line estimates. Road-trip costs are rough ballparks, not live pricing. Always confirm details on the organiser's official page before applying or booking travel.

---

_A personal project by [vishweshwaranbalasundaram](https://github.com/vishweshwaranbalasundaram)._
