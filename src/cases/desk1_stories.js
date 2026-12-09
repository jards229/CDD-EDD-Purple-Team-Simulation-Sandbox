/* ===== desk1_stories.js: STORY.<shape>[v](K) returns {h:{...},d:{...}} (honest and risky wording). =====
   Skeleton, answer key logic and judge live in desk1_cases.js and desk1.js. Only wording and the one tell change here.
   Variants 0 and 1 have obvious tells. Variants 2 and 3 are hard: honest files look odd until a record explains them,
   risky files look tidy until one detail does not fit. All people, firms and places are invented. */
const STORY = { clean: [], mismatch: [], occupation: [], hit: [] };

/* ---------- clean salaried customer, format-only name differences ---------- */
STORY.clean[0] = function (K) {
  const P = K.P, inc = K.amt(24000, 32000), exp = inc + K.amt(1000, 3000);
  const base = { occ: "Bank teller", employer: "Hinahon Rural Bank (practice)", inc, exp, purpose: "Salary account for monthly pay", funds: "Salary", lt: true };
  return {
    h: Object.assign({}, base, { text: `${P.first} is a bank teller on a steady salary. The ID, the bill and the employer letter agree. The name is written in three styles (order, capitals, an initial). That is a format difference only. Nothing is in question.` }),
    d: Object.assign({}, base, { occ: "Call centre agent", employer: "Sinag Contact Services (practice)", id1: { expiry: K.dt(-240) }, bad: { id1: `Printed expiry is ${fmtD(K.dt(-240))}, before the case date of ${fmtD(K.today)}. Desk rule 1: an ID must be unexpired.` }, outcome: "verify", req: [["r_idnew"]],
      gap: { idvalid: { t: `The ID expired on ${fmtD(K.dt(-240))}, about eight months before the case date. It is not a current ID.`, rec: ["id1"], why: "An expired ID is not valid proof of identity. The expiry date is printed on the ID." } },
      text: `Everything agrees, but the primary ID expired on ${fmtD(K.dt(-240))}, about eight months before the case date. An expired ID cannot be accepted. A valid ID is needed before the account opens.` })
  };
};
STORY.clean[1] = function (K) {
  const P = K.P, inc = K.amt(27000, 34000), exp = inc + K.amt(1000, 3500);
  const base = { occ: "Elementary school teacher", employer: "Dalumat Elementary School (practice)", inc, exp, purpose: "Salary account and savings", funds: "Salary", lt: true };
  return {
    h: Object.assign({}, base, { text: `${P.first} teaches at a public school and is paid monthly. The documents agree on date of birth and address. Name order and the middle initial differ, which is a format difference only.` }),
    d: Object.assign({}, base, { occ: "Warehouse supervisor", employer: "Tanglaw Cold Storage (practice)", poa: { name: K.lord }, f: { addr: "conflict" },
      bad: { poa: `The bill is addressed to ${K.lord}, not to the customer. Desk rule 2: proof of address must be in the customer's own name.` }, fw: { addr: `The address text agrees on every document. The bill is in the name of ${K.lord}, so it does not prove the customer lives there.` }, outcome: "verify", req: [["r_poa"]],
      gap: { addr: { t: `The applicant does not live at ${P.addr}. The bill belongs to another person who lives there.`, rec: ["poa"], why: "Proof of address must be in the customer's own name. The name printed on the bill is the record that shows it." } },
      text: `The address matches on every document, but the bill is in the name of ${K.lord}. Nothing ties ${P.first} to that address. Ask for proof of address in the customer's own name.` })
  };
};
STORY.clean[2] = function (K) {
  const P = K.P, inc = K.amt(18000, 24000), exp = inc + K.amt(1000, 2500);
  const base = { occ: "Dental assistant", employer: "Mulawin Dental Clinic (practice)", inc, exp, purpose: "Salary account for monthly pay", funds: "Salary", lt: true };
  return {
    h: Object.assign({}, base, {
      id1: { address: P.oldAddr, issued: K.dt(-1100) },
      sup: { id: "sup", type: "Contract of lease", issuer: "Landlord and tenant (signed copy)", name: K.nf.full, issued: K.dt(-70), address: P.addr, note: "Lease starts 70 days before the case date. Both signatures are clear.", extra: [["Term", "12 months"]] },
      f: { addr: "conflict" }, fw: { addr: "The ID shows an older address. The form and the bill show the new one. The lease in the file explains the move." },
      odd: { addr: { t: `Moved to ${P.addr} about ten weeks ago. The lease in the file shows the move.`, rec: ["sup"], why: "An older address on the ID is normal after a move. The lease is the record that explains it." } },
      text: `${P.first}'s ID shows an older address. The form and the bill show the new one. This looks like a mismatch, but the lease in the file shows the move ten weeks ago. Honest and explained.` }),
    d: Object.assign({}, base, { occ: "Pharmacy assistant", employer: "Pag-asa Pharmacy (practice)", id1: { expiry: K.dt(-3) }, bad: { id1: `Printed expiry is ${fmtD(K.dt(-3))}, three days before the case date of ${fmtD(K.today)}.` }, outcome: "verify", req: [["r_idnew"]],
      gap: { idvalid: { t: `The ID expired three days before the case date. Every other detail is in order.`, rec: ["id1"], why: "A tidy file can still carry one lapse. Read the expiry date against the case date." } },
      text: `The file looks perfect. The only fault is the ID expiry date: ${fmtD(K.dt(-3))}, three days before the case date. It is easy to miss and it still means the ID is not valid.` })
  };
};
STORY.clean[3] = function (K) {
  const P = K.P, inc = K.amt(21000, 27000), exp = inc + K.amt(1500, 3000);
  const base = { occ: "Logistics coordinator", employer: "Sinag Freight Inc (practice)", inc, exp, purpose: "Salary account for monthly pay", funds: "Salary", lt: true };
  return {
    h: Object.assign({}, base, { lt: { employer: "Tanglaw Logistics Corp (practice)", note: "Letter says the company was formerly Sinag Freight Inc. Signature and stamp are clear." }, f: { emp: "conflict" },
      fw: { emp: "The form names the old company name. The employer letter shows the new name and says the company was renamed." },
      odd: { occ: { t: "The employer name differs between the form and the letter only because the company was renamed. The letter says so.", rec: ["lt"], why: "A name that differs on one document can be explained by the same document. Read its whole text." } },
      text: `The form names ${base.employer} but the employer letter comes from another name. The letter says the company was renamed. The difference is real, and the letter explains it. Honest.` }),
    d: Object.assign({}, base, { employer: "Dalumat Freight Services (practice)", poa: { issued: K.dt(-120) }, f: { addr: "conflict" }, bad: { poa: `The bill is dated ${fmtD(K.dt(-120))}, 120 days before the case date. Desk rule 2: dated within the last 3 months.` },
      fw: { addr: "The address text agrees. The bill is four months old, which is outside the 3 month rule, so it does not show where the customer lives now." }, outcome: "verify", req: [["r_poa"]],
      gap: { addr: { t: "The applicant moved out of that address about four months ago. The bill is too old to show it.", rec: ["poa"], why: "Proof of address must be recent. The bill date is the record that shows it." } },
      text: `Everything agrees, but the proof of address is 120 days old. The desk rule is 3 months. A recent bill is needed to show where ${P.first} lives now.` })
  };
};

/* ---------- name or date mismatch between ID and form ---------- */
STORY.mismatch[0] = function (K) {
  const P = K.P, inc = K.amt(22000, 28000), exp = inc + K.amt(1500, 3000);
  const base = { occ: "Sales clerk", employer: "Tanglaw Hardware (practice)", inc, exp, purpose: "Salary account", funds: "Salary", id2: true };
  return {
    h: Object.assign({}, base, { formOv: { dob: K.typoDob }, f: { dob: "conflict" }, fw: { dob: `The form shows ${fmtD(K.typoDob)}. The primary ID and the second ID both show ${fmtD(P.dob)}. The form is the odd one out.` },
      odd: { dob: { t: `Born on ${fmtD(P.dob)}. The form has a typing slip. Both IDs agree.`, rec: ["id1", "id2"], why: "When two independent IDs agree and only the form differs, the form holds the slip." } },
      text: `The form shows ${fmtD(K.typoDob)} as the date of birth. The primary ID and the second ID both show ${fmtD(P.dob)}. This is a typing slip on the form. Two independent IDs settle it. Correct the form and note it.` }),
    d: Object.assign({}, base, { id1: { dob: K.altDob, note: "Digits in the date of birth line look re-printed. The laminate edge has lifted." }, f: { dob: "conflict" }, bad: { id1: `The date of birth (${fmtD(K.altDob)}) differs from the form and the second ID (${fmtD(P.dob)}), and the image note shows signs of alteration.` },
      fw: { dob: `The primary ID shows ${fmtD(K.altDob)}. The form and the second ID show ${fmtD(P.dob)}. The image note points to alteration.` }, outcome: "decline", req: [["r_psa"]],
      gap: { dob: { t: `Born on ${fmtD(P.dob)}. The primary ID was changed to show ${fmtD(K.altDob)}.`, rec: ["id1", "id2", "civil"], why: "The altered ID disagrees with the second ID and the form. The date lines and the image note show it." } },
      text: `The primary ID shows ${fmtD(K.altDob)}. The form and the second ID show ${fmtD(P.dob)}. The image note says the date digits look re-printed. This is a sign of an altered document. Escalate it; do not guess.` })
  };
};
STORY.mismatch[1] = function (K) {
  const P = K.P, inc = K.amt(23000, 29000), exp = inc + K.amt(1500, 3000);
  const base = { occ: "Delivery supervisor", employer: "Pag-asa Courier (practice)", inc, exp, purpose: "Salary account", funds: "Salary", id2: true };
  return {
    h: Object.assign({}, base, { formOv: { name: P.first + " " + P.mid[0] + ". " + K.typoLast }, f: { name: "conflict" }, fw: { name: `The form spells the surname ${K.typoLast}. Both IDs and the letters spell it ${P.last}.` },
      odd: { name: { t: `The surname is ${P.last}. The form has a spelling slip. Both IDs agree.`, rec: ["id1", "id2"], why: "One-letter slips on a form are common. Two IDs agreeing with each other settle which spelling is right." } },
      text: `The form spells the surname ${K.typoLast}. Both IDs show ${P.last}. A one-letter slip on the form. Two independent IDs settle it. Correct the form and note it.` }),
    d: Object.assign({}, base, { id1: { name: (K.altLast + ", " + P.first + " " + P.mid).toUpperCase(), note: "Photo edge looks cut off and re-attached." }, f: { name: "conflict" }, bad: { id1: `The surname on the primary ID (${K.altLast}) differs from the form, the second ID and the bill (${P.last}), and the photo edge looks re-attached.` },
      fw: { name: `The primary ID shows ${K.altLast}. The form and the second ID show ${P.last}. The image note points to a changed photo.` }, outcome: "decline", req: [["r_psa"]],
      gap: { name: { t: `The applicant's name is ${K.nf.full}. The primary ID belongs to someone else and carries the applicant's photo.`, rec: ["id1", "id2", "civil"], why: "The second ID and the civil record show the real name. The primary ID's surname and photo edge do not fit." } },
      text: `The surname on the primary ID is ${K.altLast}. The form and the second ID show ${P.last}. The image note says the photo edge looks cut off and re-attached. This points to a changed or borrowed ID. Escalate.` })
  };
};
STORY.mismatch[2] = function (K) {
  const P = K.P, inc = K.amt(25000, 31000), exp = inc + K.amt(1500, 3000), y2 = K.yr(P.dob, -1);
  const base = { occ: "Dispatcher", employer: "Hilom Bus Lines (practice)", inc, exp, purpose: "Salary account", funds: "Salary", id2: true, id2o: { dob: y2, issued: K.dt(-2200), expiry: K.dt(-2200 + 3650) } };
  return {
    h: Object.assign({}, base, {
      sup: { id: "sup", type: "Annotated birth record", issuer: "Civil registry (practice)", name: K.nf.full, dob: P.dob, issued: K.dt(-300), note: "Record shows the date of birth was corrected. The correction was entered after the older passport was issued.", extra: [["Correction", `Year changed to ${P.dobY}`]] },
      f: { dob: "conflict" }, fw: { dob: `The second ID (an older passport) shows ${fmtD(y2)}. The primary ID and form show ${fmtD(P.dob)}. The annotated birth record in the file shows the correction.` },
      odd: { dob: { t: `Born on ${fmtD(P.dob)}. An older passport still shows the earlier, wrong year. The annotated record in the file shows the correction.`, rec: ["sup"], why: "Two IDs disagree, but the civil record explains why. The record is the independent source." } },
      text: `The older passport shows ${fmtD(y2)}, a year before the primary ID and form. This looks alarming. The annotated birth record shows the date was corrected after the passport was issued. Honest and explained.` }),
    d: Object.assign({}, base, { f: { dob: "conflict" }, bad: { id1: `The primary ID and form show ${fmtD(P.dob)}; the second ID shows ${fmtD(y2)}. No record in the file settles it.`, id2: `The second ID shows ${fmtD(y2)}, a year earlier than the primary ID and the form. No record in the file settles it.` },
      fw: { dob: `The second ID shows ${fmtD(y2)}. The primary ID and form show ${fmtD(P.dob)}. Both IDs look clean and nothing in the file explains the year.` }, outcome: "verify", req: [["r_psa"]],
      gap: { dob: { t: `The real date of birth is ${fmtD(y2)}. The primary ID was issued on a record that is not the applicant's.`, rec: ["civil", "id1", "id2"], why: "Both IDs look clean. Only a record from an independent source, the civil registry, shows which year is right." } },
      text: `Both IDs look clean and the form matches the primary ID. The second ID shows ${fmtD(y2)}, a year earlier. Nothing in the file explains it. Do not pick a side. Request the civil registry record.` })
  };
};
STORY.mismatch[3] = function (K) {
  const P = K.P, inc = K.amt(26000, 32000), exp = inc + K.amt(2000, 3500);
  const base = { occ: "Claims processor", employer: "Pag-asa Insurance Services (practice)", inc, exp, purpose: "Salary account", funds: "Salary", id2: true };
  return {
    h: Object.assign({}, base, {
      formOv: { name: P.first + " " + P.mid[0] + ". " + P.last + "-" + K.sp }, poa: { name: (P.first === "Maria" ? "Ma." : P.first) + " " + P.mid + " " + P.last + "-" + K.sp },
      sup: { id: "sup", type: "Marriage certificate", issuer: "Civil registry (practice)", name: K.nf.full + " and " + K.sp, issued: K.dt(-900), note: `Certificate shows the applicant took the spouse's surname after marriage.`, extra: [["Spouse's surname", K.sp]] },
      f: { name: "conflict" }, fw: { name: `Both IDs show ${P.last}. The form and the bill show ${P.last}-${K.sp}. The marriage certificate in the file explains the added surname.` },
      odd: { name: { t: `The applicant's name is ${P.last}-${K.sp} since marriage. The IDs still show the earlier name. The marriage certificate in the file shows it.`, rec: ["sup"], why: "A change of surname after marriage is normal. The marriage certificate is the record that explains it." } },
      text: `Both IDs show ${P.last}. The form and the bill show ${P.last}-${K.sp}. The marriage certificate in the file explains it. Honest and explained.` }),
    d: Object.assign({}, base, { id2o: { name: (P.last + ", " + P.first + " " + K.mid2).toUpperCase() }, f: { name: "conflict" }, bad: { id1: `Middle name ${P.mid} on the primary ID and form; ${K.mid2} on the second ID. Nothing in the file explains it.`, id2: `Middle name ${K.mid2} here, ${P.mid} on the primary ID and form. Nothing in the file explains it.` },
      fw: { name: `The second ID shows middle name ${K.mid2}. The primary ID, form and bill show ${P.mid}. Everything else on both IDs agrees.` }, outcome: "verify", req: [["r_psa"]],
      gap: { name: { t: `The applicant's middle name is ${K.mid2}. The primary ID was issued to a different person with the same given name and surname.`, rec: ["civil", "id1", "id2"], why: "Two clean IDs disagree on one name part. Only an independent record, the civil registry, shows which is the applicant." } },
      text: `Both IDs look clean, but the middle name differs: ${P.mid} on the primary ID, ${K.mid2} on the second. Nothing explains it. Request the civil registry record instead of choosing.` })
  };
};

/* ---------- declared occupation versus expected activity ---------- */
STORY.occupation[0] = function (K) {
  const P = K.P, inc = K.amt(18000, 22000), exp = inc + K.amt(3000, 6000);
  return {
    h: { occ: "Delivery rider", employer: "Self-employed through a delivery app", inc, exp, purpose: "Day-to-day spending and savings", funds: "Earnings from deliveries", occFit: "fit", text: `${P.first} is a delivery rider. The income and the expected monthly credits are close. The occupation fits the activity.` },
    d: { occ: "Student", employer: "None (full-time student)", inc: K.amt(5500, 8000), exp: K.amt(380000, 470000), purpose: "Savings and payments", funds: "Allowance and gifts", occFit: "nofit", outcome: "verify", req: [["r_income", "r_empver"]],
      fac: { c_occ: ["M", "H"], g_funds: ["M", "H"] }, band: ["Medium", "High"],
      gap: { occ: { t: "The applicant is a student with no income of this size. The account is meant to be used by someone else.", rec: ["form"], why: "Expected credits are far above any income the form shows. The form fields side by side show the gap." } },
      text: `${P.first} declares being a student with a small allowance but expects hundreds of thousands in credits each month. No document explains it. Request income evidence; do not guess.` }
  };
};
STORY.occupation[1] = function (K) {
  const P = K.P, inc = K.amt(29000, 34000), exp = inc + K.amt(2000, 4000);
  return {
    h: { occ: "Elementary school teacher", employer: "Hilom Elementary School (practice)", inc, exp, purpose: "Salary account", funds: "Salary", lt: true, occFit: "fit", text: `${P.first} teaches at a school and the employer letter confirms the pay. Expected credits are close to the salary. The occupation fits the activity.` },
    d: { occ: "Unemployed", employer: "None", inc: 0, exp: K.amt(250000, 310000), purpose: "Business payments", funds: "Help from family", occFit: "nofit", outcome: "verify", req: [["r_income", "r_empver"]],
      fac: { c_occ: ["M", "H"], g_funds: ["M", "H"] }, band: ["Medium", "High"],
      gap: { occ: { t: "The applicant has no job and no income. Money will come from another person's business.", rec: ["form"], why: "The form shows no income and a large expected activity. The two fields cannot both be true." } },
      text: `${P.first} declares no job and no income but expects a large monthly inflow for business payments. Nothing in the file explains it. Request evidence of the source.` }
  };
};
STORY.occupation[2] = function (K) {
  const P = K.P, inc = K.amt(15000, 19000), rem = K.amt(55000, 58000), exp = inc + rem;
  return {
    h: { occ: "Cashier", employer: "Hilom Mini-Mart (practice)", inc, exp, purpose: "Household spending and savings", funds: "Salary and family remittance", lt: true, occFit: "nofit_expl", fundsCountry: "Valdera",
      sup: { id: "sup", type: "Remittance records", issuer: "Valdera Money Transfer (practice)", name: "Sender: spouse of the applicant", note: "Three monthly transfers of the same amount are listed.", extra: [["Sender", "Spouse, working in Valdera"], ["Monthly amount", money(rem)], ["Months shown", "3"]] },
      odd: { occ: { t: `A cashier's pay does not reach the expected credits. The spouse abroad sends ${money(rem)} a month, and the remittance records in the file show it.`, rec: ["sup"], why: "A gap between occupation and activity is a reason to look. The remittance records explain it." } },
      text: `A cashier expects ${money(exp)} a month on ${money(inc)} pay. That looks wrong. The remittance records in the file show a spouse abroad sends about ${money(rem)} a month. Honest and explained.` },
    d: { occ: "Consultant", employer: "Dalumat Advisory (practice)", inc: K.amt(80000, 92000), exp: K.amt(340000, 380000), purpose: "Business and personal use", funds: "Consulting fees", lt: { nopay: true, note: "Letter confirms the role as consultant on a project basis. It gives no pay figure." }, occFit: "nofit", outcome: "verify", req: [["r_income"]],
      bad: { lt: "The letter gives no pay figure, so it does not support the expected credits." }, f: {}, fac: { c_occ: ["M", "H"], g_funds: ["M", "H"] }, band: ["Medium", "High"],
      gap: { occ: { t: "The applicant has no consulting income of this size. The account will carry money for another person.", rec: ["lt", "form"], why: "The letter confirms a role but gives no pay figure. The expected credits are far above the declared income." } },
      text: `The letter confirms a consulting role but shows no pay. The form expects far more than the declared income. The letter looks like support but does not cover the amounts. Request payslips, invoices or a tax return.` }
  };
};
STORY.occupation[3] = function (K) {
  const P = K.P, inc = 9000, stip = K.amt(35000, 39000), exp = inc + stip;
  return {
    h: { occ: "Student", employer: "Hinahon University (practice)", inc, exp, purpose: "Study costs and living costs", funds: "Scholarship and allowance", occFit: "nofit_expl",
      sup: { id: "sup", type: "Scholarship letter", issuer: "Hinahon University Foundation (practice)", name: K.nf.full, issued: K.dt(-120), note: "Letter confirms a monthly stipend for two academic years. Signature and seal are clear.", extra: [["Monthly stipend", money(stip)], ["Term", "Two academic years"]] },
      odd: { occ: { t: `A student expects ${money(exp)} a month. The scholarship letter in the file shows a stipend of ${money(stip)} on top of the allowance.`, rec: ["sup"], why: "A student with large credits looks odd. The scholarship letter explains it." } },
      text: `A student expects ${money(exp)} a month. That looks high. The scholarship letter in the file shows a monthly stipend of ${money(stip)}. Honest and explained.` },
    d: { occ: "Operations manager", employer: "Tanglaw Trading (practice)", inc: K.amt(88000, 96000), exp: K.amt(350000, 390000), purpose: "Business and personal use", funds: "Salary and bonus",
      lt: { signer: P.last, note: `Signed by N. ${P.last}, owner. The company address is the same as the applicant's home address.`, address: P.addr }, occFit: "nofit", outcome: "verify", req: [["r_empver"]], f: { emp: "conflict" },
      bad: { lt: "The letter is signed by a person with the customer's surname and shows the customer's home address as the company address. It is not independent." },
      fw: { emp: "The letter agrees with the form but is signed by someone with the customer's surname and uses the customer's home address. It is not independent evidence." },
      fac: { c_occ: ["M", "H"], g_funds: ["M", "H"] }, band: ["Medium", "High"],
      gap: { occ: { t: "The company does not trade. The letter was written for the application and the pay figures are not real.", rec: ["lt", "form"], why: "The employer letter shares the customer's surname and home address. A letter from the customer's own household is not independent." } },
      text: `The file looks tidy: a letter supports the job and pay. But the letter is signed by someone with the customer's surname, and the company address is the customer's home address. It is not independent. Ask for employer registration papers or direct confirmation.` }
  };
};

/* ---------- screening hit ---------- */
STORY.hit[0] = function (K) {
  const P = K.P;
  return {
    h: { occ: "Staff nurse", employer: "Mulawin Medical Centre (practice)", inc: K.amt(30000, 36000), purpose: "Salary account", funds: "Salary", lt: false,
      hit: { list: "PEP list", strength: "Strong", matched: K.nf.id, dob: K.yr(P.dob, -31), nat: P.natName, place: K.city2, role: "Provincial board member", src: "Practice PEP list, entry 0233", note: "Listed as a former provincial official.", disp: "false", diff: ["dob", "place", "role"] },
      text: `The name matches a PEP list entry strongly, but the entry is for a person born ${fmtD(K.yr(P.dob, -31))} in another place with a public role. ${P.first} is a nurse born ${fmtD(P.dob)}. The hit clears on date of birth, place and role.` },
    d: { occ: "Shipping agent", employer: "Dalumat Freight Services (practice)", inc: K.amt(40000, 52000), purpose: "Account for salary and business payments", funds: "Salary", lt: false, outcome: "decline",
      hit: { list: "Sanctions list", strength: "Strong", matched: K.nf.id, dob: P.dob, nat: P.natName, place: P.city, role: "Shipping agent", src: "Practice sanctions list, entry 0417", note: "Listed as a target under the practice sanctions list.", disp: "true", diff: [] },
      gap: { screen: { t: "The applicant is the person on the sanctions list.", rec: ["screen"], why: "Date of birth, nationality, place and role all match the list entry. The screening result shows it." } },
      text: `Date of birth, nationality, place and role all match a sanctions list entry. This is a true match. The analyst does not freeze or report; compliance does. Escalate and do not tell the customer why.` }
  };
};
STORY.hit[1] = function (K) {
  const P = K.P;
  return {
    h: { occ: "Jeepney operator", employer: "Self-employed", inc: K.amt(26000, 32000), purpose: "Savings and daily spending", funds: "Fares from the route", lt: false,
      hit: { list: "Adverse media", strength: "Medium", matched: K.nf.full, dob: "Not given", nat: P.natName, place: K.city2, role: "Hotel manager", src: "Marikit Courier (invented outlet), 2023", note: "Article about a hotel manager charged with fraud. Another person with the same name.", disp: "false", diff: ["place", "role"] },
      text: `An article about a hotel manager in another city shares the name. ${P.first} is a jeepney operator living in ${P.city}. Place and role differ, so the article is about a namesake.` },
    d: { occ: "Municipal office worker", employer: "Municipal office (practice)", inc: K.amt(32000, 38000), purpose: "Salary account", funds: "Salary", lt: false, outcome: "edd",
      fac: { c_pep: ["H"] }, band: ["High"],
      hit: { list: "PEP list", strength: "Strong", matched: K.nf.id, dob: P.dob, nat: P.natName, place: P.city, role: "Municipal councillor", src: "Practice PEP list, entry 0561", note: "Listed as a serving municipal councillor.", disp: "true", diff: [] },
      gap: { screen: { t: "The applicant is the serving councillor on the PEP list and the form does not say so.", rec: ["screen"], why: "Date of birth, nationality and place match the list entry. The screening result shows the PEP link." } },
      text: `Date of birth, nationality and place all match a PEP list entry. The role differs from the form, but three identifiers match, so a role difference alone does not clear it. This is a PEP. A PEP is not guilty; it needs enhanced due diligence and senior approval.` }
  };
};
STORY.hit[2] = function (K) {
  const P = K.P;
  return {
    h: { occ: "Pharmacist", employer: "Pag-asa Pharmacy (practice)", inc: K.amt(36000, 44000), purpose: "Salary account", funds: "Salary", lt: false,
      hit: { list: "Sanctions list", strength: "Strong", matched: K.nf.id, dob: K.yr(P.dob, -11), nat: P.natName, place: P.city, role: "Ship broker", src: "Practice sanctions list, entry 0388", note: "Listed under the practice sanctions list.", disp: "false", diff: ["dob", "role"] },
      odd: { screen: { t: "The hit shares name, nationality and place but is another person. Date of birth and role differ.", rec: ["screen"], why: "A strong hit on name, nationality and place looks serious. The date of birth and role on the entry clear it." } },
      text: `A strong sanctions hit shares name, nationality and city. It looks alarming. The entry is for a ship broker born ${fmtD(K.yr(P.dob, -11))}. ${P.first} is a pharmacist born ${fmtD(P.dob)}. It clears on date of birth and role.` },
    d: { occ: "Pharmacist", employer: "Pag-asa Pharmacy (practice)", inc: K.amt(36000, 44000), purpose: "Salary account", funds: "Salary", lt: false, outcome: "verify", req: [["r_id2", "r_psa"]],
      hit: { list: "Sanctions list", strength: "Strong", matched: K.nf.id, dob: "Not listed", nat: P.natName, place: P.city, role: "Not listed", src: "Practice sanctions list, entry 0390", note: "The entry is short. No date of birth or role is listed.", disp: "possible", diff: [] },
      gap: { screen: { t: "The applicant is the listed person. The list entry is thin, so it cannot be cleared from the file.", rec: ["screen", "civil"], why: "Name, nationality and place match and the entry has nothing to separate them. The screening result shows it cannot be cleared." } },
      text: `The list entry has a matching name, nationality and place, but no date of birth or role. Nothing separates the customer from the entry, so it cannot be cleared. Mark it a possible match and ask for more identity detail. Do not clear it and do not call it confirmed.` }
  };
};
STORY.hit[3] = function (K) {
  const P = K.P, age = 2027 - P.dobY;
  return {
    h: { occ: "Accounts clerk", employer: "Mulawin Hardware (practice)", inc: K.amt(24000, 30000), purpose: "Salary account", funds: "Salary", lt: false,
      hit: { list: "PEP list", strength: "Medium", matched: K.nf.full, dob: K.yr(P.dob, 5), nat: P.natName, place: K.city2, role: "Barangay chairperson", src: "Practice PEP list, entry 0702", note: "Listed as a local official.", disp: "false", diff: ["dob", "place", "role"] },
      odd: { screen: { t: "The hit is another person with the same name. Date of birth, place and role differ.", rec: ["screen"], why: "A medium PEP hit on name and nationality needs the other identifiers checked. They all differ." } },
      text: `A PEP hit matches on name and nationality. The entry's date of birth, place and role all differ from ${P.first}, an accounts clerk. It clears on those three identifiers.` },
    d: { occ: "Accounts officer", employer: "Dalumat Freight Services (practice)", inc: K.amt(34000, 42000), purpose: "Salary account", funds: "Salary", lt: false, outcome: "verify", req: [["r_id2", "r_psa"]],
      hit: { list: "Adverse media", strength: "Medium", matched: K.nf.full, dob: "Not given (article says about " + age + ")", nat: P.natName, place: P.city, role: "Accounts officer at a freight firm", src: "Marikit Courier (invented outlet), 2024", note: "Article says an accounts officer at a freight firm was charged with fraud.", disp: "possible", diff: [] },
      gap: { screen: { t: "The applicant is the accounts officer named in the article.", rec: ["screen"], why: "Place and role match and the article gives only an approximate age. The screening result shows it cannot be cleared." } },
      text: `An article about an accounts officer at a freight firm shares the customer's name, city and role. Its only age detail is "about ${age}". That is not enough to clear it, and not enough to confirm it. Record a possible match and ask for more identity detail.` }
  };
};
