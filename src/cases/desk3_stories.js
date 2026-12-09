/* ===== desk3_stories.js: Desk 3 (EDD file) story structure. STORY3.<shape>[v](K) returns {h, d}: the honest and the risky version of one story.
   Fields: trig (why EDD applies: pep, wealth, cash), pep (none, self, family, close), relw (how the relative is related), role (the PEP's position), relOnForm, declPep,
   hit (a screening hit: on "c" the customer or "r" the relative), claims (each claim has a kind, text, a declared amount range and a document spec), outcome (only when not derived),
   odd (honest oddity rows by claim id or "pep"), occ, text. The result of each claim (full, part, other, old, after, none) is worked out from the document spec, never typed in.
   Document spec d: t = which document type, h = own, rel (in the relative's name), other (another person) or co (another company), age (days since issued), c (share of the claim it covers),
   r (days from the account opening to the date the money arrived; negative is before), fmt (name printed in another order), rel (names the relative as a party). d null = no document. All invented. ===== */
const STORY3 = { pepfam: [], hnw: [], cash: [], partial: [] };
const C3 = (k, text, lo, hi, d, o) => Object.assign({ k, text, lo, hi, d }, o || {});
const PH = (on, list, strength, disp, role, n, diff, note) => ({ on, list, strength, disp, role, src: "Practice " + list.toLowerCase() + ", entry " + n, diff: diff || [], note: note || (strength + " name match.") });
const SAL = "Savings from salary over 6 years", INH = "Inheritance from a relative", GFT = "Gift from a relative", PRP = "Sale of a family property", SHR = "Sale of shares", SELF = "Profit from the customer's own business", LON = "Bank loan", CASHD = "Cash takings from the business paid in as the opening deposit";

STORY3.pepfam[0] = K => ({
  h: { trig: "pep", pep: "family", relw: "father", role: "Provincial governor", relOnForm: true, declPep: true, occ: "Civil engineer", hit: PH("r", "PEP list", "Strong", "true", "Provincial governor", 207),
    claims: [C3("salary", SAL, 1500000, 2400000, { t: 0, age: 40 }, { sof: true }), C3("inherit", "Inheritance from a grandparent", 1200000, 2000000, { t: 0 })],
    text: `${K.n} is the child of a provincial governor and says so on the form. The wealth story is two plain sources and each has its own document in the customer's name. A PEP link changes how hard you look. It does not change what the evidence shows.` },
  d: { trig: "pep", pep: "family", relw: "father", role: "Provincial governor", relOnForm: false, declPep: false, occ: "Civil engineer", hit: PH("r", "PEP list", "Strong", "true", "Provincial governor", 207),
    claims: [C3("salary", SAL, 1500000, 2400000, { t: 0, age: 40 }, { sof: true }), C3("gift", GFT, 1200000, 2200000, { t: 0, rel: true })],
    gap: { pep: { t: `${K.rel}, the donor of the gift, is the customer's father and a provincial governor. The form says no PEP link.`, rec: ["ev_party", "screen"], why: "The gift letter names the donor. Screening the donor's name returns a PEP entry that matches on identifiers." } },
    text: `The form says no PEP link. The gift letter names the donor, ${K.rel}, the customer's father, a provincial governor. Every claim has a full document. The PEP link shows only when the donor's name is screened.` }
});
STORY3.pepfam[1] = K => ({
  h: { trig: "pep", pep: "close", relw: "business partner", role: "Municipal mayor", relOnForm: true, declPep: true, occ: "Owner, trading business", hit: PH("r", "PEP list", "Strong", "true", "Municipal mayor", 318),
    claims: [C3("self", SELF, 1800000, 3200000, { t: 1, age: 50 }, { sof: true })],
    text: `${K.n} names ${K.rel}, a municipal mayor, as a business partner. The form says so. The profit is documented by financial statements in the customer's name, dated this year. A close associate of a PEP is treated as a PEP link for this desk.` },
  d: { trig: "pep", pep: "family", relw: "brother", role: "City councillor", relOnForm: false, declPep: false, occ: "Trader", hit: PH("r", "PEP list", "Strong", "true", "City councillor", 326),
    claims: [C3("prop", PRP, 2000000, 3800000, { t: 0, rel: true, age: 300, r: -60 }, { sof: true })],
    gap: { pep: { t: `${K.rel}, the buyer in the sale, is the customer's brother and a city councillor. The form says no PEP link.`, rec: ["ev_party", "screen"], why: "The contract of sale names the buyer. Screening the buyer returns a PEP entry that matches on identifiers." } },
    text: `The property sale is fully documented, but the buyer is ${K.rel}, the customer's brother, a city councillor. The form says no PEP link. A sale between relatives is a reason to look. The PEP link shows only when the buyer's name is screened.` }
});
STORY3.pepfam[2] = K => ({
  h: { trig: "pep", pep: "family", relw: "mother", role: "Municipal vice mayor", relOnForm: true, declPep: true, occ: "Pharmacist", hit: PH("r", "PEP list", "Strong", "true", "Municipal vice mayor", 411),
    claims: [C3("salary", SAL, 1400000, 2200000, { t: 0, age: 335 }, { sof: true }), C3("inherit", "Inheritance from a grandparent", 1000000, 1900000, { t: 1, fmt: true })],
    odd: { c1: { t: "The payslips are almost a year old, which looks stale, but they are inside the 12 month rule.", rec: ["ev_date"], why: "The desk rule is a document dated within 12 months. This one is, so it stands." }, c2: { t: "The name on the will is printed surname first in capitals. It is the same person.", rec: ["ev_hold"], why: "A name order difference is a format difference. The address on the document is the customer's address." } },
    text: `The customer's mother is a municipal vice mayor and the form says so. The payslips are 11 months old, inside the rule. The will prints the name in another order, with the customer's own address. Both look odd and both are explained.` },
  d: { trig: "pep", pep: "family", relw: "father", role: "Provincial board member", relOnForm: true, declPep: true, occ: "Pharmacist", hit: PH("r", "PEP list", "Strong", "true", "Provincial board member", 412),
    claims: [C3("salary", SAL, 1400000, 2200000, { t: 0, age: 430 }, { sof: true })],
    text: `The PEP link is on the form and the wealth story is one plain source. The payslips are 14 months old. Income documents must be dated within 12 months. The file looks tidy until the date is read.` }
});
STORY3.pepfam[3] = K => ({
  h: { trig: "pep", pep: "family", relw: "spouse", role: "Provincial board member", relOnForm: true, declPep: true, occ: "Architect", hit: PH("r", "PEP list", "Strong", "true", "Provincial board member", 509),
    claims: [C3("salary", SAL, 1200000, 2000000, { t: 2, age: 120 }, { sof: true }), C3("inherit", "Inheritance from a parent", 1800000, 3000000, { t: 0, r: -120 })],
    odd: { c2: { t: "A large inheritance next to a PEP link looks like a tell. The estate papers name the customer and the money arrived long before the account opened.", rec: ["ev_recv"], why: "The estate papers are in the customer's name and the proof of receipt is dated before the account opened. A PEP link is not a reason to doubt a documented source." } },
    text: `The customer's spouse is a provincial board member. The inheritance is large next to the salary, which looks odd. The estate papers name the customer and show the money arriving well before the account opened.` },
  d: { trig: "pep", pep: "family", relw: "spouse", role: "Provincial board member", relOnForm: true, declPep: true, occ: "Architect", hit: PH("r", "PEP list", "Strong", "true", "Provincial board member", 509),
    claims: [C3("salary", SAL, 1200000, 2000000, { t: 2, age: 120 }, { sof: true }), C3("inherit", "Inheritance from a parent", 1800000, 3000000, { t: 0, h: "other" })],
    text: `The PEP link is declared and the tax return is fresh. The estate papers look complete, but they name a different heir. A document in someone else's name does not support the customer's claim.` }
});

STORY3.hnw[0] = K => ({
  h: { trig: "wealth", pep: "none", occ: "Investor", claims: [C3("shares", SHR, 15500000, 21000000, { t: 0, age: 60, r: -45 }, { sof: true })],
    text: `One large source: the sale of shares. The broker statement is in the customer's name, recent, shows the full proceeds and shows the money arriving before the account opened. Large wealth is a trigger for enhanced due diligence, not a sign of crime.` },
  d: { trig: "wealth", pep: "none", occ: "Investor", claims: [C3("self", "Business success over many years", 16000000, 22000000, null, { sof: true })],
    text: `The wealth story is one vague line, "business success", and no document supports it. A large amount with no evidence cannot be approved on the customer's word.` }
});
STORY3.hnw[1] = K => ({
  h: { trig: "wealth", pep: "none", occ: "Property owner", claims: [C3("prop", PRP, 15500000, 20000000, { t: 0, age: 500, r: -400 }, { sof: true })],
    text: `The sale of a family property is documented by a contract of sale in the customer's name. It records a past event, so its age is not a problem. The money arrived long before the account opened.` },
  d: { trig: "wealth", pep: "none", occ: "Trader", outcome: "decline", hit: PH("c", "Sanctions list", "Strong", "true", "Trader", 88, [], "Strong name match."), claims: [C3("prop", PRP, 15500000, 20000000, { t: 0, age: 500, r: -400 }, { sof: true })],
    gap: { screen: { t: `${K.n} is a true match to a sanctions list entry. Date of birth, nationality and place agree.`, rec: ["screen"], why: "The evidence is complete, so the file looks tidy. The list entry matches on identifiers. A true sanctions match is not settled by the analyst." } },
    text: `The wealth is documented in full. Screening returns a sanctions list entry that matches the customer on date of birth, nationality and place. A true sanctions match is escalated to compliance. The customer is not told why.` }
});
STORY3.hnw[2] = K => ({
  h: { trig: "wealth", pep: "none", occ: "Company director", claims: [C3("loan", "Bank loan used for the deposit", 15200000, 19000000, { t: 0, age: 250, r: -30 }, { sof: true })],
    odd: { c1: { t: "Borrowed money looks like a poor source for a large deposit. The agreement is in the customer's name and the statement shows the loan arriving before the account opened.", rec: ["ev_recv"], why: "A loan is a legitimate source of funds when the agreement and the proof of receipt are in the file. The analyst's question is whether the evidence fits, and here it does." } },
    text: `The deposit comes from a bank loan, which looks odd for a wealthy customer. The loan agreement is in the customer's name and the proof of receipt is dated before the account opened.` },
  d: { trig: "wealth", pep: "none", occ: "Company director", claims: [C3("prop", PRP, 15500000, 20000000, { t: 0, age: 200, r: 12 }, { sof: true })],
    text: `The contract of sale is in the customer's name and covers the full price. The proof of receipt is dated 12 days after the account opened. Money that arrives after the account opened cannot be the source of the opening deposit.` }
});
STORY3.hnw[3] = K => ({
  h: { trig: "wealth", pep: "none", occ: "Investor", claims: [C3("shares", SHR, 8000000, 10500000, { t: 0, age: 340 }, { sof: true }), C3("inherit", INH, 8000000, 10000000, { t: 0, r: -700 })],
    odd: { c1: { t: "The broker statement is almost a year old. It is inside the 12 month rule.", rec: ["ev_date"], why: "The desk rule is a statement dated within 12 months. It is, so it stands." } },
    text: `Two sources, each with its own document in the customer's name. The broker statement is 11 months old, inside the rule. The estate papers record a past event and show the money arriving long before the account opened.` },
  d: { trig: "wealth", pep: "none", occ: "Investor", claims: [C3("shares", SHR, 15500000, 20000000, { t: 0, age: 60, c: 0.45 }, { sof: true })],
    text: `The broker statement is in the customer's name, fresh and shows the money arriving before the account opened. It shows under half of the sale the customer claims. A document that proves part of the claim proves only that part.` }
});

STORY3.cash[0] = K => ({
  h: { trig: "cash", pep: "none", occ: "Owner, " + K.biz, claims: [C3("self", SELF, 1500000, 3500000, { t: 1, age: 70 }, { sof: true })],
    text: `${K.n} runs a cash-heavy business, ${K.biz}. The deposit is business profit. The financial statements are in the customer's name, recent, and cover the full amount. Cash-heavy businesses are an EDD trigger because the cash is hard to trace, not because the owner is suspect.` },
  d: { trig: "cash", pep: "none", occ: "Owner, " + K.biz, outcome: "refer", claims: [C3("self", "Profit retained from the business over 5 years", 1500000, 2800000, { t: 1, age: 60 }), C3("self", CASHD, 1200000, 2800000, null, { sof: true })],
    gap: { c2: { t: "The opening deposit is cash with no source in the file. The business statements explain the profit, not this deposit.", rec: ["ev_list"], why: "The wealth evidence is fine. The deposit itself has no document, and the customer's own word is not evidence." } },
    text: `The business statements are fine and cover the retained profit. The opening deposit is a cash sum with no document at all. The evidence is good for one claim and silent on the money actually being paid in.` }
});
STORY3.cash[1] = K => ({
  h: { trig: "cash", pep: "none", occ: "Owner, " + K.biz, claims: [C3("self", SELF, 1500000, 3000000, { t: 0, age: 80 }, { sof: true }), C3("loan", "Bank loan for the business", 1000000, 2000000, { t: 0, r: -200 })],
    text: `${K.n} owns ${K.biz}, which takes mostly cash. The tax return is in the customer's name and recent. The bank loan agreement is in the customer's name and shows receipt well before the account opened.` },
  d: { trig: "cash", pep: "none", occ: "Owner, " + K.biz, claims: [C3("self", SELF, 1500000, 3000000, { t: 1, age: 460 }, { sof: true })],
    text: `${K.biz} takes mostly cash. The financial statements are in the customer's name and show the full amount, but they are 15 months old. A profit statement must be dated within 12 months.` }
});
STORY3.cash[2] = K => ({
  h: { trig: "cash", pep: "none", occ: "Owner, " + K.biz, claims: [C3("self", SELF, 1500000, 3200000, { t: 1, age: 55, fmt: true }, { sof: true })],
    odd: { c1: { t: "The statements print the owner's name surname first in capitals. It is the same person at the same address.", rec: ["ev_hold"], why: "A name order difference is a format difference. The address printed on the statements is the customer's address." } },
    text: `${K.biz} takes mostly cash. The financial statements print the owner's name in another order. The address printed on them is the customer's own, so this is a format difference.` },
  d: { trig: "cash", pep: "none", occ: "Owner, " + K.biz, claims: [C3("self", SELF, 1500000, 3200000, { t: 1, age: 55, h: "co" }, { sof: true })],
    text: `The financial statements are recent and show the full amount. They belong to another company, ${K.co}. A document for someone else does not support the customer's claim, however tidy it looks.` }
});
STORY3.cash[3] = K => ({
  h: { trig: "cash", pep: "none", occ: "Owner, " + K.biz, claims: [C3("self", SELF, 1500000, 2600000, { t: 1, age: 65 }), C3("prop", "Sale of a lot", 1800000, 3000000, { t: 1, age: 700, r: -1 }, { sof: true })],
    odd: { c2: { t: "The proof of receipt is dated one day before the account opened. That is close, but it is before.", rec: ["ev_recv"], why: "The rule is that the money arrived before the account opened. One day before meets it." } },
    text: `The business statements are fine. The opening deposit comes from the sale of a lot and the title deed is in the customer's name. The money arrived one day before the account opened. Close, but before.` },
  d: { trig: "cash", pep: "none", occ: "Owner, " + K.biz, outcome: "refer", claims: [C3("self", "Profit retained from the business over 5 years", 1500000, 2600000, { t: 1, age: 65 }), C3("self", CASHD, 1800000, 3000000, { t: 1, age: 65, c: 0.6 }, { sof: true })],
    gap: { c2: { t: "The statements account for about 60 percent of the deposit. The rest has no source in the file.", rec: ["ev_amt"], why: "The statements are real and in the customer's name, but the amount they show is less than the deposit. The unexplained part has no evidence." } },
    text: `The business statements are fine. For the deposit, they cover only part of the amount paid in. The rest is unexplained cash. Good evidence for the business does not explain the whole deposit.` }
});

STORY3.partial[0] = K => ({
  h: { trig: "wealth", pep: "none", occ: "Company director", claims: [C3("prop", PRP, 8500000, 11000000, { t: 0, age: 2300, r: -1500 }, { sof: true }), C3("shares", SHR, 8500000, 11000000, { t: 1, age: 400, r: -300 })],
    odd: { c1: { t: "The contract of sale is six years old, which looks stale. It records a past event, and the money arrived years before the account opened.", rec: ["ev_date"], why: "The 12 month rule is for income, profit and balance documents. A contract records an event and may be old." } },
    text: `Two sources, both fully documented. The contract of sale is six years old, which looks stale but records a past event. The contract notes show the proceeds arriving before the account opened.` },
  d: { trig: "wealth", pep: "none", occ: "Company director", claims: [C3("prop", PRP, 8500000, 11000000, { t: 0, age: 400, r: -300, c: 0.4 }, { sof: true }), C3("shares", SHR, 8500000, 11000000, { t: 1, age: 400, r: -300 })],
    text: `Two sources. The share sale is fully documented. The property sale contract is in the customer's name and shows less than half of the price claimed. The wealth story is real, but the evidence covers only part of it.` }
});
STORY3.partial[1] = K => ({
  h: { trig: "wealth", pep: "none", occ: "Executive", claims: [C3("salary", "Savings from salary over 12 years", 8000000, 10000000, { t: 1, age: 90 }, { sof: true }), C3("gift", GFT, 8000000, 9000000, { t: 0 })],
    text: `Two sources, each with a document in the customer's name. The employer letter is recent and states the full pay. The gift letter names the customer as the recipient and shows receipt before the account opened.` },
  d: { trig: "wealth", pep: "none", occ: "Executive", claims: [C3("salary", "Savings from salary over 12 years", 8000000, 10000000, { t: 1, age: 90 }, { sof: true }), C3("gift", GFT, 8000000, 9000000, { t: 0, h: "other" })],
    text: `The employer letter is fine. The gift letter is complete and signed, but it names someone else as the recipient. A gift to another person does not support the customer's claim.` }
});
STORY3.partial[2] = K => ({
  h: { trig: "wealth", pep: "none", occ: "Consultant", claims: [C3("self", "Profit from the customer's own consulting firm", 15500000, 19000000, { t: 0, age: 120, fmt: true }, { sof: true })],
    odd: { c1: { t: "The tax return prints the name surname first in capitals. It is the same person at the same address.", rec: ["ev_hold"], why: "A name order difference is a format difference. The address printed on the return is the customer's." } },
    text: `One source, the customer's own firm. The tax return covers the full amount and is recent. It prints the name in another order, with the customer's own address, which is a format difference.` },
  d: { trig: "wealth", pep: "none", occ: "Consultant", claims: [C3("prop", PRP, 8000000, 10000000, { t: 0, age: 500, r: -400 }, { sof: true }), C3("shares", SHR, 8000000, 10000000, { t: 0, age: 100, c: 0.5 })],
    text: `The property sale is fully documented. The broker statement for the share sale is in the customer's name and fresh, but it shows only half of the proceeds claimed. The story is real. The evidence covers part of it.` }
});
STORY3.partial[3] = K => ({
  h: { trig: "wealth", pep: "none", occ: "Executive", claims: [C3("salary", "Savings from salary over 12 years", 8000000, 10000000, { t: 2, age: 200 }, { sof: true }), C3("loan", LON, 8000000, 10000000, { t: 0, r: -2 })],
    odd: { c2: { t: "The loan arrived two days before the account opened, which looks too close.", rec: ["ev_recv"], why: "Two days before is still before. The agreement is in the customer's name." } },
    text: `Two sources, both documented in the customer's name. The loan proceeds arrived two days before the account opened. That is close, but before.` },
  d: { trig: "wealth", pep: "none", occ: "Executive", claims: [C3("salary", "Savings from salary over 12 years", 8000000, 10000000, { t: 2, age: 200 }, { sof: true }), C3("loan", LON, 8000000, 10000000, { t: 0, r: 9 })],
    text: `The tax return is fresh and in the customer's name. The loan agreement is also in the customer's name, but the proceeds arrived nine days after the account opened. They cannot be the source of the opening deposit.` }
});
