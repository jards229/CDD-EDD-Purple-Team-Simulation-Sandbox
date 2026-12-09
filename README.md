# KYC Desk

A practice workstation for entry-level KYC and AML analysts in the Philippines. One self-contained HTML page. Everything in it is invented: people, companies, banks, IDs, TINs, addresses, news outlets, watchlists, country risk list and thresholds. It is a practice tool, not legal or compliance advice.

## Play it

Open `index.html` in a browser. No server, no install, no account. Progress is saved in the browser (localStorage). Works at 390px (phone) and 1280px (desktop).

## What is in it

| Desk | Work | Practice focus |
|---|---|---|
| 1 Individual onboarding | CDD on one person | Documents against the form, mismatches, occupation against activity, screening hits |
| 2 Business onboarding | KYB and ownership | Tracing owners through layers, control without ownership, nominees |
| 3 EDD file | Escalated file | Source of wealth evidence, PEP family, sign-off note for a supervisor |
| 4 Periodic and trigger review | Existing customer | Activity against the file, trigger events, raise or lower the rating |

Each desk has two seats:
- **Analyst (blue):** work the file, decide, give a reason.
- **Concealer's view (red):** see what exposes a file and which record shows it. It never advises how to avoid detection.

Each desk has 32 stories (4 shapes x 4 variants x honest or risky). Variants 0 and 1 have obvious tells. Variants 2 and 3 are hard: honest files look odd until a record explains them, and risky files look tidy until one detail does not fit.

The **Handbook** (Ch 0 to 8) holds the method, the sources and a glossary. Every sourced statement carries a source tag.

## How it behaves

- No answers before you submit. After submit it names each gap: the field, what was expected, why.
- "Show answer key" needs two presses.
- You type your own reasons and notes. Nothing is auto-filled.
- No points, no streaks. A scorecard per desk and per seat.
- No time pressure unless you turn on timer mode (a target only).
- Reason and note checks are keyword checks. The app does not claim to read meaning.

## Build and test

```bash
python3 build.py                                   # writes index.html from src/
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 tests/run_all.py
```

Never edit `index.html` by hand. The build fails if an em dash or en dash gets in. Tests are Python Playwright (1.63.0, matching the installed Chromium). See `CLAUDE.md` for the code layout and the rules.

## Limits you should know

- Not run on real devices. All checks are Chromium in Playwright.
- Handbook statements rest on secondary or vendor sources in places. The sites of BSP, SEC and FATF block automated fetching, so no primary text was opened. Every sourced statement shows "Check the primary text". Read the primary text before relying on any statement.
- Thresholds (for example the PHP 15,000,000 wealth line and the 12 month date rule) are invented practice rules. The 20 percent ownership line follows Philippine sources, but is not verified against the primary texts.
- The optional Claude artifact database path for attempts is untested.
- Not published. Ask the owner before publishing.
