#!/usr/bin/env node
// Sends HackTrail's opt-in emails. Runs daily after the data refresh.
//  - Deadline reminders: 3 days and 1 day before a saved event's last date
//    to apply, only for users who turned reminders on.
//  - Monday email: new events matching the user's chosen filters, only for
//    users who turned it on.
// Every email has an unsubscribe link. Nothing is sent twice (reminders_sent).
//
// Needs these GitHub Actions secrets (skips quietly if any is missing):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SMTP_HOST, SMTP_PORT, SMTP_USER,
//   SMTP_PASS, MAIL_FROM   (optional: SITE_URL, DRY_RUN=1)

import { readFile } from "node:fs/promises";

const env = process.env;
const SITE = (env.SITE_URL || "https://hacktrail.vercel.app").replace(/\/$/, "");
const DRY = env.DRY_RUN === "1";
const MAX_EMAILS = Number(env.MAX_EMAILS || 400); // stay under Gmail's daily limit
const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", ...(DRY ? [] : ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"])];
const missing = required.filter(k => !env[k]);
if (missing.length) {
  console.log(`Reminder emails not set up yet (missing ${missing.join(", ")}). Skipping.`);
  process.exit(0);
}

const istNow = new Date(Date.now() + 5.5 * 3600e3);
const TODAY = istNow.toISOString().slice(0, 10);
const IS_MONDAY = istNow.getUTCDay() === 1 || env.FORCE_DIGEST === "1";

// ---------- Supabase REST (service role, server-side only) ----------
const API = env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1";
const H = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "content-type": "application/json" };
async function db(path, opts = {}) {
  const res = await fetch(API + path, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  if (!res.ok) throw new Error(`Supabase ${res.status} on ${path.split("?")[0]}: ${(await res.text()).slice(0, 200)}`);
  return res.status === 204 ? null : res.json();
}
async function all(path) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const rows = await db(path, { headers: { range: `${from}-${from + 999}` } });
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

// ---------- helpers ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ALLOWED_HOSTS = ["unstop.com", "devfolio.co", "devpost.com", "reskilll.com", "sih.gov.in", "mitindia.com", "hackindia.org", "hack2skill.com"];
function safeLink(u) {
  try {
    const url = new URL(u);
    if (url.protocol !== "https:") return null;
    return ALLOWED_HOSTS.some(h => url.hostname === h || url.hostname.endsWith("." + h)) ? url.toString() : null;
  } catch { return null; }
}
const daysUntil = iso => Math.round((new Date(iso + "T00:00:00Z") - new Date(TODAY + "T00:00:00Z")) / 864e5);
const fmt = iso => new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function eventRow(e, extra = "") {
  const link = safeLink(e.link);
  const title = link ? `<a href="${esc(link)}" style="color:#8a6a1f;font-weight:600;text-decoration:none">${esc(e.name)}</a>` : `<b>${esc(e.name)}</b>`;
  const where = e.online ? "Online" : [e.city, e.state].filter(x => x && x !== "All India").join(", ");
  return `<tr><td style="padding:12px 0;border-bottom:1px solid #eee;font-family:Arial,sans-serif;font-size:14px;line-height:1.5">
    ${title}<br><span style="color:#666">${esc(where || "See listing")} · last date to apply ${esc(fmt(e.regDeadline))}${extra}</span></td></tr>`;
}
function layout(heading, rowsHtml, token, why) {
  const unsub = `${SITE}/unsubscribe.html?token=${encodeURIComponent(token)}`;
  return `<!doctype html><html><body style="margin:0;background:#f5f3ee;padding:24px">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:24px">
  <tr><td style="font-family:Arial,sans-serif"><div style="font-size:13px;letter-spacing:2px;color:#8a6a1f;font-weight:700">HACKTRAIL</div>
  <h1 style="font-size:20px;margin:8px 0 4px;color:#1b1c22">${esc(heading)}</h1></td></tr>
  <tr><td><table role="presentation" width="100%">${rowsHtml}</table></td></tr>
  <tr><td style="font-family:Arial,sans-serif;font-size:12px;color:#888;padding-top:18px;line-height:1.6">
    ${esc(why)} Always confirm details on the organiser's page.<br>
    <a href="${esc(SITE)}" style="color:#888">Open HackTrail</a> · <a href="${esc(unsub)}" style="color:#888">Unsubscribe</a>
  </td></tr></table></body></html>`;
}
function textVersion(heading, events, token, why) {
  return `${heading}\n\n` + events.map(e => `- ${e.name} — last date to apply ${fmt(e.regDeadline)}\n  ${safeLink(e.link) || SITE}`).join("\n") +
    `\n\n${why}\nUnsubscribe: ${SITE}/unsubscribe.html?token=${token}\n`;
}

// ---------- load data ----------
const feed = JSON.parse(await readFile(new URL("../data/events.json", import.meta.url), "utf8"));
const liveById = new Map(feed.events.map(e => [e.id, e]));

const profiles = await all("/profiles?select=id,email,reminders_enabled,digest_enabled,digest_state,digest_category,digest_level,unsubscribe_token&or=(reminders_enabled.eq.true,digest_enabled.eq.true)");
console.log(`${profiles.length} users have emails turned on.`);
if (!profiles.length) process.exit(0);

const ids = profiles.map(p => p.id);
const saved = [], sent = [];
for (let i = 0; i < ids.length; i += 100) {
  const list = ids.slice(i, i + 100).join(",");
  saved.push(...await all(`/saved_events?select=user_id,event_id,event&user_id=in.(${list})`));
  sent.push(...await all(`/reminders_sent?select=user_id,event_id,kind&user_id=in.(${list})`));
}
const sentKey = new Set(sent.map(r => `${r.user_id}|${r.event_id}|${r.kind}`));

let transport = null;
if (!DRY) {
  const nodemailer = (await import("nodemailer")).default;
  transport = nodemailer.createTransport({
    host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 587), secure: Number(env.SMTP_PORT) === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS }
  });
}

let count = 0;
async function send(p, subject, heading, events, why, marks) {
  if (count >= MAX_EMAILS) { console.warn("Daily email cap reached; the rest go tomorrow."); return; }
  const html = layout(heading, events.map(e => e._row).join(""), p.unsubscribe_token, why);
  const text = textVersion(heading, events, p.unsubscribe_token, why);
  const unsub = `${SITE}/unsubscribe.html?token=${p.unsubscribe_token}`;
  if (DRY) {
    console.log(`[dry run] to=${p.email.replace(/(.).*@/, "$1***@")} subject="${subject}" events=${events.length}`);
  } else {
    await transport.sendMail({ from: env.MAIL_FROM, to: p.email, subject, html, text, headers: { "List-Unsubscribe": `<${unsub}>` } });
  }
  count++;
  if (!DRY) {
    await db("/reminders_sent", { method: "POST", headers: { prefer: "resolution=ignore-duplicates" }, body: JSON.stringify(marks) });
  }
}

for (const p of profiles) {
  try {
    // --- deadline reminders ---
    if (p.reminders_enabled) {
      const due = [];
      const marks = [];
      for (const s of saved.filter(s => s.user_id === p.id)) {
        // Prefer today's feed; fall back to what the user saved (only the
        // name/deadline are used, and links must be on a known listing site).
        const e = liveById.get(s.event_id) || s.event || {};
        if (!e.name || !e.regDeadline) continue;
        const d = daysUntil(e.regDeadline);
        const kind = d === 1 || d === 0 ? "d1" : (d === 3 || d === 2) ? "d3" : null;
        if (!kind || sentKey.has(`${p.id}|${s.event_id}|${kind}`)) continue;
        if (kind === "d3" && sentKey.has(`${p.id}|${s.event_id}|d1`)) continue;
        due.push({ ...e, _row: eventRow(e, d === 0 ? " · <b style=\"color:#c0392b\">closes today</b>" : d === 1 ? " · <b style=\"color:#c0392b\">closes tomorrow</b>" : ` · ${d} days left`) });
        marks.push({ user_id: p.id, event_id: s.event_id, kind });
      }
      if (due.length) {
        const first = due[0].name.length > 50 ? due[0].name.slice(0, 49) + "…" : due[0].name;
        const subject = due.length === 1 ? `Deadline soon: ${first}` : `${due.length} saved hackathons close soon`;
        await send(p, subject, "Applications closing soon", due, "You're getting this because you turned on deadline reminders for events you saved on HackTrail.", marks);
      }
    }
    // --- Monday email ---
    if (p.digest_enabled && IS_MONDAY) {
      const key = `digest-${TODAY}`;
      if (!sentKey.has(`${p.id}|${key}|digest`)) {
        const weekAgo = new Date(new Date(TODAY + "T00:00:00Z").getTime() - 7 * 864e5).toISOString().slice(0, 10);
        const picks = feed.events.filter(e =>
          !e.closed && e.regDeadline >= TODAY && (e.firstSeen || TODAY) >= weekAgo &&
          (p.digest_state === "All States" || e.state === p.digest_state || e.state === "All India") &&
          (p.digest_category === "All Categories" || e.category === p.digest_category) &&
          (p.digest_level === "All Levels" || e.level === p.digest_level)
        ).sort((a, b) => a.regDeadline.localeCompare(b.regDeadline)).slice(0, 15);
        if (picks.length) {
          await send(p, `${picks.length} new hackathons for you this week`, "New on HackTrail this week",
            picks.map(e => ({ ...e, _row: eventRow(e) })),
            "You're getting this because you turned on the Monday email on HackTrail.",
            [{ user_id: p.id, event_id: key, kind: "digest" }]);
        }
      }
    }
  } catch (err) {
    console.error(`Failed for one user: ${err.message}`);
  }
}
console.log(`Sent ${count} email(s)${DRY ? " (dry run)" : ""}.`);
