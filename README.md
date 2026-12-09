# KYC Desk

A practice workstation for entry-level KYC and AML analyst work in the Philippines. Everything in it is invented: people, firms, banks, IDs, addresses, news outlets and watchlists.

Four desks, each with two seats:

| Desk | What you do |
|------|-------------|
| 1. Individual onboarding (CDD) | Check one new person's ID and details, screen them, rate the risk, decide. |
| 2. Business onboarding (KYB and ownership) | Check a company's papers, find the real people behind it. |
| 3. EDD file | Build the deeper file for a high-risk customer. |
| 4. Periodic and trigger review | Compare what the file says with what the account does. |

Seats: **Analyst** (blue) works the file. **Concealer's view** (red) maps where a paper file differs from the true picture and which record would show it. It never teaches how to avoid detection.

A built-in Handbook teaches the job. Nothing is locked. No points, no streaks.

Status: milestone 1. Desk 1 (both seats) and Handbook chapters 0, 1, 2 and 4 work. See `CLAUDE.md` for the plan and the rules.

## Build and test

```bash
python3 build.py            # writes index.html from src/
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 tests/run_all.py
```

Open `index.html` in a browser. It is one self-contained file. Add `?seed=123` to repeat a queue.
