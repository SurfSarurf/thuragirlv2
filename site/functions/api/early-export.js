// GET /api/early-export — the early-access list for the team's weekly sign-up email. Read-only.
//
// Needs "Authorization: Bearer <key>". The key itself is never stored here: only its SHA-256
// fingerprint is listed below, so this file can be public. The key lives in the Google Apps Script
// that sends the weekly email (it makes the key and prints the fingerprint). To switch a key off,
// remove its line and deploy. With no fingerprints listed, the address answers 404 to everyone.
//
// Answers { ok, count, rows: [...] }, oldest first. The questionnaire token is never returned,
// and addresses at example.com (test rows) are left out.

const KEY_FINGERPRINTS = [
  // "64 hex characters", one line per key
  "df2df9d363bc25e31af1da9fa634b831e59173b57e0819bfe998a2693242e8bf", // weekly sign-up email, added 2 Dec 2026
];

const FIELDS = [
  "email",
  "signed_up_at",
  "name",
  "company_name",
  "phone",
  "line_id",
  "biz_type",
  "years",
  "vat",
  "books",
  "app",
  "ref_code",
  "plan",
  "lang",
  "country",
  "answered_at",
];

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Same time whether the first or the last character differs.
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function onRequestGet({ request, env }) {
  // A wrong or missing key looks the same as a page that is not there.
  const notFound = () => json({ error: "not found" }, 404);
  if (!KEY_FINGERPRINTS.length) return notFound();

  const m = /^Bearer ([A-Za-z0-9_-]{32,128})$/.exec(request.headers.get("Authorization") || "");
  if (!m) return notFound();
  const got = await sha256Hex(m[1]);
  let ok = false;
  for (const want of KEY_FINGERPRINTS) if (sameText(got, String(want).toLowerCase())) ok = true;
  if (!ok) return notFound();

  if (!env.DB) return json({ error: "unavailable" }, 503);
  try {
    // Only ask for columns the table really has, so an older table still exports.
    const have = new Set(((await env.DB.prepare("PRAGMA table_info(early_access)").all()).results || []).map((r) => r.name));
    if (!have.size) return json({ ok: true, count: 0, rows: [] });
    const cols = FIELDS.filter((f) => have.has(f));
    const res = await env.DB
      .prepare(`SELECT ${cols.join(", ")} FROM early_access WHERE email NOT LIKE '%@example.com' ORDER BY signed_up_at`)
      .all();
    const rows = (res.results || []).map((r) => {
      const o = {};
      for (const f of FIELDS) o[f] = r[f] == null ? null : r[f];
      return o;
    });
    return json({ ok: true, count: rows.length, rows });
  } catch (e) {
    console.error("early_access export failed", e && e.message);
    return json({ error: "unavailable" }, 503);
  }
}
