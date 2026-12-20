# Backend TODO: what is mocked, and what the real app needs

Everything in this repository runs in the browser. This list covers each piece that is faked or kept in `localStorage`, where it lives in the code, and a suggested API to replace it. Endpoint names are proposals unless a section identifies a backend contract. Section 12 describes the local desk API.

General rules for the real build:
- All money is THB and stored as integer satang. Dates are ISO `YYYY-MM-DD` in Asia/Bangkok.
- Every company-scoped call carries `companyId`; one user can own several companies (`u.cos` in the prototype).
- PDPA: personal data (ID numbers, addresses, bank lines) must stay in a Thai or approved region, encrypted at rest, with an audit log of who read what.
- Replace each `localStorage` read/write with an API call. The front end already keeps all state on one user object (`me()` in `src/app1.js`), so a first pass can be `GET /me` on load and targeted `PATCH`/`POST` calls where `save()` is called today.

## 1. Owner accounts and sign-in
**Today:** `tg.v2` in `localStorage` holds `{ users: { email: user }, session: email }`. Passwords are hashed in the browser with SHA-256 plus a random salt (`digest`, `salt` in `src/app1.js`). Any tester can open DevTools and read it.
**Needs:**
- `POST /auth/signup` `{ name, email, password }`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/password/reset`, `POST /auth/password/change`.
- Server-side hashing (argon2id or bcrypt), rate limiting, email verification, HTTP-only session cookies or short-lived tokens with refresh.
- `GET /me` returns the user profile (name, nickname, email, phone, language, theme, notification settings) and their companies.
- `PATCH /me` for profile and preferences (`u.name u.nick u.phone u.lang u.theme u.notif`).
- **Password reset** (`openForgot`, `newPass` in `src/app89.js`): `POST /auth/password/reset { email }` always answers the same way, whether or not the account exists, and emails a one-time link valid for 30 minutes. `POST /auth/password/reset/confirm { token, password }` sets the new password and signs out other sessions. Today the test build skips the email and opens the link in place.
- **Accrual ledger** (`src/app41.js` is the browser stand-in): post invoices on issue, bills on bill date by kind (stock to inventory, expense, equipment to fixed assets), bank lines that settle a document as receipts/payments only; month-end stock counts (`u.stock = [{d, v}]`) drive COGS; VAT/WHT/SSO to liability accounts. Balance sheet and P&L endpoints with PDF; tax filings with status per form (specbook 8.5.1). Payment ↔ bank-line matching (specbook 8.4.1).
- **Chat history**: today `u.chatLog` (last 40) in the browser; store per user on the backend.
- **Daily brief** (`src/app891.js`): today `u.brief = { day, seen, keys, sum }` and `u.briefs` (last 14) live in the browser, and the day rolls over on the device clock. Production: build the brief server-side at about 6 am Bangkok time (`GET /companies/:id/briefs/today`, `POST .../briefs/:day/seen`, `GET .../briefs?limit=14`), keep the morning list's item keys so progress can be counted later, and send the LINE/email morning nudge from the same job.
- **Customer emails** (`knownEmail`, `rememberEmail` in `src/app5.js`): today a `u.cmail` map (customer name, lowercased, to email). Production: an email field on the contact record, `GET /companies/:id/contacts?name=` to suggest it on invoices and reminders, and save it when the owner types a new one.
- **Delete my account** (PDPA right to erasure; `openDelete` in `src/app89.js`): `DELETE /me` after re-authentication. It ends the plan in Beam with no further charge, deletes the sign-in, passkeys, TOTP, bank lines, invoices, files and team, keeps filed tax records for 5 years as the law requires, and emails a confirmation. Today it only removes the user from `localStorage`.
- **Demo** (`startDemo` in `src/app89.js`): `/dashboard/#/demo` creates a local demo user. The real app should serve a read-only shared demo company that resets nightly and never writes to the real database.

## 2. Passkeys (owner and auditor)
**Today:** real WebAuthn ceremonies run in the browser (`src/app6.js` `pkCreate`/`pkSignIn`; auditor side in `src/auditor.html`), but the challenge is random client-side and the result is only stored locally. Nothing verifies the signature.
**Needs:** server-issued challenges and verification (e.g. SimpleWebAuthn or a library in your stack).
- `POST /auth/passkey/register/options`, `POST /auth/passkey/register/verify`
- `POST /auth/passkey/login/options`, `POST /auth/passkey/login/verify`
- `GET /me/passkeys`, `DELETE /me/passkeys/:id`
- RP ID must be the production domain.

## 3. Two-step sign-in (TOTP)
**Today:** the TOTP secret is generated and checked in the browser (`totp`, `totpOk` in `src/app8.js`; same logic in `src/auditor.html`). Backup codes are kept locally.
**Needs:** secret generated and stored server-side (encrypted), code checked on the server.
- `POST /auth/2fa/setup` returns `otpauth://` URI, `POST /auth/2fa/enable` `{ code }`, `POST /auth/2fa/verify` (during login), `POST /auth/2fa/disable`, `POST /auth/2fa/backup-codes` (regenerate, shown once).

## 4. Database: companies, books and tasks
**Today:** all on the user object in `tg.v2`:
- Company: `u.company` (name, tax ID, address, type, VAT, SSO), `u.records` (directors, shareholders, capital, signing rule), `u.setup` (setup checklist), `u.cos` (other companies), `u.team` (staff and salaries), `u.invites`.
- Books: `u.banks` (accounts), `u.tx` (bank lines with category), `u.invoices`, `u.bills`, `u.rcpt` (receipt matched to a line), `u.matched`, `u.done` (tasks ticked), `u.requests`, `u.docs`.
- Registration of a new company: `u.reg` (names, objectives, capital, people, office, owner, applicant).
- VAT status from sign-up: `u.setup.vat` is `"Yes"`, `"No"` or `"Check"` (not sure). `POST /companies` takes `vatRegistered` true or false and leaves it out for "not sure". A company that is not registered yet starts as not registered; `u.setup.vatPlan` (`"register"` or `"wait"`) holds what the founder chose, and `vatRegistered` true is sent only for "Register now". The setup card (`GET /companies/:id/setup`) is done on social security alone; `vatRegistered` null there means ThuraGirl is finding it out, and the owner is not asked again.
**Needs:** a relational schema roughly: `users`, `companies`, `company_members (role)`, `bank_accounts`, `transactions`, `categories`, `invoices`, `bills`, `receipts (file + transaction link)`, `employees`, `payroll_runs`, `tasks`, `filings`, `registrations`, `documents`.
- CRUD endpoints per resource under `/companies/:companyId/...`.
- Figures shown on Home, Money and the Brief (cash, in/out, kept, month trend, top categories, overdue bills) are computed in the browser from `u.tx` (`src/app4.js`). In production compute them server-side from the ledger, or keep the same functions and feed them API data.
- Categorising rules today are regexes in `src/app4.js` (`INC`, `EXP`). The real app needs the AI categoriser plus owner corrections stored per company.

## 4b. Analytics: channels, drill-downs and chat charts
**Today:** `src/app88.js` works out sales channels from bank line text (`CHANNELS` regexes: GrabFood, LINE MAN, Shopee, Lazada, TikTok Shop, in-store card, in-store QR, invoices and transfers). It totals them in the browser for the Finance donut, the P&L drill-down (top payees in a category, from `payee()` text clean-up) and chat charts. Chat recognises chart requests with keywords (`chQuery`). Pinned charts are kept in `u.pins`.
**Needs:**
- `GET /companies/:id/analytics/sales-by-channel?from=&to=` returns `[{ channel, amount, count }]`. In production, take channels from connected POS and marketplace data (Shopee, Lazada, Grab, LINE MAN payouts with fees split out), not only from bank text.
- `GET /companies/:id/analytics/breakdown?category=&from=&to=&by=payee|month` for the P&L drill-down. Use the counterparty or vendor from the ledger, with owner renames.
- `POST /companies/:id/chat` should return structured chart specs (`{ type: "bar"|"donut", series, labels, summary }`) that the front end draws, so the AI can answer any custom breakdown.
- "Ask about this" on a profit and loss line opens the chat with a topic (`{ line, direction, period }`). `POST /companies/:id/chat` should accept that topic so the opener and the follow-up answers are about that line; today `askAbout` / `topicReply` in `src/app895.js` answer three kinds of follow-up from the same payments (by month, what is inside, totals) and anything else falls back to the general answers.
- `GET/POST/DELETE /companies/:id/pinned-charts` to store pins per user.

## 5. DBD lookup (existing companies)
**Today:** `DBDDEMO` in `src/app8.js` returns records only for the demo tax ID `0105561023456`. Sign-up step "company tax ID" fills name and address from a fixed sample (`src/app1.js`).
**Needs:**
- `GET /dbd/company/:taxId` returns registered name (TH/EN), address, registration date, status, capital, par value, directors, shareholders, signing rule.
- Owner confirms each line, then `POST /companies/:id/records/confirm`. Edits are kept as owner overrides with the DBD original kept for audit.
- Source: DBD DataWarehouse / Open API, or a licensed data provider. Cache results; re-pull on demand ("Pull from DBD again").

## 6. Company registration (new companies)
**Today:** the full registration form (names, objectives, capital, people, office, documents) saves to `u.reg`. "Submit" only marks it submitted (`src/app3.js`).
**Needs:** `POST /companies/:id/registration` (draft save), `POST /companies/:id/registration/submit`, status updates back to the owner (name reserved, documents signed, registered). This feeds an internal ops queue: ThuraGirl staff file with DBD (e-Registration) on the owner's behalf. Until registration completes, bank statement upload stays locked (already enforced in the UI, `src/app6.js`).

## 7. Bank feeds and statement upload
**Today:** the owner uploads a CSV/XLSX statement; it is parsed in the browser with SheetJS (`src/app2.js`; `readTable` in `src/app4.js`). "Try it with sample data" generates a fake restaurant (`sampleCsv`, `sampleBooks` in `src/app4.js`). "Connect" on banks only routes to upload.
**Needs:**
- `POST /companies/:id/statements` (file upload) with server-side parsing for K-Bank, SCB, Bangkok Bank, Krungsri, Krungthai, ttb formats (CSV, XLSX and PDF), de-duplication across overlapping uploads.
- Several bank accounts per company: the Home bank strip lists each account with its latest balance (`bankBal` in `src/app2.js`, today the last balance in the uploaded lines) and the total. `GET /companies/:id/bank-accounts` should return `{ bank, last4, balance, balanceAt, coveredTo, uploadedAt }` per account.
- Later: direct bank feeds (bank APIs or an aggregator) with `POST /companies/:id/bank-connections` and webhooks for new lines.
- Accounting connectors listed in Settings > Apps (FlowAccount and PEAK only; no Odoo and no custom ERP sync, because of the complexity) and delivery platforms (GrabFood, LINE MAN, Shopee etc.) are UI only.
- **"No accounting software? Let ThuraGirl keep your books"** sits under Accounting wherever apps are listed (the connect sheet after sign-in, the setup checklist, Settings > Apps). Today it sets `u.setup.conn.tgbooks` and clears FlowAccount and PEAK (they are mutually exclusive). In production, choosing it means ThuraGirl processes the company's books on **ThuraGirl's own FlowAccount account**, as a hidden backend: create the company there, push categorised transactions, invoices and bills, and read back reports. Store `bookkeepingMode: "thuragirl" | "flowaccount" | "peak"` per company (`PUT /companies/:id/bookkeeping-mode`). Never show FlowAccount to the user for this option.

## 8. Identity check: Didit
**Today:** not wired. Company verification is a certificate upload that keeps only the file name and size (`verifyBlock` in `src/app2.js`, shown in Settings by `src/app8.js`). Registration collects ID or passport numbers as text.
**Needs:** Didit hosted verification for directors and shareholders (Thai ID card or passport, liveness).
- `POST /kyc/token` creates a Didit verification session and returns its URL.
- `POST /webhooks/didit` receives review results; store status per person, show it in Settings and the registration flow.

## 9. Billing: Beam
**Today:** Settings > Plan shows Standard ฿1,999 and Pro ฿3,999, 14-day trial. "Continue to payment" only sets `u.plan` and `u.planPending` (`src/app8.js`).
**Needs:**
- `POST /billing/checkout` `{ plan }` returns a Beam hosted checkout URL (card and PromptPay). Card details never touch our pages.
- `POST /webhooks/beam` activates the plan, records invoices, handles failed renewals.
- `GET /billing` (plan, trial end, next charge, invoices), `POST /billing/cancel`, `POST /billing/switch`.
- Tax invoices for the subscription (VAT 7%).

## 10. File storage
**Today:** uploaded documents (statements, receipts, certificates, registration papers) keep only name and size. Invoices are drawn from local data.
**Needs:** object storage (S3-compatible, Thai or approved region) with signed upload and download URLs.
- `POST /files/upload-url` → `{ url, fileId }`, `GET /files/:id` → signed download URL, `DELETE /files/:id`.
- Virus scan, 10 MB limit (matches the UI), retention per Thai accounting law (5 years minimum).

## 11. Notifications: LINE and email
**Today:** Settings > Notifications stores choices in `u.notif` (tax, pay, late, week; channel LINE / Email / Both / None). Nothing is sent. "Share to LINE" uses the browser share sheet.
**Needs:**
- LINE Official Account + Messaging API; LINE Login to link a user (`POST /me/line/link`).
- Transactional email (e.g. SES, Postmark) for sign-up, password reset, deadlines, weekly summary, Review Pack.
- Sync nudge: a new user sees a "Get started · n of 3" card (bank, books, sales apps) on Home, Finance and the Brief until the bank and the books (an accounting app or "Let ThuraGirl keep your books") are connected (`src/app87.js`). From the day after sign-up the app also shows a once-a-day in-app reminder. In production, send the same reminder by LINE or email 24 hours after sign-up if nothing is connected, then on day 3 and day 7, and stop once the bank and books are in.
- A scheduler that sends deadline reminders from the filings calendar, and the daily Morning Brief summary.
- Chat ("Ask ThuraGirl") answers today come from canned logic in `src/app5.js`. The real app needs the AI service behind `POST /companies/:id/chat`.

## 12. Auditor desk and month close · Lane 10 integration

### Run the isolated desk locally

From the workspace root run `bash backend/scripts/desk-local.sh` with Node 26, installed backend dependencies, generated Prisma client and PostgreSQL tools (`initdb`, `pg_ctl`) on PATH. The launcher creates a private database and removes it on exit. It runs for 15 minutes by default. Set `DESK_LOCAL_SECONDS` to 1–1800 to change this. Restart for new sample data.

Serve the test client at `http://127.0.0.1:4173`. Use `http://127.0.0.1:4174/api` as its API base. Only this sandbox accepts `X-Desk-Actor` with `lead`, `owner`, `staff` or `successor`. Keep the header out of production builds. Once ready, run the following from the test client's console.

```js
const desk = await fetch('http://127.0.0.1:4174/api/local/fixture', {
  headers: { 'X-Desk-Actor': 'lead' }
}).then(response => response.json())
console.log(desk)
```

Use the returned company, month, document and VAT IDs to request a receipt as lead, reply as owner, then refresh the lead queue and resolve the item. Staff can open the assigned VAT form. The successor has no access until reassignment. The fixture simulates identity and accounting sources with elevated test database privileges. It cannot prove production permissions, send invitations or submit tax returns.

The top-level fixture is January 2025 for the first company. `desk.additional` contains January for another company and February for the first company. Use each row's own IDs. Opening confirmation belongs to the company, while review items, evidence and VAT grants belong to the specific month.

For the first company, `desk.reviewMonths.mixed` has three March 2025 entries, one each in `open`, `waiting_owner` and `resolved`. Switch to `desk.reviewMonths.empty` (April 2025) to check that the queue and details clear. The company’s `openItems` counts pending work across all months, including postings awaiting queue creation. Use the review summary for the selected month.

Two more checks use the second company in January.

- As `staff`, list `GET /api/staff/companies/:companyId/forms?period=2025-01`. Expect VAT, PND 2, 3, 53, 54 and payroll tax. Use the returned form ID, kind and version for each detail request. The withholding and payroll rows are synthetic examples. Payroll uses the current generic `payroll` shape. It does not establish the final PND 1 or social security record format.
- After signing, have the owner request reopening. As `lead`, reassign the company to its `successorId` with a reason. The previous reviewer loses access to the queue immediately. As `successor`, reload the queue, check that the deadline has stayed the same and reject the request using the new assignment ID. The owner should see a locked month with no pending request after reload.

To simulate an exception, send `POST /api/local/scenarios` as `lead` with JSON `{"scenario":"evidence"}`, `{"scenario":"revoke"}` or `{"scenario":"hold"}`. Only the top-level fixture changes. Repeating a scenario has no additional effect. Restart to reset.

- `evidence` changes the report after approval. Expect stale sign-off, then undo approval and refresh.
- `revoke` removes staff access to the January VAT form immediately, including through a saved link.
- `hold` puts that return into correction review. The owner sees no disputed receipt. Signing is blocked until the issue is resolved.

To test the read-only auditor screen, start `node frontend/test/desk-local.cjs` from the workspace root alongside the fresh API sandbox. With Chrome installed and Playwright available to Node, run `node frontend/test/desk-queue.cjs` in another terminal. Add `--handover` to transfer the second company at the end. Restart the API sandbox to restore the original assignments.

For an unattended API check, stop the manual sandbox and free ports 4173 and 4174. Run `bash backend/scripts/desk-local.sh --browser`. If Playwright is installed separately, set `NODE_PATH` to its parent `node_modules` directory. The check opens four isolated Chrome contexts, exercises the API from a blank test page and shuts down the sandbox.

### Request and response conventions

**Local contract only.** The backend's full `DeskModule.register(stores, services)` is isolated from `AppModule` pending shared access checks and live providers. Keep real actions disabled until mounted. The [prototype](../src/auditor.html) still uses `tg.aud.*`, `tg.aud2` and `tg.v2`. Keep the demo read-only and sample-only. Never fall back to browser identities, saved assignments or local success on failure.

Prefix paths with `/api`. Below, `A` means `/auditor/companies/:companyId`, `C` means `/companies/:companyId`, `M` means `YYYY-MM`, and `P` allows either `M` or `FY2026` style. Use server UUIDs unless a checklist key is specified. Send only listed JSON fields. `?` after a field marks it optional. Copy `assignmentId` into `expectedAssignmentId` from the view being acted on. Never send roles, consent or actor IDs.

### Team and company selection

Use an auditor session with completed MFA. The firm directory grants no access to books. Only the current assigned auditor or assigned lead may open a company desk. The lead manages assignments within the firm. Owners never select the auditor.

- Lead invites via `POST /auditor/invite {email}`. The verified recipient uses public `POST /auditor/accept {token}` with the 43-character token in the body. Both return 201. Other successful desk calls return 200.
- `GET /auditor/companies?scope=mine` returns `companies[]` with assignment, open count and next deadline. Only leads may request `all` or `unassigned`, read `GET /auditor/team` and `GET A/assignment-history`, or `POST A/assign {expectedAssignmentId, auditorId, reason}`. Start with automatic matching. To change an active assignment use the selected team member’s `auditorId` and a visible reason up to 500 characters. Reload after success. No null “Unassign” action.
- `GET /auditor/deadlines?from=YYYY-MM-DD&to=YYYY-MM-DD` covers assigned work inclusively. Use returned dates. `GET /auditor/metrics?month=M` shows own work or firm totals for leads. `GET /admin/desk/metrics?month=M` requires separate platform access. Omit month for the last ended month.

### Evidence and review

- Read `GET A/ledger?period=M`, `GET A/trial-balance?period=M`, `GET A/tax-registers?period=M` and `GET A/documents/:did`. Exports require explicit permission and fresh second-step proof. Use `GET A/exports/month?period=M` (ZIP), `GET A/exports/journal?period=M` (CSV) or `GET A/exports/year?year=YYYY` (CSV, fiscal start year).
- `GET /auditor/review?companyId=:companyId&period=M` returns `assignmentId`, `items` and whole-month `summary`. Optional `kind` is entry, sample, research_rule, missing_fact, tax, late_change, reopen_request or platform. Optional `state` is open, waiting_owner or resolved. An empty filtered list cannot clear the sign-off gate.
- On an open item at your desk, `POST A/requests?period=M {itemId, expectedAssignmentId, expectedVersion, text}` asks one question. Use the queue item's UUID and `expectedVersion`. There is no bulk request or conversion from a local missing-document key.
- Owner only, `GET C/requests?period=M` returns `questions[]`. Answer via `PATCH C/requests/:itemId?period=M {expectedVersion, text, documentIds?}` with 1–20 distinct company document UUIDs if attached. The item returns to open.
- Reload, then `POST /auditor/review/:itemId/resolve?companyId=:companyId&period=M {expectedAssignmentId, expectedVersion, text}` records the reason. Handle reopen requests separately below. Request, answer and resolve return `{itemId, state, version}`.

### Checklist, filings and staff

- `GET` and `PATCH A/checklist/:itemId?period=P&formId=:key` use checklist keys for both IDs. Send `{expectedAssignmentId, expectedVersion, done?, note?}` with at least one change. `GET` and `PUT A/notes?period=P` read and replace the entire period's `{forms}`. PUT requires `{expectedAssignmentId, expectedVersion, forms:[{formId, note, triggered, afterFiling}]}`. Use unique form keys and an array of unique task keys for `afterFiling`. Both editors use the last returned `version` as `expectedVersion`, starting at 0.
- `GET A/filings?period=P` returns `assignmentId` and `filings[]` with `labelTh`, `labelEn`, due date and amount in satang. `PATCH A/filings/:formId?period=P {expectedAssignmentId, revision, status, receiptFileId?}` requires a return UUID and positive revision. Advance one step at a time through `estimated → confirmed → filed → paid`. Include a receipt UUID only for `filed`, where it is required. The server verifies authority, dates and payment. No “Undo filed” toggle.
- If held, stop advancing. For monthly returns `GET A/filings/:formId/holds?period=M` lists events. Cause `entry` means a new tax register line needs review. It does not establish that the amount changed. `POST A/filings/:formId/holds/:eventId/review?period=M {expectedAssignmentId, revision, decision, reason}` takes `release` or `correction`. A correction keeps the original blocked. Release requires confirmation from the shared service. Reload the filing after each decision because other events may still be pending. Owner only, `GET C/filings?period=P` returns `{period, filings}`. Show `reviewRequired: true` in place of any previous amount or status.
- Staff need an auditor session and an explicit form grant. `GET /staff/companies` then `GET /staff/companies/:companyId/forms` accept optional `period=M`, `cursor` (UUID) and `limit` (1–100, default 50). Follow `{items, nextCursor}`. Open one prepared form with `GET /staff/companies/:companyId/forms/:formId?period=M&kind=:kind&version=:version` using its positive version and kind (vat, pnd2, pnd3, pnd53, pnd54, payroll). This read grants no write access.
- A monthly hold decision needs a reason of 3–500 characters after trimming. Read access alone does not authorize release. With the retained payroll reader, `state: "withdrawn"` and `hold: "review"` mean the approved runs were withdrawn. Show a review notice and hide filing actions. Never fill in missing totals from a previous version.

### Month approval and reopening

Read `GET C/periods/:period` as owner or manager and `GET A/overview?period=M` as assigned auditor or lead. Both return `status`, `revision`, `evidenceHash`, `approvalId`, `signatureId` and `reopening`. Use a month for `:period`. Reload after each transition. Do not substitute legacy `/ledger/periods` calls or the prototype's “Close year” button.

1. When required, the assigned reviewer confirms opening balances via `POST A/periods/:period/opening/confirm {expectedAssignmentId, version}`. Copy `openingVersion` from the overview.
2. Owner or manager approves the reviewed pack via `POST C/periods/:period/close {revision, evidenceHash}` (open → closed). Before signature they can undo via `POST C/periods/:period/reopen {revision, approvalId, reason}` with fresh second-step proof (closed → open).
3. Only the assigned lead signs via `POST A/periods/:period/signoff {expectedAssignmentId, approvalId, statement}` (closed → locked). Require typing the statement shown in the overview.
4. After signing, owner or manager submits `POST C/periods/:period/reopen-requests {revision, approvalId, signatureId, reason}`. Show the pending `requestId`, `dueAt` and `overdue` from `reopening`. The month stays locked until the assigned lead sends `POST A/periods/:period/reopen {expectedAssignmentId, requestId, decision}` with `approve` (open) or `reject` (locked).

**Failure handling.** Use `error.code`. Correct invalid input on 400. On 401 sign in or complete MFA. On 403 `REAUTH_REQUIRED` obtain fresh proof. On other 403 responses or 404 clear protected data and return to the permitted list. On 409 `DESK_STALE` reload before asking the user to act again. For `DESK_BLOCKED` show available `error.details.blockers`. For `DESK_REVIEW_REQUIRED` route to review and keep the previous status. Never replay a write automatically.

## 13. Real PDF data
**Today:** the Review Pack and P&L PDFs are drawn in the browser (`src/app86.js`) from the local figures, so their numbers are demo numbers whenever the sample is used.
**Needs:** generate PDFs from the ledger (server-side, or keep the client renderer and feed real data), and store each issued pack in file storage so the owner and auditor see the same document. Filing receipts from the Revenue Department e-Filing should be stored against each filing.

## 14. Things that are fine as they are
- All UI, copy, translations (EN/TH), day/night themes, layout and accessibility work.
- Statement parsing and categorising logic can be reused as a reference or kept client-side for preview.
- Deadline rules and the auditor checklist structure match the brief from the auditor review.

## HR and payroll (src/app893.js and src/app8931.js, approved by Chet 29 and 30 Nov 2026)

**Today:** all in `localStorage`. `u.team[]` holds the full staff record (id, name, role, type `monthly|daily|hourly`, rate, allow, start, idno, dob, bank, acct, sso, ssoNo, pvd, ly01 file name, foreign {nat, permit, permitExp, visaExp}, left). `u.hr.set` holds pay day, cut-off, annual leave days, holidays, provident fund rates and the payroll bank. `u.hr.log[]` holds leave, absence and overtime entries. `u.hr.run[ym]` holds bonus, deductions, days and hours per person, plus approved and paid times. `hrSlip()` is the reference calculation for one person's month.
**Needs:** tables `employees` (encrypted ID numbers), `employee_files` (confidential class, never sent to the AI model), `leave_entries`, `time_entries` (clock file imports), `pay_settings`, `payroll_inputs`, `payroll_runs` and `payslips`; bank file writers in each bank's real layout (KBank, SCB, Bangkok Bank, Krungsri, Krungthai, ttb); provident fund manager file; ID card OCR inside our own AWS account. The calculation moves to bible rules with golden tests (overtime 1.5/1/2/3, leave pay limits, maternity 60 of 120 days, minimum wage check, provident fund) and stays research until the CPA review.

**Round 2 (30 Nov 2026, specbook 19.1):** the owner sees plain words only; form names, file layouts and tax or social security flags stay with ThuraGirl and the CPA partner.
- `u.hr.run[ym].snap` is the approved month kept as approved (rows of gross, sso, tax, pvd, pvdEr, ded, net). **Needs:** immutable `payroll_runs` and `payslips` after approval, corrections as a new adjusting run, year queries by employee.
- `u.hr.set.payDay` is 1 to 31 or `last`. **Needs:** one date rule with tests for short months and holidays.
- Monthly sheet (`monthSheetOut`, `monthSheetIn`) and staff sheet (`openImport`): real Excel files read in the browser. **Needs:** `POST .../payroll-inputs/import` and `POST .../employees/import` with row validation and a preview. `run.comm`, `run.dil`, `run.svc` are commission, diligence allowance and service charge (social security treatment waits for CPA item C-32).
- Payroll taxes card (`payTaxCard`, `openPayTax`) reads `taxFilings()`; the receipt is stored in `u.hr.rcpt` as proof only. **Needs:** PND.1 and สปส.1-10 filing files on the auditor desk, `filings.filed_by / filed_ref / receipt_file_id`, payment matched from the statement to the payroll liability.
- `u.hr.set.cpaAuth` is the owner's one-time filing permission. **Needs:** `companies.cpa_filing_authority`; what is legally required is CPA item C-31.
- Pilot weeks 7 to 10: 50 ทวิ and PND.1 ก from the year's snapshots; benefit item list with treatment set in the bible registry.

## Owners' money: loans with owners, money the owner owes, dividends (src/app899.js, approved by Chet 8 Dec 2026)

Everything lives in `u.om` in this test build: `loans`, `draws`, `ins` (money in waiting for an answer), `divs`, `ye` (year-end letters), `reserve`, `setoff`. The demo and sample data get sample events; real accounts start empty.
- Money in from a director or shareholder (`omInSheet`): one question, loan, new shares or a customer payment. **Needs:** the bank-line matcher to flag transfers whose payer name matches `company_records` directors or shareholders, then `POST .../owner-money/in/:id/answer`. A loan creates a `loans` row (specbook `loans` table), the agreement PDF and the stamp duty (DL-001, the company pays, Chet 8 Dec). e-Stamp waits on the filing-agent answer (Surf).
- Repayments are matched to the loan from the bank line with no question unless the transfer is larger than the balance. **Needs:** a matcher rule; `loans.pays`.
- Money the owner owes (`u.om.draws`): personal costs (SYS-003) and cash taken out, interest accrued daily at `OM_RATE` (2.4%, sample). **Needs:** the `loans.accrue` job with the benchmark rate (DL-011, DL-012); a Brief "worth knowing" card up to ฿100,000, a Home task above it.
- Dividends (`omDivSheet`, `omSafe`, `omSplit`): safe amount = profit after estimated tax less the 5% legal reserve (cap 10% of capital), and no more than cash less `OM_BUFFER_MONTHS` of running costs and unpaid bills; split by shareholding; 10% withheld for individuals (DIV-001), company shareholders held for the auditor (DIV-002); optional set-off of what the owner owes. Annual only in the pilot. **Needs:** the year-end close and auditor sign-off as the trigger, resolution, e-meeting notice and minutes PDFs, an e-sign page per shareholder (LINE or email link with ID check), the 1-month payment deadline (CCC s.1201), PND 2 and 50 Tawi after the bank shows each transfer. "Test build: show the next step" stands in for those events.
- Year-end letters (`omYESheet`): 26 Dec to 31 Jan, one letter per person with a balance. **Needs:** PDFs and e-sign for the others.
- CPA questions 1 to 9 on backend issue #34 cover the open tax points.
