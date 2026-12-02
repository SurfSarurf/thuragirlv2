// POST /api/early — the early-access list, kept in the Cloudflare D1 database bound as DB.
// View the list in Cloudflare: Storage & databases > D1 > thuragirl-waitlist > early_access.
//
// Two kinds of request, both JSON:
//   1. { email, plan?, lang?, ref? }      saves the email. Answers with { ok, token? }.
//   2. { email, token, answers: {...} }   adds the short questionnaire to that email's row.
//
// The token is handed out with step 1 and is needed for step 2, so knowing somebody's email is not
// enough to overwrite what they told us. An email that already has answers gets no new token.
// The table and any columns it lacks are created on first use.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PLANS = ["Standard", "Pro"];

// Tap-to-answer questions: only these values are stored.
const CHOICES = {
  biz_type: ["shop", "food", "services", "trading", "other"],
  years: ["lt1", "1to3", "gt3"],
  vat: ["yes", "no", "unsure"],
  books: ["me", "firm", "team", "nobody"],
  app: ["flowaccount", "peak", "excel", "paper", "other"],
};
// Typed answers and their longest length. "biz" is the company name ("company" is the honeypot).
const TEXTS = { name: 80, biz: 120, line: 60 };
// Phone arrives in international form (+66812345678); anything else is dropped.
const PHONE = /^\+[1-9]\d{6,14}$/;

const COLUMNS = {
  plan: "TEXT",
  lang: "TEXT",
  country: "TEXT",
  ref_code: "TEXT",
  token: "TEXT",
  name: "TEXT",
  company_name: "TEXT",
  phone: "TEXT",
  line_id: "TEXT",
  biz_type: "TEXT",
  years: "TEXT",
  vat: "TEXT",
  books: "TEXT",
  app: "TEXT",
  answered_at: "TEXT",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// One line of plain text: no control characters, single spaces, trimmed, cut to max.
function text(v, max) {
  if (typeof v !== "string") return null;
  const s = v
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
  return s || null;
}

// Friend or referral code: letters, digits, dash and underscore, stored in capitals.
function refCode(v) {
  if (typeof v !== "string") return null;
  const s = v.trim().toUpperCase();
  return /^[A-Z0-9_-]{2,24}$/.test(s) ? s : null;
}

async function ensureTable(db) {
  await db
    .prepare("CREATE TABLE IF NOT EXISTS early_access (email TEXT PRIMARY KEY, plan TEXT, lang TEXT, country TEXT, signed_up_at TEXT NOT NULL)")
    .run();
  const have = new Set(((await db.prepare("PRAGMA table_info(early_access)").all()).results || []).map((r) => r.name));
  for (const [name, type] of Object.entries(COLUMNS)) {
    if (have.has(name)) continue;
    try {
      await db.prepare(`ALTER TABLE early_access ADD COLUMN ${name} ${type}`).run();
    } catch (e) {
      // two first requests at once: the other one added it
      if (!/duplicate column/i.test(String(e && e.message))) throw e;
    }
  }
}

// Runs fn; if the table or a column is missing, creates what is missing and runs it once more.
async function withTable(db, fn) {
  try {
    return await fn();
  } catch (e) {
    if (!/no such table|no such column|has no column/i.test(String(e && e.message))) throw e;
    await ensureTable(db);
    return await fn();
  }
}

async function signUp(db, b, email, request) {
  const plan = PLANS.includes(b.plan) ? b.plan : null;
  const lang = b.lang === "th" ? "th" : "en";
  const country = (request.cf && request.cf.country) || null;
  const ref = refCode(b.ref);
  const token = crypto.randomUUID();
  const row = await withTable(db, () =>
    db
      .prepare(
        "INSERT INTO early_access (email, plan, lang, country, signed_up_at, ref_code, token) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) " +
          "ON CONFLICT(email) DO UPDATE SET plan = COALESCE(excluded.plan, early_access.plan), " +
          "ref_code = COALESCE(early_access.ref_code, excluded.ref_code), " +
          "token = CASE WHEN early_access.answered_at IS NULL THEN excluded.token ELSE early_access.token END " +
          "RETURNING token, answered_at"
      )
      .bind(email, plan, lang, country, new Date().toISOString(), ref, token)
      .first()
  );
  // Already answered: no token, so the page goes straight to "you're on the list".
  return json(row && !row.answered_at && row.token === token ? { ok: true, token } : { ok: true });
}

async function saveAnswers(db, b, email) {
  const token = typeof b.token === "string" ? b.token : "";
  if (!/^[0-9a-f-]{36}$/.test(token)) return json({ error: "bad" }, 400);
  const a = b.answers;
  if (!a || typeof a !== "object" || Array.isArray(a)) return json({ error: "bad" }, 400);

  const v = {};
  for (const [k, max] of Object.entries(TEXTS)) v[k] = text(a[k], max);
  for (const [k, list] of Object.entries(CHOICES)) v[k] = list.includes(a[k]) ? a[k] : null;
  const phone = typeof a.phone === "string" && PHONE.test(a.phone) ? a.phone : null;
  const ref = refCode(a.ref);

  const res = await withTable(db, () =>
    db
      .prepare(
        "UPDATE early_access SET name = ?3, company_name = ?4, phone = ?5, line_id = ?6, biz_type = ?7, years = ?8, vat = ?9, books = ?10, app = ?11, " +
          "ref_code = COALESCE(?12, ref_code), answered_at = ?13 WHERE email = ?1 AND token = ?2 AND answered_at IS NULL"
      )
      .bind(email, token, v.name, v.biz, phone, v.line, v.biz_type, v.years, v.vat, v.books, v.app, ref, new Date().toISOString())
      .run()
  );
  if (!res.meta || !res.meta.changes) return json({ error: "token" }, 403);
  return json({ ok: true });
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) return json({ error: "origin" }, 403);
    } catch {
      return json({ error: "origin" }, 403);
    }
  }
  if (!(request.headers.get("Content-Type") || "").includes("application/json")) return json({ error: "bad" }, 400);
  if (Number(request.headers.get("Content-Length") || 0) > 4096) return json({ error: "bad" }, 400);

  let b;
  try {
    const raw = await request.text();
    if (raw.length > 4096) return json({ error: "bad" }, 400);
    b = JSON.parse(raw);
  } catch {
    return json({ error: "bad" }, 400);
  }
  if (!b || typeof b !== "object") return json({ error: "bad" }, 400);
  // honeypot field that people never see: bots fill it, so pretend success and save nothing
  if (b.company) return json({ ok: true });

  const email = String(b.email || "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return json({ error: "bad" }, 400);

  if (!env.DB) return json({ error: "unavailable" }, 503);
  try {
    return b.answers !== undefined ? await saveAnswers(env.DB, b, email) : await signUp(env.DB, b, email, request);
  } catch (e) {
    console.error("early_access write failed", e && e.message);
    return json({ error: "unavailable" }, 503);
  }
}
