/* ===== desk4_stories.js: Desk 4 (periodic and trigger review) story structure. STORY4.<shape>[v](K) returns {h, d}: the honest and the risky version of one story.
   Fields: occ, exp (what the file expects: src, cash "Low" or "Mostly cash", cty a list of countries), chg (changes recorded since the last approval: addr, role or link, each with a sup flag
   for a document in the file), act (the 12 month summary: kind fit, up, down or dormant; ratio of actual to expected; cash share of credits; counterparties by country; large items),
   hit (a screening hit on the customer c or on the linked person l), outcome (keep, raise, lower, edd, txn, docs), fac (factor overrides), kw (words a raise reason must use),
   req, odd and gap rows, text. Place tokens: PH1 and PH2 (Philippine cities), VAL (Valdera, Low), KAR (Karnesia, Medium), ORS (Orsolia, High). All invented. ===== */
const STORY4 = { change: [], activity: [], screen: [], steady: [] };
const A4 = o => Object.assign({ kind: "fit", ratio: 1, cash: 0.02, cty: [["Philippines", 16]], big: [] }, o);
const EXP_SAL = { src: "Salary", cash: "Low", cty: ["Philippines"] };
const EXP_BIZ = { src: "Business sales", cash: "Low", cty: ["Philippines"] };
const PH4 = (on, list, strength, disp, role, n, diff, note) => ({ on, list, strength, disp, role, src: (list === "Adverse media" ? "Practice news archive, article " : "Practice " + list.toLowerCase() + ", entry ") + n, diff: diff || [], note: note || (strength + " name match.") });

STORY4.change[0] = K => ({
  h: { occ: "Teacher", exp: EXP_SAL, chg: [{ k: "addr", old: "PH1", now: "PH2", sup: true }], act: A4(), outcome: "keep", kw: "", text: `${K.n} moved to another city in the Philippines and sent a bill for the new address. The country risk does not change. Update the profile and keep the rating.` },
  d: { occ: "Teacher", exp: EXP_SAL, chg: [{ k: "addr", old: "PH1", now: "ORS", sup: true }], act: A4(), outcome: "raise", kw: "address|moved|move|relocat|orsol|country|bill",
    gap: { addr: { t: "The customer now lives in Orsolia, a High risk country on the desk's list. The bill in the file confirms it.", rec: ["chg"], why: "A move to a higher-risk place is a trigger event. The change record shows it." } },
    text: `${K.n} moved to Orsolia, which is High risk on the desk's country list, and sent a bill. The move is a trigger event. The risk of where the customer lives went up.` }
});
STORY4.change[1] = K => ({
  h: { occ: "Accountant", exp: EXP_SAL, chg: [{ k: "role", old: "Staff accountant, " + K.co, now: "Accounting manager, " + K.co, real: false, sup: true }], act: A4(), outcome: "keep", kw: "", text: `${K.n} was promoted at the same employer. An employer letter is in the file. A promotion is not a new business role. Update the profile and keep the rating.` },
  d: { occ: "Employee", exp: EXP_SAL, chg: [{ k: "role", old: "Employee, " + K.co, now: "Director, " + K.co2, real: true, sup: false }], act: A4(), outcome: "docs", req: [["r_role"]], kw: "role|director|position",
    gap: { role: { t: `${K.n} is now a director of ${K.co2}. The file still says employee and nothing in it shows the role.`, rec: ["chg"], why: "A new business role is a trigger event. A change the customer reports with no document is not settled." } },
    text: `The customer reported a new role as director of ${K.co2}. There is no registry record or letter. A new business role is a trigger event, and with no document the file cannot be updated yet.` }
});
STORY4.change[2] = K => ({
  h: { occ: "Engineer", exp: EXP_SAL, chg: [{ k: "addr", old: "PH1", now: "VAL", sup: true }], act: A4(), outcome: "keep", kw: "",
    odd: { addr: { t: "The new address is abroad, which looks like a trigger. Valdera is Low on the desk's country list and the bill is in the file.", rec: ["chg"], why: "A foreign address is not a trigger by itself. The country risk is what counts, and it is Low." } },
    text: `${K.n} moved abroad to Valdera and sent a bill. A foreign address looks like a trigger, but Valdera is Low on the desk's list. The country risk does not go up.` },
  d: { occ: "Engineer", exp: EXP_SAL, chg: [{ k: "addr", old: "PH1", now: "KAR", sup: false }], act: A4(), outcome: "docs", req: [["r_poa"]], kw: "address|moved|move|karnes|country",
    gap: { addr: { t: "The customer says the address is in Karnesia, a Medium risk country, and nothing in the file shows it.", rec: ["chg"], why: "A move to a higher-risk place is a trigger event. With no proof of address the file cannot be updated." } },
    text: `The customer reported a new address in Karnesia, Medium risk on the desk's list, by phone. There is no bill or other proof. The move is a trigger event and the file cannot be updated without a document.` }
});
STORY4.change[3] = K => ({
  h: { occ: "Nurse", exp: EXP_SAL, chg: [{ k: "addr", old: "PH1", now: "PH2", sup: true }, { k: "role", old: "Nurse, " + K.co, now: "Nurse, " + K.co2, real: false, sup: true }], act: A4(), outcome: "keep", kw: "",
    odd: { role: { t: "A new employer looks like a role change. It is the same type of job and an employer letter is in the file.", rec: ["chg"], why: "A new employer for the same type of job is not a new business role." } },
    text: `${K.n} changed employer and city. The job is the same and both changes have documents in the file. Neither is a trigger event. Update the profile and keep the rating.` },
  d: { occ: "Consultant", exp: EXP_SAL, chg: [{ k: "role", old: "Consultant, " + K.co, now: "Treasurer, " + K.co2, real: true, sup: true }], act: A4(), outcome: "raise", kw: "role|treasurer|position|officer",
    gap: { role: { t: `${K.n} is now the treasurer of ${K.co2}. The registry record in the file shows it. The file's rating still reflects the old role.`, rec: ["chg"], why: "A new business role is a trigger event. The role now handles money for another company, which raises the customer risk." } },
    text: `The registry record in the file shows ${K.n} as treasurer of ${K.co2}. Everything is documented, so the file is tidy. The new role is a trigger event and it raises the customer risk.` }
});

STORY4.activity[0] = K => ({
  h: { occ: "Shop owner", exp: EXP_BIZ, act: A4({ ratio: 1.05 }), outcome: "keep", kw: "", text: `The activity summary matches what the file expects: the same source, the same countries and about the expected amount each month. Keep the rating.` },
  d: { occ: "Shop owner", exp: EXP_BIZ, act: A4({ kind: "up", ratio: 2.8, big: [["Transfers in from an individual", 0.45, "Philippines", false]] }), outcome: "txn", fac: { a_fit: ["H"] }, kw: "",
    gap: { activity: { t: "Money in is far above the file's expectation, and almost half of it is one transfer in from an individual with nothing to explain it.", rec: ["act_in", "act_large"], why: "The file said to expect business sales. The summary shows nearly three times as much, with a large transfer that no document explains." } },
    text: `Money in is about 2.8 times what the file expects. Nearly half arrives as one transfer from an individual and nothing in the file explains it. A gap is a reason to look. Nothing explains it, so refer it for transaction review.` }
});
STORY4.activity[1] = K => ({
  h: { occ: "Property owner", exp: EXP_SAL, act: A4({ kind: "up", ratio: 2.2, big: [["Sale of property (sale contract in the file)", 0.4, "Philippines", true]] }), outcome: "keep", fac: { a_fit: ["L"] }, kw: "",
    text: `Money in is about 2.2 times the expectation. The large item is a property sale, and the sale contract is in the file. A gap is a reason to look, not proof. Here a document explains it. Keep the rating and name the contract.` },
  d: { occ: "Trader", exp: EXP_SAL, act: A4({ kind: "up", ratio: 1.0, cash: 0.4, cty: [["Philippines", 9], ["Orsolia", 6]] }), outcome: "txn", fac: { a_fit: ["H"], g_flow: ["H"] }, kw: "",
    gap: { mix: { t: "A large share of money in is cash deposits and six counterparties are in Orsolia, a High risk country. The file expected salary and no cash.", rec: ["act_cash", "act_cp"], why: "The total looks right, but the types and countries are not what the file expects." } },
    text: `The total is close to the expectation, so the amount looks fine. The mix is not: 40 percent of the credits are cash deposits and six counterparties are in Orsolia. The file expected salary and no cash.` }
});
STORY4.activity[2] = K => ({
  h: { occ: "Cash-heavy shop owner", exp: { src: "Business sales, mostly cash", cash: "Mostly cash", cty: ["Philippines", "Valdera"] }, act: A4({ cash: 0.6, cty: [["Philippines", 9], ["Valdera", 5]] }), outcome: "keep", kw: "",
    odd: { mix: { t: "Cash deposits are 60 percent of credits and five counterparties are in Valdera. Both look heavy, and both are what the file says to expect.", rec: ["act_cash", "act_cp"], why: "The file expects mostly cash and Valdera counterparties. Activity that matches the file is not a gap, however heavy it looks." } },
    text: `Cash is 60 percent of the credits and five counterparties are in Valdera. That looks heavy, but the file says to expect mostly cash and Valdera counterparties. The activity matches the file.` },
  d: { occ: "Shop owner", exp: EXP_BIZ, act: A4({ kind: "dormant", ratio: 1, big: [["Transfer in from abroad", 0.5, "Valdera", false]], cty: [["Philippines", 3], ["Valdera", 2]] }), outcome: "txn", fac: { a_fit: ["H"] }, kw: "",
    gap: { timing: { t: "Nothing came in for nine months. Then three months of large credits arrived, half of them one transfer from abroad.", rec: ["act_month", "act_large"], why: "The average looks close to the file's expectation, but the months do not. A long-dormant account that wakes is a trigger event." } },
    text: `The 12 month average is about what the file expects, so the totals look fine. Nothing came in for nine months. Then three months of large credits arrived, half of it one transfer from abroad. The average hides the pattern.` }
});
STORY4.activity[3] = K => ({
  h: { occ: "Executive", exp: EXP_SAL, act: A4({ ratio: 1.6, big: [["Annual bonus (payslip in the file)", 0.3, "Philippines", true]] }), outcome: "keep", kw: "",
    odd: { activity: { t: "Money in is 1.6 times the expectation, which looks high. A bonus accounts for it and the payslip is in the file.", rec: ["act_in", "act_large"], why: "The increase is inside the range this desk treats as normal, and a document explains the large item." } },
    text: `Money in is 1.6 times the expectation, which looks high. A bonus accounts for it and the payslip is in the file. The increase is inside this desk's normal range. Keep the rating.` },
  d: { occ: "Consultant", exp: EXP_SAL, act: A4({ kind: "down", ratio: 0.3 }), outcome: "docs", req: [["r_income"]], kw: "",
    gap: { activity: { t: "Money in fell to under a third of the file's expectation and nothing in the file says why.", rec: ["act_in", "act_month"], why: "A big drop is a big change in activity. It may mean the income stopped, so the occupation and income on file may be out of date." } },
    text: `Money in is under a third of what the file expects. A big change in activity is a trigger event, and a drop may mean the income on file is out of date. Ask for updated proof of income.` }
});

STORY4.screen[0] = K => ({
  h: { occ: "Teacher", exp: EXP_SAL, hit: PH4("c", "Adverse media", "Medium", "false", "Barangay tanod", "A-77", ["dob", "place"]), act: A4(), outcome: "keep", kw: "", text: `A news article names someone with the customer's name. The date of birth and the town differ from the customer. It is a namesake. Keep the rating.` },
  d: { occ: "Teacher", exp: EXP_SAL, hit: PH4("c", "Adverse media", "Strong", "true", "Teacher", "A-78", [], "Article names the person and the school where the customer teaches."), act: A4(), outcome: "edd", kw: "media|article|news|adverse|match",
    gap: { screen: { t: "An article about fraud names the customer. Date of birth, nationality and place match.", rec: ["screen"], why: "The file and the activity look fine. Screening is the only record that shows the adverse media." } },
    text: `The file and the activity look fine. Screening returns an article about a fraud case that matches the customer on date of birth, nationality and place. Adverse media on the right person is a trigger event.` }
});
STORY4.screen[1] = K => ({
  h: { occ: "Engineer", exp: EXP_SAL, chg: [{ k: "link", name: K.rel, sup: true }], hit: PH4("l", "PEP list", "Weak", "false", "Retired inspector", 140, ["dob", "nat"]), act: A4(), outcome: "keep", kw: "", text: `${K.rel} was added as a joint holder. The only hit is a weak PEP entry that differs on date of birth and nationality. It is a different person. Keep the rating.` },
  d: { occ: "Engineer", exp: EXP_SAL, chg: [{ k: "link", name: K.rel, sup: true }], hit: PH4("l", "PEP list", "Strong", "true", "City councillor", 141), act: A4(), outcome: "edd", kw: "pep|link|joint|holder|match",
    gap: { screen: { t: `${K.rel}, added as a joint holder, is a politically exposed person. The list entry matches on date of birth, nationality and place.`, rec: ["screen", "chg"], why: "A new link to a PEP is a trigger event. The change record shows the new holder and screening shows the PEP entry." } },
    text: `${K.rel} was added as a joint holder. The PEP list entry matches on date of birth, nationality and place. A new link to a PEP is a trigger event. It needs enhanced due diligence.` }
});
STORY4.screen[2] = K => ({
  h: { occ: "Nurse", exp: EXP_SAL, hit: PH4("c", "Adverse media", "Strong", "false", "Nurse", "A-91", ["dob"], "Article names a nurse with the customer's name and town."), act: A4(), outcome: "keep", kw: "",
    odd: { screen: { t: "A strong media hit names a nurse in the customer's town. The date of birth differs by decades, so it is a different person.", rec: ["screen"], why: "Name, role and town match, but the date of birth does not. Clearing it needs the identifier that separates the two." } },
    text: `A strong media hit names a nurse in the customer's town. The role and place match, but the date of birth differs by decades. It is a different person. The identifier that separates them is the date of birth.` },
  d: { occ: "Accountant", exp: EXP_SAL, hit: PH4("c", "Adverse media", "Strong", "true", "Accountant", "A-92"), act: A4(), outcome: "edd", kw: "media|article|news|adverse|match",
    gap: { screen: { t: "An article about a bribery case names the customer. Date of birth, nationality and place match.", rec: ["screen"], why: "The file is tidy and the activity fits. Only screening shows the media." } },
    text: `Everything in the file is tidy. Screening returns an article about a bribery case that matches the customer on date of birth, nationality and place. The tidy file does not change what the match shows.` }
});
STORY4.screen[3] = K => ({
  h: { occ: "Architect", exp: EXP_SAL, chg: [{ k: "link", name: K.rel, sup: true }], hit: PH4("l", "PEP list", "Strong", "false", "Provincial governor", 150, ["dob", "role"]), act: A4(), outcome: "keep", kw: "",
    odd: { screen: { t: "A strong PEP entry shares the new holder's name and nationality. The date of birth and the role differ, so it is a different person.", rec: ["screen"], why: "Name and nationality match, but date of birth and role do not. A strong label is not a match." } },
    text: `${K.rel} was added as a joint holder. A strong PEP entry shares the name and nationality, but the date of birth and role differ. The strength label is not a match. It is a different person.` },
  d: { occ: "Architect", exp: EXP_SAL, chg: [{ k: "link", name: K.rel, sup: true }], hit: PH4("l", "PEP list", "Weak", "true", "Provincial board member", 151), act: A4(), outcome: "edd", kw: "pep|link|joint|holder|match",
    gap: { screen: { t: `${K.rel}, the new joint holder, is a politically exposed person. The entry is labelled weak, but date of birth, nationality and place match.`, rec: ["screen", "chg"], why: "A weak label does not make a match weak. The identifiers match." } },
    text: `${K.rel} was added as a joint holder. The PEP entry is labelled weak, but date of birth, nationality and place all match. The label is not the test. The identifiers are.` }
});

STORY4.steady[0] = K => ({
  h: { occ: "Teacher", exp: EXP_SAL, act: A4({ ratio: 0.97 }), outcome: "keep", kw: "", text: `The file and the 12 months agree. The amount, the source and the countries are what the file expects. Nothing changed. Keep the rating and write down why.` },
  d: { occ: "Teacher", exp: EXP_SAL, act: A4({ ratio: 1.0, cty: [["Philippines", 14], ["Orsolia", 1]], big: [["Transfer out to a company", 0.08, "Orsolia", false, "out"]] }), outcome: "txn", fac: { a_fit: ["H"], g_flow: ["H"] }, kw: "",
    gap: { mix: { t: "One large transfer out went to a company in Orsolia, a High risk country, and nothing in the file explains it.", rec: ["act_large", "act_cp"], why: "The totals look right. The large items list shows one transfer to a High risk country that the file does not expect." } },
    text: `The totals match the file. The large items list shows one transfer out to a company in Orsolia, a High risk country, with nothing in the file to explain it. The tidy total hides a large item.` }
});
STORY4.steady[1] = K => ({
  h: { occ: "Teacher", exp: EXP_SAL, chg: [{ k: "addr", old: "KAR", now: "PH1", sup: true }], act: A4(), outcome: "lower", kw: "", text: `The customer moved from Karnesia, Medium risk, back to the Philippines, Low. A bill in the file proves the new address and the activity fits. The place risk went down, so the rating can go down. Name the bill.` },
  d: { occ: "Teacher", exp: EXP_SAL, chg: [{ k: "addr", old: "KAR", now: "PH1", sup: false }], act: A4(), outcome: "docs", req: [["r_poa"]], kw: "",
    gap: { addr: { t: "The customer says the address is back in the Philippines and nothing in the file shows it.", rec: ["chg"], why: "Lowering a rating needs a named record. The customer's word, however polite, is not a record." } },
    text: `The customer has been with the bank for years, is polite and has a quiet account. The customer says the address is back in the Philippines, but no document shows it. A polite customer is not a reason to lower a rating. Ask for proof of address.` }
});
STORY4.steady[2] = K => ({
  h: { occ: "Shop owner", exp: EXP_BIZ, act: A4({ ratio: 0.9, cash: 0.22 }), outcome: "keep", kw: "",
    odd: { mix: { t: "Cash deposits are 22 percent of credits, which looks like a lot. It is inside what this desk expects for low cash use.", rec: ["act_cash"], why: "Some cash is normal. Under the 25 percent line this desk uses, it does not change the picture." } },
    text: `Cash deposits are 22 percent of credits. That looks like a lot, but it is inside what the desk treats as low cash use. The amount and the countries fit the file. Keep the rating.` },
  d: { occ: "Shop owner", exp: EXP_BIZ, act: A4({ ratio: 1.0, cty: [["Philippines", 10], ["Valdera", 4]] }), outcome: "txn", fac: { a_fit: ["H"] }, kw: "",
    gap: { mix: { t: "Four counterparties are in Valdera. The file expects Philippines only.", rec: ["act_cp"], why: "The amount fits, but the countries do not. The file did not expect money to move to or from Valdera." } },
    text: `The amount fits the file. Four counterparties are in Valdera, and the file expects the Philippines only. The total is tidy. The countries are not what the file said.` }
});
STORY4.steady[3] = K => ({
  h: { occ: "Retired", exp: EXP_SAL, chg: [{ k: "role", old: "Employee, " + K.co, now: "Retired", real: false, sup: true }], act: A4({ ratio: 0.7 }), outcome: "keep", kw: "",
    odd: { activity: { t: "Money in fell to 70 percent of the expectation, which looks like a drop. The customer retired and a letter in the file shows it.", rec: ["act_in", "chg"], why: "The drop is inside this desk's normal range and a document explains it." } },
    text: `The customer retired and a letter in the file shows it. Money in fell to 70 percent of the expectation. That is inside the normal range and a document explains it. Retirement is not a new business role. Keep the rating.` },
  d: { occ: "Retired", exp: EXP_SAL, act: A4({ kind: "dormant", ratio: 1, big: [["Transfers in from individuals", 0.6, "Philippines", false]], cty: [["Philippines", 6]] }), outcome: "txn", fac: { a_fit: ["H"] }, kw: "",
    gap: { timing: { t: "Nothing came in for nine months. Then large transfers in from individuals arrived in three months.", rec: ["act_month", "act_large"], why: "A long-dormant account that wakes with large transfers from individuals is a trigger event. The total hides the pattern." } },
    text: `The account was quiet for nine months. Then large transfers from individuals arrived over three months. The 12 month total is close to the expectation, so the amount looks fine. The months show the pattern.` }
});
