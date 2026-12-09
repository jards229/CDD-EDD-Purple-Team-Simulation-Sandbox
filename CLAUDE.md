# KYC Desk: practice workstation for KYC / AML analysts (Philippines)

One self-contained HTML page. All people, companies, banks, IDs, TINs, addresses, news outlets and watchlists are invented. Not published. Ask the owner before publishing anything.

## Status
- All four desks are built, each with the Analyst seat and the Concealer's view. Handbook Ch 0 to 8 are written. Nothing has been run on a real phone or tablet; all checks are Playwright in Chromium.
- Desk 1 individual onboarding (CDD). Desk 2 business onboarding (KYB and ownership). Desk 3 EDD file (escalation, evidence, sign-off note). Desk 4 periodic and trigger review (activity summary, triggers, rating change).
- Left to do: a human read of the primary texts (see Handbook rules), a real-device check, and the owner's decision on wider publishing.
- Merged to `main`. One private artifact (owner only) was republished at the owner's request with all four desks. Ask before any wider publishing or sharing.

## Build and test
- `python3 build.py` writes `index.html` from `src/`. Never edit `index.html` by hand. Build fails if an em dash or en dash gets in.
- `node --check` each JS file in `src/` (the build joins them in this order: `core.js`, `judge_common.js`, `cases/names.js`, then `cases/deskN_stories.js` and `cases/deskN_cases.js` for N = 1 to 4, then `desk1.js` to `desk4.js`, `handbook_content.js`, `handbook.js`, `home.js`). Later files use names from earlier ones.
- Tests are Python Playwright in `tests/`. Set `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers` in the cloud sandbox. Python Playwright must match the installed Chromium (1.63.0 here). `python3 tests/run_all.py` runs everything.
- Every test page gets its own browser context (`tests/common.py: new_page`). Open the page with `?seed=N` for a repeatable queue.
- Test hook: `window.KYC` (state, `getCase`, `open(desk, {shape,v,risky,seed})`, `judge`). Tests read the hidden truth from it. The UI never shows truth before submit.

## Structure (src/)
- `head.html`, `body.html`, `panels.css.html`, `footer.html`: shell, CSS, footer with the Sources list.
- `core.js`: shared workstation. Storage, queue, case workspace (strip, tasks, tabs, decision panel, dock), Documents, Screening, Risk, Notes and audit trail, result screen, scorecard, settings, the Concealer's view and its judge. Knows nothing about one desk's rules.
- `cases/names.js`: per-market name pools (`PH`, small `FOREIGN` pool), invented places, `COUNTRY_RISK`.
- `cases/desk1_stories.js`: `STORY.<shape>[v](K)` returns `{h:{...},d:{...}}` (honest and risky wording).
- `cases/desk1_cases.js`: Desk 1 skeleton `makeCase1`. Builds docs, hits, truth model and concealer rows from a descriptor and a story.
- `judge_common.js`: judge steps shared by the desks (`jNew, jDocs, jFields, jFigs, jHits, jFactors, jOverride, jReqs, jEsc, jReasonNote, jTasks, jDone, escPanel, escTodo`) and the keyword rules (`IDENT_RE, FACT_RE, DOCFACT_RE, SINGLE_RE, GENERIC_RE, MITIG_RE, HITDEC_EXPECT, ESC_RULE`).
- `desk1.js` to `desk4.js`: `DESKS.dN`. A desk is `id, prefix, name, shapes (exactly 4), hbMain, hbConceal, tabs, records, requests, tasks (with needs), decisions, factors, figLabels, makeCase, extraPanel, visibleHits, holdDecs, reqHead, fixedRating, findings, todo, evidence, judge, key`. A new desk is one more file plus its own cases and stories. Desks share only `core.js`, `judge_common.js` and the handbook.
- `handbook_content.js`: chapters as data, `SRC` source list, tag helper `T([ids], note)`. `handbook.js`: Handbook screen, search, terms index.
- `home.js`: home screen, desk cards, boot (restores the open screen from the draft).

## Case model (semi-procedural)
- Fixed skeleton per shape holds signals, answer key and judge. Only story wording varies: 4 variants per shape, each with honest (`h`) and risky (`d`) wording. Variants 0 and 1 have obvious tells. Variants 2 and 3 are hard: honest files look odd until a record explains them, risky files look tidy until one detail does not fit.
- Desk 1 shapes: `clean` (format-only difference, ID or bill date tells), `mismatch` (name or date of birth), `occupation` (occupation against activity), `hit` (screening hit). 4 x 4 x 2 = 32 stories.
- Seeded: descriptor `{seed, shape, v, risky, level, market}`. `makeCase1` uses `rng(seed)` for the person and `rng(seed ^ constant)` for story amounts. Queue seeds come from `hashSeed(CFG.seed, desk, n)`.
- Truth model per case (`c.truth`): `outcome` (clear, verify, decline, edd), `dec` and `alt` decisions, `req` request groups (one item per group), `f` field states (agree, format, conflict, na), `docDec`, `hits`, `fac` allowed levels per factor, `band`, `rddOk`, `occFit`, `text`. Concealer rows (`c.pic`) come from the same story: `gap`, `odd`, otherwise `match`.
- Levels: 1 easy (variants 0, 1), 2 normal (mixed, easier weighted), 3 hard (2, 3), 4 mixed.

## Desk models (2 to 4)
- Desk 2: ownership engine. Shapes `simple, layered, control, nominee`. Owners are traced through layers by multiplying the percentages down. Control without 20 percent ownership and nominee arrangements need a named record. The ownership line is 20 percent, which every Philippine source found gives (2018 AMLA IRR, BSP guidance, SEC MC 15 s. 2025). Some non-Philippine sources use 25 percent. Not verified against the primary texts.
- Desk 3: escalation. Shapes `pepfam, hnw, cash, partial`. Each source-of-wealth claim is checked against a document spec: own versus other address, older than 12 months (old), received after the account opened (after), cover below 100 percent (part). Outcomes `mon, after, refer, decline`. The analyst recommends and a supervisor approves, so the file ends with an approval note. The note is checked by keyword for six parts: who, why, verified, not verified, risk, recommendation. Wealth line PHP 15,000,000 and the 12 month rule are invented.
- Desk 4: periodic review. Shapes `change, activity, screen, steady`. The activity summary is built from a spec (months, in and out types, counterparties, cash, large items). `cmpOf4` gives fit, higher, lower or mix. Six triggers: address, role, PEP, media, activity, dormant. Outcomes `keep, raise, lower, edd, txn, docs`. The prior rating is set from the outcome. The decision must agree with the band (gap tag `decband`). A raise reason must name a fact (`kw`). A lower reason must name a record (`MITIG_RE`). `QUIET_RE` rejects "polite and quiet" as a reason to keep or lower.
- Same case model as Desk 1: 4 shapes, 4 variants, honest (`h`) and risky (`d`) wording, `c.truth`, `c.pic`, seeds `rng(seed)` and `rng(seed ^ 0x5bd1e995)`.

## Answer key rules (Desk 1)
- Reduced due diligence only when every factor is Low and screening is clean.
- A mismatch needs a verifying document request, not a guess. The customer's own note is not independent.
- A hit is cleared only by comparing named identifiers. A reason that names none is a gap. For a false match the named identifier must be one that separates the customer from the entry.
- Never decide on nationality, amount or occupation alone.
- An override of the suggested band needs a typed reason that names a fact. Lowering needs a named record.
- Reason and note checks are keyword checks. The result screen does not claim to read meaning.

## Product rules
- No answers before submit. The key and risk logic stay hidden. After submit, state answers directly and name each gap exactly (field, what was expected, why). "Show answer key" needs two presses.
- No quizzes, no unsolicited instructions. Offer choices, never orders. After a result: one more, a different desk, back to queue, stop.
- Useful friction: the learner types reasons and notes. No auto-filled rationale. No hints before submit unless the learner opens the Handbook.
- No time pressure by default. Elapsed time is shown quietly. Timer mode is off by default and only a target.
- No points, no streaks. Scorecard per desk and per seat.
- Concealer's view: shows what exposes a file and which record shows it. Never advise how to avoid detection. No ranking by detectability. No score for evasion. No free text where the learner designs a scheme. Learner maps given gaps and honest oddities. Marking an honest oddity as a gap is a named error. Amounts are fictional and not tuned around real thresholds.
- Desk rules, country risk list, issuers and numbers in cases are invented. Numbers start with XX.
- No vendor look-alikes. Plain B2 English. No em dashes anywhere. Explicit labels, text with every colour, 44px tap targets at 390px. Works at 390px and 1280px.

## Handbook rules
- Content comes from the owner's brief (sections 6 and 7). Do not add facts that are not in it without marking them "Not verified".
- Every sourced statement carries a tag that opens the Sources list. Every source is tagged Primary, Secondary or Vendor. Every sourced statement shows "Check the primary text": the build never opened a primary text (BSP, SEC and FATF sites block automated fetching). Do not remove that label until someone has read the primary text.
- Source 4 (PSA release on BSP M-2024-026) is tagged Secondary, because it is a release about the memo, not the memo. The brief called it "Primary-adjacent".
- Glossary glosses are plain-language and marked "Not verified against a source".

## Tests (tests/)
- `run_all.py` builds, runs `node --check` on every JS file, then: `text` (no dashes, no undefined or NaN on every tab of every story of Desks 2 to 4), `consistency` (1,536 generated Desk 1 cases: paper matches truth model), `ui` (layout at 1280 and 390, tap targets, queue, timer, swap), `handbook`, `draft`, `analyst` and `conceal` (all 32 Desk 1 stories solved with zero gaps, plus negative cases), `desk2`, `desk3`, `desk4` (data check, 32 analyst solves, negative cases, 32 conceal solves, layout, draft resume), `golden` (Desk 1 replay against `golden_desk1.json`), `golden_more` (Desks 2 to 4, 384 cases, hash of the whole case, against `golden_desks234.json`). Re-record goldens only from a trusted build with `--record`.
- Task list is a collapsible `<details>` (closed on phones).

## Storage
- localStorage keys `kycdesk.v1.*`: `settings`, `draft` (open screen), and per desk `dN.queue`, `dN.work`, `dN.attempts` (N = 1 to 4), plus `hbread`. Separate keys per desk.
- Work is saved 300 ms after each edit and on page hide. The open case resumes after reload.
- If `window.claude.use("db")` exists (Claude artifact), attempts are also written to collection `attempts`. Not required. The db path is not tested.

## Parked
- Primary text check for every sourced Handbook statement (BSP, SEC, FATF sites block automated fetching).
- Real-device check at 390px and 1280px.
- The db path for attempts (Claude artifact) is not tested.
- Sources updated after a web check (2025 MORB link, AMLC consolidated IRR, Circular 1218 and M-2026-005, SEC MC 15 s. 2025). All still secondary or unread; none opened as primary text.
