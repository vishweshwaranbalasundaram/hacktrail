#!/usr/bin/env node
// Pulls open hackathon listings from Unstop, Devfolio and Devpost, normalises
// them into HackTrail's event shape and writes data/events.json.
// Runs once a day from .github/workflows/refresh-events.yml. No dependencies.
//
// If a source fails, its events from the previous run are kept (as long as
// they haven't ended), so one broken source never empties the page.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { locate, INDIA_CENTER } from "./india-places.mjs";

const OUT = new URL("../data/events.json", import.meta.url);
const REPORT = new URL("../data/fetch-report.json", import.meta.url);
const UA = "HackTrail/1.0 (+https://hacktrail.vercel.app; daily listing refresh)";
const TODAY = new Date().toISOString().slice(0, 10);
const MAX_PAGES = 6;
const report = { startedAt: new Date().toISOString(), sources: {} };

// ---------- helpers ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function getJson(url, opts = {}) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        ...opts,
        headers: { "user-agent": UA, accept: "application/json", ...(opts.headers || {}) },
        signal: AbortSignal.timeout(25000)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (e) { lastErr = e; await sleep(1500 * (attempt + 1)); }
  }
  throw lastErr;
}

// Plain text only: strip tags and entities so nothing from a listing can
// inject markup into the page.
function clean(v, max = 220) {
  if (v === null || v === undefined) return null;
  let s = String(v)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"').replace(/&lt;|&gt;/g, " ").replace(/&#\d+;/g, " ")
    .replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();
  if (!s) return null;
  return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
}

function safeUrl(u, allowedHosts) {
  try {
    const url = new URL(u);
    if (url.protocol !== "https:") return null;
    if (!allowedHosts.some(h => url.hostname === h || url.hostname.endsWith("." + h))) return null;
    return url.toString();
  } catch { return null; }
}

function isoDate(v) {
  if (!v) return null;
  const d = new Date(typeof v === "number" && v < 1e12 ? v * 1000 : v);
  if (isNaN(d)) return null;
  // Shift to IST so a midnight-IST deadline doesn't land on the previous day.
  return new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
}

const CATEGORY_RULES = [
  ["AI/ML", /\b(ai|a\.i\.|ml|machine learning|artificial intelligence|genai|gen ai|llm|deep learning|data science|computer vision|nlp|agentic|agents?)\b/i],
  ["Web3", /\b(web3|web 3|blockchain|crypto|defi|nft|ethereum|solana|polygon|dao|smart contract)\b/i],
  ["Fintech", /\b(fintech|finance|banking|payments?|upi|insurtech)\b/i],
  ["Sustainability", /\b(sustainab\w*|climate|green|environment\w*|energy|agri\w*|clean ?tech|sdg)\b/i],
  ["Space", /\b(space|satellite|isro|aerospace|astro\w*|rocket)\b/i]
];
function category(text) {
  for (const [name, re] of CATEGORY_RULES) if (re.test(text)) return name;
  return "General";
}
// Collect short strings from nested tag/theme/skill objects for keyword matching.
function words(x, depth = 0) {
  if (x == null || depth > 3) return "";
  if (typeof x === "string") return x.length < 80 ? x : "";
  if (Array.isArray(x)) return x.map(v => words(v, depth + 1)).join(" ");
  if (typeof x === "object") return Object.values(x).map(v => words(v, depth + 1)).join(" ");
  return "";
}

function level(text) {
  if (/\b(beginner|first[- ]timer|newbie|freshers?|school students?)\b/i.test(text)) return "Beginner";
  if (/\b(advanced|expert|professionals? only)\b/i.test(text)) return "Advanced";
  return "Intermediate";
}

function place(isOnline, ...locParts) {
  if (isOnline) {
    return { mode: "Online", state: "All India", city: "Online", venue: "Online", lat: INDIA_CENTER[0], lng: INDIA_CENTER[1], online: true };
  }
  const loc = locate(...locParts);
  const seenPart = new Set();
  const venueParts = locParts.filter(Boolean).join(", ").split(",").map(p => p.trim())
    .filter(p => p && !seenPart.has(p.toLowerCase()) && seenPart.add(p.toLowerCase()));
  const venue = clean(venueParts.join(", "), 120) || "Venue on the official page";
  if (!loc) {
    return { mode: "Offline", state: "All India", city: clean(locParts.find(Boolean), 60) || "TBA", venue, lat: INDIA_CENTER[0], lng: INDIA_CENTER[1], online: false, approxLocation: true };
  }
  return { mode: "Offline", state: loc.state, city: loc.city || loc.state, venue, lat: loc.lat, lng: loc.lng, online: false };
}

function finish(ev) {
  ev.endDate = ev.endDate || ev.startDate;
  ev.regDeadline = ev.regDeadline || ev.endDate;
  ev.closed = ev.regDeadline < TODAY;
  ev.verified = false;
  ev.live = true;
  ev.accommodation = { provided: false };
  return ev;
}

// ---------- Unstop ----------
async function fromUnstop() {
  const out = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = `https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=30&oppstatus=open&page=${page}`;
    const j = await getJson(url);
    const list = j?.data?.data || [];
    if (page === 1 && list[0]) report.sources.unstop_sampleKeys = Object.keys(list[0]);
    for (const o of list) {
      const addr = o.address_with_country_logo || {};
      const country = addr.country?.name || addr.country || "";
      if (country && !/india/i.test(String(country))) continue;
      const isOnline = String(o.region || "").toLowerCase() === "online";
      const link = safeUrl(o.seo_url || (o.public_url ? `https://unstop.com/${String(o.public_url).replace(/^\//, "")}` : null), ["unstop.com"]);
      const startDate = isoDate(o.start_date) || isoDate(o.regnRequirements?.start_regn_dt);
      const endDate = isoDate(o.end_date);
      if (!link || !startDate) continue;
      const text = `${o.title} ${words(o.filters)} ${words(o.tags)} ${words(o.required_skills)} ${words(o.workfunction)}`;
      const cash = (o.prizes || []).map(p => Number(p?.cash) || 0).reduce((a, b) => a + b, 0);
      const fee = o.isPaid === true || Number(o.regn_fees || o.fees || 0) > 0 ? "Paid — see the listing" : "Free";
      const team = o.regnRequirements?.max_team_size
        ? `${o.regnRequirements.min_team_size || 1}–${o.regnRequirements.max_team_size} per team` : "See listing";
      out.push(finish({
        id: `unstop-${o.id}`, source: "Unstop",
        name: clean(o.title, 140), org: clean(o.organisation?.name, 100) || "Organiser on Unstop",
        type: "Hackathon",
        ...place(isOnline, addr.address, addr.city, addr.state),
        // Unstop's listing API gives registration dates and the end date, not
        // the event's own start, so the card says "runs until" for these.
        startDate, endDate, regDeadline: isoDate(o.regnRequirements?.end_regn_dt),
        datesApprox: !isoDate(o.start_date),
        prize: cash > 0 ? `₹${cash.toLocaleString("en-IN")} in prizes` : "See the official listing",
        teamSize: team, fee, link,
        level: level(text), category: category(text)
      }));
    }
    const last = j?.data?.last_page || 1;
    if (page >= last) break;
    await sleep(800);
  }
  return out;
}

// ---------- Devfolio ----------
async function fromDevfolio() {
  const out = [];
  let lastErr = null, anyOk = false;
  for (const type of ["application_open", "upcoming"]) {
    let j;
    try {
      j = await getJson("https://api.devfolio.co/api/search/hackathons", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type, from: 0, size: 100 })
      });
      anyOk = true;
    } catch (e) { lastErr = e; continue; }
    const hits = j?.hits?.hits || [];
    if (hits[0] && !report.sources.devfolio_sampleKeys) report.sources.devfolio_sampleKeys = Object.keys(hits[0]._source || {});
    for (const h of hits) {
      const s = h._source || {};
      if (s.country && !/india/i.test(s.country) && !s.is_online) continue;
      const startDate = isoDate(s.starts_at);
      const slug = String(s.slug || "").replace(/[^a-z0-9-]/gi, "");
      if (!startDate || !slug) continue;
      const text = `${s.name} ${s.tagline || ""} ${words(s.themes)} ${words(s.hashtags)}`;
      const host = Array.isArray(s.hosted_by) ? s.hosted_by[0] : s.hosted_by;
      const hostName = typeof host === "string" ? host : (host?.name || host?.organization?.name);
      const setting = s.hackathon_setting || s.settings || {};
      out.push(finish({
        id: `devfolio-${slug}`, source: "Devfolio",
        name: clean(s.name, 140), org: clean(hostName, 100) || "Listed on Devfolio",
        type: "Hackathon",
        ...place(!!s.is_online, s.location, s.city, s.state),
        startDate, endDate: isoDate(s.ends_at), regDeadline: isoDate(setting.reg_ends_at),
        prize: "See the official page",
        teamSize: (s.team_size || setting.max_team_size) && Number(s.team_size || setting.max_team_size) > 0
          ? `${Number(s.team_min) > 0 ? s.team_min + "–" : "Up to "}${s.team_size || setting.max_team_size} per team` : "See official page",
        fee: "Free", link: `https://${slug}.devfolio.co/`,
        note: clean(s.tagline, 200),
        level: level(text), category: category(text)
      }));
    }
    await sleep(800);
  }
  if (!anyOk) throw lastErr;
  return out;
}

// ---------- Devpost (India venues + online events) ----------
const MONTHS = { jan:0, feb:1, mar:2, apr:3, may:4, jun:5, jul:6, aug:7, sep:8, oct:9, nov:10, dec:11 };
function devpostDates(str) {
  // e.g. "Dec 10 - Jan 20, 2027" or "Jan 05 - 20, 2027"
  const m = String(str || "").match(/([A-Za-z]{3})\w*\s+(\d{1,2})\s*-\s*(?:([A-Za-z]{3})\w*\s+)?(\d{1,2}),\s*(\d{4})/);
  if (!m) return null;
  const endYear = +m[5], sm = MONTHS[m[1].toLowerCase()], em = m[3] ? MONTHS[m[3].toLowerCase()] : sm;
  if (sm === undefined || em === undefined) return null;
  const startYear = sm > em ? endYear - 1 : endYear;
  const f = (y, mo, d) => `${y}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return { start: f(startYear, sm, +m[2]), end: f(endYear, em, +m[4]) };
}
async function fromDevpost() {
  const out = [];
  for (let page = 1; page <= 4; page++) {
    const j = await getJson(`https://devpost.com/api/hackathons?status[]=open&status[]=upcoming&order_by=deadline&page=${page}`);
    const list = j?.hackathons || [];
    if (page === 1 && list[0]) report.sources.devpost_sampleKeys = Object.keys(list[0]);
    for (const h of list) {
      const loc = h.displayed_location?.location || "";
      const isOnline = /online/i.test(loc) || h.displayed_location?.icon === "globe";
      if (!isOnline && !/india/i.test(loc)) continue;
      if (h.invite_only) continue;
      const dates = devpostDates(h.submission_period_dates);
      const link = safeUrl(h.url, ["devpost.com"]);
      if (!dates || !link) continue;
      const text = `${h.title} ${words(h.themes)}`;
      const prize = (clean(h.prize_amount, 40) || "").replace(/([$₹€£])\s+/, "$1");
      out.push(finish({
        id: `devpost-${h.id}`, source: "Devpost",
        name: clean(h.title, 140), org: clean(h.organization_name, 100) || "Listed on Devpost",
        type: "Hackathon",
        ...place(isOnline, loc),
        startDate: dates.start, endDate: dates.end, regDeadline: dates.end,
        prize: prize && /\d/.test(prize) && !/^\D*0$/.test(prize) ? `${prize} in prizes` : "See the official page",
        teamSize: "See official page", fee: "Free", link,
        level: level(text), category: category(text)
      }));
    }
    if (list.length === 0) break;
    await sleep(800);
  }
  // Devpost lists hundreds of global online events; keep the 40 with the
  // nearest deadlines plus every India venue.
  const india = out.filter(e => !e.online);
  const online = out.filter(e => e.online).sort((a, b) => a.regDeadline.localeCompare(b.regDeadline)).slice(0, 40);
  return [...india, ...online];
}

// ---------- run ----------
const SOURCES = { Unstop: fromUnstop, Devfolio: fromDevfolio, Devpost: fromDevpost };

let previous = { events: [] };
try { previous = JSON.parse(await readFile(OUT, "utf8")); } catch {}

const all = [];
const sourceStatus = {};
for (const [name, fn] of Object.entries(SOURCES)) {
  try {
    const evs = (await fn()).filter(e => e.name && e.endDate >= TODAY);
    if (evs.length === 0) throw new Error("returned 0 usable events");
    all.push(...evs);
    sourceStatus[name] = { ok: true, count: evs.length, fetchedAt: new Date().toISOString() };
  } catch (err) {
    const kept = (previous.events || []).filter(e => e.source === name && e.endDate >= TODAY);
    all.push(...kept);
    const prevStatus = previous.sources?.[name] || {};
    sourceStatus[name] = { ok: false, count: kept.length, error: String(err.message || err).slice(0, 200), fetchedAt: prevStatus.fetchedAt || null };
    console.warn(`[${name}] failed: ${err.message} — kept ${kept.length} events from last run`);
  }
}

// De-duplicate the same event listed on two platforms (same name + start).
const seen = new Set();
const events = all.filter(e => {
  const key = `${e.name.toLowerCase().replace(/[^a-z0-9]/g, "")}|${e.startDate}`;
  if (seen.has(key)) return false;
  seen.add(key); return true;
}).sort((a, b) => a.startDate.localeCompare(b.startDate));

// Remember when each listing first appeared, for the weekly "new events" email.
const firstSeenById = new Map((previous.events || []).map(e => [e.id, e.firstSeen]));
for (const e of events) e.firstSeen = firstSeenById.get(e.id) || TODAY;

const anyOk = Object.values(sourceStatus).some(s => s.ok);
const payload = {
  updatedAt: anyOk ? new Date().toISOString() : (previous.updatedAt || null),
  sources: sourceStatus,
  events
};

await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(OUT, JSON.stringify(payload, null, 1) + "\n");
report.finishedAt = new Date().toISOString();
report.sources = { ...report.sources, ...sourceStatus };
await writeFile(REPORT, JSON.stringify(report, null, 1) + "\n");
console.log(`Wrote ${events.length} events`, JSON.stringify(sourceStatus));
if (!anyOk) { console.error("Every source failed; kept previous data."); process.exitCode = 0; }
