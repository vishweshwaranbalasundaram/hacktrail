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
- **Live data, refreshed daily** — a GitHub Action runs every morning at 6 AM IST, pulls open hackathons from Unstop, Devfolio and Devpost (India venues + online), drops anything that has ended and writes `data/events.json`. The page shows when it was last updated. If one source fails, that source's last good listings are kept; if the whole feed is unreachable, the page falls back to the hand-verified list baked into `index.html`.
- **Multi-platform live search** — when no dedicated event is verified for a state, direct scoped search links open for Unstop, Devfolio, HackerEarth, and Reskilll.
- **Shareable filter links** — "Copy share link" encodes state/date/level/category into the URL so a filtered view can be bookmarked or sent to someone else.
- **Save events** — tap ☆ Save on any card; saved events get their own section at the top.
- **Accounts** — sign in with email + password, a 6-digit email code or a magic link; forgot/reset password; profile settings (college, city, state, interests, password, delete account). Built on Supabase Auth.
- **Email reminders** — opt in to reminders 3 days and 1 day before a saved event's deadline, and a Monday email with new events for your filters. Every email has an unsubscribe link. Setup: [docs/accounts-setup.md](docs/accounts-setup.md).
- **Deadline countdown** — "Closes today", "3 days left" on every card.
- **Add to calendar** — put any deadline in Google Calendar or download an .ics file (with a 2-day alarm).
- **Search, mode and free-entry filters** — find by name, college or city; online/offline; free only.
- **Past events** — anything that's already wrapped up gets its own section with a "Notify me when this returns" prompt.
- **Road trip estimates** — rough one-way fuel/bus/train cost and a budget-stay ballpark per event, alongside real Google Maps directions and bus/train search links.
- **Social proof** — a lightweight "I'm interested" counter per event, stored per-browser.
- **Intro animation** (once per visit, skippable, off for reduced-motion users), **light/dark theme toggle**, card entrance animation, and a `G` keyboard shortcut for location sort.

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

Live listings come from `scripts/fetch-events.mjs` (no dependencies, Node 20+). Run it yourself with `node scripts/fetch-events.mjs`, or trigger **Actions → Refresh hackathon data → Run workflow** on GitHub. City/state coordinates for distance sorting come from `scripts/india-places.mjs` and are approximate. Live listings are tagged "Live · <source>" and aren't hand-checked, so always open the official page before applying.

The baked-in event list is hand-verified against each organiser's own page — no scraped or invented contact details. It will never be exhaustive; that's what the live-search links and the optional live data feed are for.

## Disclaimer

Distances are straight-line estimates. Road-trip costs are rough ballparks, not live pricing. Always confirm details on the organiser's official page before applying or booking travel.

---

_A personal project by [vishweshwaranbalasundaram](https://github.com/vishweshwaranbalasundaram)._
