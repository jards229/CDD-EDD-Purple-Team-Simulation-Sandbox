# KYC Desk: practice workstation for KYC / AML analysts (Philippines)

One self-contained HTML page. All people, companies, banks, IDs, TINs, addresses, news outlets and watchlists are invented. Not published. Ask the owner before publishing anything.

## Status
- Milestone 1 done: shared workstation, Desk 1 (Analyst seat and Concealer's view), Handbook Ch 0, 1, 2, 4 and the full source list.
- Next: milestone 2 (Desk 2, ownership engine, Ch 3), milestone 3 (Desks 3 and 4, Ch 5, 6, 7, Concealer's view on each), milestone 4 (Ch 8 glossary, polish).
- Stop after each milestone, show the learner a short summary, ask what to do next.
- Desks 2 to 4 show on the home screen as "Not built yet". They are not locked, just not written.

## Build and test
- `python3 build.py` writes `index.html` from `src/`. Never edit `index.html` by hand. Build fails if an em dash or en dash gets in.
- `node --check` each JS file in `src/` (the build joins them in this order: `core.js`, `cases/names.js`, `cases/desk1_stories.js`, `cases/desk1_cases.js`, `desk1.js`, `handbook_content.js`, `handbook.js`, `home.js`).
- Tests are Python Playwright in `tests/`. Set `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers` in the cloud sandbox. Python Playwright must match the installed Chromium (1.63.0 here). `python3 tests/run_all.py` runs everything.
- Every test page gets its own browser context (`tests/common.py: new_page`). Open the page with `?seed=N` for a repeatable queue.
- Test hook: `window.KYC` (state, `getCase`, `open(desk, {shape,v,risky,seed})`, `judge`). Tests read the hidden truth from it. The UI never shows truth before submit.

## Structure (src/)
- `head.html`, `body.html`, `panels.css.html`, `footer.html`: shell, CSS, footer with the Sources list.
- `core.js`: shared workstation. Storage, queue, case workspace (strip, tasks, tabs, decision panel, dock), Documents, Screening, Risk, Notes and audit trail, result screen, scorecard, settings, the Concealer's view and its judge. Knows nothing about one desk's rules.
- `cases/names.js`: per-market name pools (`PH`, small `FOREIGN` pool), invented places, `COUNTRY_RISK`.
- `cases/desk1_stories.js`: `STORY.<shape>[v](K)` returns `{h:{...},d:{...}}` (honest and risky wording).
- `cases/desk1_cases.js`: Desk 1 skeleton `makeCase1`. Builds docs, hits, truth model and concealer rows from a descriptor and a story.
- `desk1.js`: `DESKS.d1`. Tasks, decisions, factors, findings panel, `judge1`, `key1`. A new desk is one more `DESKS.dN` plus its own cases and stories. Desks share only `core.js` and the handbook.
- `handbook_content.js`: chapters as data, `SRC` source list, tag helper `T([ids], note)`. `handbook.js`: Handbook screen, search, terms index.
- `home.js`: home screen, desk cards, boot (restores the open screen from the draft).

## Case model (semi-procedural)
- Fixed skeleton per shape holds signals, answer key and judge. Only story wording varies: 4 variants per shape, each with honest (`h`) and risky (`d`) wording. Variants 0 and 1 have obvious tells. Variants 2 and 3 are hard: honest files look odd until a record explains them, risky files look tidy until one detail does not fit.
- Desk 1 shapes: `clean` (format-only difference, ID or bill date tells), `mismatch` (name or date of birth), `occupation` (occupation against activity), `hit` (screening hit). 4 x 4 x 2 = 32 stories.
- Seeded: descriptor `{seed, shape, v, risky, level, market}`. `makeCase1` uses `rng(seed)` for the person and `rng(seed ^ constant)` for story amounts. Queue seeds come from `hashSeed(CFG.seed, desk, n)`.
- Truth model per case (`c.truth`): `outcome` (clear, verify, decline, edd), `dec` and `alt` decisions, `req` request groups (one item per group), `f` field states (agree, format, conflict, na), `docDec`, `hits`, `fac` allowed levels per factor, `band`, `rddOk`, `occFit`, `text`. Concealer rows (`c.pic`) come from the same story: `gap`, `odd`, otherwise `match`.
- Levels: 1 easy (variants 0, 1), 2 normal (mixed, easier weighted), 3 hard (2, 3), 4 mixed.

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
- `run_all.py` builds, runs `node --check` on every JS file, then: `text` (no dashes, no undefined), `consistency` (1,536 generated cases: paper matches truth model), `ui` (layout at 1280 and 390, tap targets, queue, timer, swap), `handbook`, `draft`, `analyst` (all 32 stories solved with zero gaps, plus negative cases), `conceal` (same for the red seat), `golden` (seeded replay against `golden_desk1.json`; re-record only from a trusted build with `--record`).
- Task list is a collapsible `<details>` (closed on phones).

## Storage
- localStorage keys `kycdesk.v1.*`: `settings`, `draft` (open screen), and per desk `d1.queue`, `d1.work`, `d1.attempts`. Separate keys per desk.
- Work is saved 300 ms after each edit and on page hide. The open case resumes after reload.
- If `window.claude.use("db")` exists (Claude artifact), attempts are also written to collection `attempts`. Not required. The db path is not tested.

## Parked
- Desks 2 to 4, Handbook Ch 3, 5, 6, 7, 8 (milestones 2 to 4).
- The db path for attempts (Claude artifact) is not tested.
