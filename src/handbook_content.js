/* ===== handbook_content.js: chapters as data. Facts come from the owner's brief (sections 6 and 7). Nothing here was checked against primary text by the build. ===== */
const SRC = [
  { id: 1, n: "BSP MORB Part IX, AML/CFT Regulations", url: "https://www.bsp.gov.ph/Regulations/MORB/2023_MORB/2023_MORB_P9/2023_Part%20IX_01_AML%20CFT%20Regulations.pdf", r: "Primary", note: "The site blocks automated fetching. Quote only what you can verify, or paste the text." },
  { id: 2, n: "BSP M-2024-021 (beneficial ownership, thematic review)", url: "https://www.bsp.gov.ph/Regulations/Issuances/2024/M-2024-021.pdf", r: "Primary" },
  { id: 3, n: "BSP M-2023-029 (PEP due diligence), as reported in a news article", url: "https://mb.com.ph/2023/10/12/article-1213", r: "Secondary", note: "News report of the memorandum. Find the memorandum itself." },
  { id: 4, n: "BSP M-2024-026 (National ID acceptance), as reported in a PSA release", url: "https://psa.gov.ph/content/psa-welcomes-bsp-issuance-digital-national-id-acceptance-use-national-id-authentication", r: "Secondary", note: "Government release about a BSP memorandum, not the memorandum. Check the memo." },
  { id: 5, n: "2018 AMLA IRR, table of contents (Rule 18 CDD sections: EDD, reduced due diligence, failure to complete CDD, CDD and tipping off)", url: "https://appointment.sec.gov.ph/wp-content/uploads/2020/02/IRR_AML.pdf", r: "Primary", note: "Read the text." },
  { id: 6, n: "IRR Rule 18 summary and the average due diligence default", url: "https://www.sanctionscanner.com/blog/kyc-requirements-in-philippines-1185", r: "Vendor" },
  { id: 7, n: "BSP circular letter on documenting the risk profile and CDD standard (CL-2023-054)", url: "https://www.scribd.com/document/686349201/BSP-CL-2023-054", r: "Secondary", note: "Secondary copy. Find the BSP original." },
  { id: 8, n: "SEC revised beneficial ownership rules, law firm summary", url: "https://www.quisumbingtorres.com/en/alerts/2026/01/sec-issues-revised-beneficial-ownership-rules", r: "Secondary" },
  { id: 9, n: "EDD for cash withdrawals above PHP 500,000 (news)", url: "https://business.inquirer.net/573154/rules-for-big-cash-withdrawals-tweaked", r: "Secondary" },
  { id: 10, n: "Customer risk rating factors", url: "https://regulaforensics.com/blog/risk-based-approach-in-kyc/", r: "Vendor" },
  { id: 11, n: "Customer risk rating: an override needs a reason", url: "https://www.sardine.ai/learn/customer-risk-rating", r: "Vendor" },
  { id: 12, n: "Periodic review cadence", url: "https://ey.com/en_us/insights/financial-services/kyc-refresh-effective-risk-based-program", r: "Secondary" },
  { id: 13, n: "Source of funds and source of wealth definitions (NZ bank, common practice only)", url: "https://www.anz.co.nz/sourcewealthfunds", r: "Secondary" },
  { id: 14, n: "Adverse media weighing", url: "https://www.lexisnexis.com/blogs/gb/b/compliance-risk-due-diligence/posts/weighing-an-adverse-press-result", r: "Vendor" },
  { id: 15, n: "Screening alert decisions and four-eyes review (design reference, vendor docs)", url: "https://docs.oracle.com/en/industries/financial-services/ofs-analytical-applications/customer-screening/8.1.2.10.0/csoug/alert-decision.html", r: "Vendor" },
  { id: 16, n: "KYC customer dashboard fields (design reference, vendor docs)", url: "https://docs.oracle.com/en/industries/financial-services/ofs-analytical-applications/enterprise-case-management/8.1.2.10.0/ecgug/using-kyc-customer-dashboard-tab.html", r: "Vendor" },
  { id: 17, n: "Task and workflow model (design reference)", url: "https://www.moodys.com/web/en/us/insights/corporations/what-are-the-essentials-of-automating-unified-risk-management.html", r: "Vendor" },
  { id: 18, n: "FATF and Egmont Group, Concealment of Beneficial Ownership (2018)", url: "https://www.fatf-gafi.org/en/publications/methodsandtrends/documents/concealment-beneficial-ownership.html", r: "Primary", note: "Read the report and Annex E, indicators." },
  { id: 19, n: "FATF, Professional Money Laundering (2018)", url: "https://www.fatf-gafi.org/en/publications/methodsandtrends/documents/professional-money-laundering.html", r: "Primary" },
  { id: 20, n: "FATF, Guidance on Beneficial Ownership of Legal Persons (2023)", url: "https://www.fatf-gafi.org/en/publications/Fatfrecommendations/Guidance-Beneficial-Ownership-Legal-Persons.html", r: "Primary" },
  { id: 21, n: "World Bank StAR, Signatures for Sale (2022)", url: "https://star.worldbank.org/sites/default/files/2022-04/StAR-nominees_final.pdf", r: "Primary" },
  { id: 22, n: "Bangladesh Bank heist and RCBC accounts (Rappler, news)", url: "https://www.rappler.com/business/153247-amlc-charges-rcbc-bangladesh-bank/", r: "Secondary" },
  { id: 23, n: "Bangladesh Bank heist background (PCIJ, news)", url: "https://pcij.org/2020/09/21/what-went-before-the-bangladesh-bank-heist/", r: "Secondary" },
  { id: 24, n: "AMLC POGO risk assessment, as reported", url: "https://asgam.com/?p=37842", r: "Secondary" },
  { id: 25, n: "Entry-level job requirements seen in 2026 postings: what a KYC analyst does (job ad)", url: "https://www.accenture.com/ph-en/careers/jobdetails?id=R00305371_en", r: "Vendor" }
];
/* tag helper: ids of sources in SRC, a short note. Every tagged statement carries "Check the primary text": the build never opened a primary text. */
const T = (src, note) => ({ src, note: note || "" });
const P = (x, tag) => ({ t: "p", x, tag });
const UL = (items, tag) => ({ t: "ul", items, tag });
const OL = (items, tag) => ({ t: "ol", items, tag });
const TBL = (head, rows, tag) => ({ t: "tbl", head, rows, tag });
const EX = x => ({ t: "ex", x });
const MIS = items => ({ t: "mis", items });
const TERMS = items => ({ t: "terms", items });
const GLOSS = "Plain-language glosses written for this app. Not verified against a source.";

const HB = [
  { id: "ch0", n: 0, title: "How a KYC desk day works", secs: [
    { id: "ch0-flow", h: "The day in short", b: [P("Work arrives as a queue of cases. You open a case, collect and check facts, screen the names, rate the risk, decide, and write a short reason. Another person may review it (four eyes).")] },
    { id: "ch0-platform", h: "What real platforms do", b: [P("Real KYC platforms break a customer journey into tasks such as identity verification, sanctions screening and document collection, all under rules the institution sets, with case notes and a history trail.", T([15, 16, 17], "platform descriptions"))] },
    { id: "ch0-escalate", h: "Escalating to a senior analyst", b: [P("Many platforms use a two-step model for hard cases. The analyst records a recommendation, for example a true match, and a supervisor approves or rejects it. This app copies that idea. On some files you hand the file to a senior analyst with a typed note, and a scripted senior analyst answers on the result screen.", T([15], "vendor documentation, design reference")), P("Which files go up is an invented desk rule for this practice institution: a confirmed list match, a confirmed PEP link, or a document that looks altered. You recommend. The senior analyst decides. Never tell the customer why.")] },
    { id: "ch0-risk", h: "Risk drives effort", b: [P("Risk drives effort. Low risk gets lighter checks. High risk gets deeper checks and more approvals.")] },
    { id: "ch0-reason", h: "Every decision needs a reason", b: [P("Every decision needs a written reason and evidence in the file. If you cannot show it, an auditor will treat it as not done.")] },
    { id: "ch0-example", h: "Worked example", b: [EX("A practice day. You take a case from the queue. You open the ID, the proof of address and the form, and tick each task only when its work is done. You screen the name, rate each risk factor, then decide and write four short parts: what I checked, what I found, what I decided, why. The audit trail records every step with a time, and the result screen compares it with what you marked Done.")] },
    { id: "ch0-mistakes", h: "Common mistakes", b: [MIS(["Marking a task Done without opening the document it covers.", "Writing \"looks fine\" as the reason.", "Leaving the reason empty because the answer seems obvious."])] },
    { id: "ch0-terms", h: "Terms", b: [TERMS([["KYC", "Know your customer: the checks a firm does to know who a customer is."], ["Four-eyes", "A second person reviews a decision before it is final."], ["Senior analyst", "The more experienced analyst who approves or returns files that the desk rule sends up."], ["QA", "Quality assurance: a check of finished work against the standard."]])] }
  ] },
  { id: "ch1", n: 1, title: "Individual CDD", desks: ["d1"], secs: [
    { id: "ch1-cdd", h: "What CDD is", b: [
      P("CDD means knowing who the customer is, checking it against reliable independent sources, understanding why they want the account, and watching the account afterwards."),
      P("A Philippine compliance source lists six CDD measures from the 2018 IRR Rule 18:", T([6, 5], "compliance source on IRR Rule 18")),
      OL(["Identify the customer.", "Verify the customer.", "Identify and verify agents.", "Verify beneficial ownership.", "Determine the purpose of the relationship.", "Monitor on an ongoing basis."], T([6, 5], "IRR Rule 18"))] },
    { id: "ch1-law", h: "The Philippine rule", b: [P("Philippine rules require a risk-based approach to CDD, and the BSP's AML rules (MORB Part IX) describe ongoing monitoring and periodic screening as part of CDD.", T([1], "BSP MORB Part IX"))] },
    { id: "ch1-ids", h: "Valid IDs", b: [
      P("Institutions publish their own lists of acceptable IDs. The common ones include passport, driver's licence, PRC ID, UMID or SSS ID, GSIS e-card, PhilSys national ID or ePhilID, postal ID, voter's ID and others. Lists differ by institution. Some institutions accept one primary ID or two secondary IDs.", T([], "institution lists; no source link in the list")),
      P("In this app the practice institution is invented and its desk rules are shown on the Profile tab of each case. They are practice rules, not law.")] },
    { id: "ch1-natid", h: "National ID", b: [P("BSP Memorandum M-2024-026 requires supervised institutions to accept all formats of the National ID, including digital, as a valid primary proof of identity, subject to authentication.", T([4], "PSA release on the BSP memo"))] },
    { id: "ch1-check", h: "What to check in a document", b: [UL(["Expiry.", "Name order and spelling.", "Date of birth.", "Photo.", "Signs of alteration.", "Whether it matches the application form and the other documents."]), P("When two documents disagree, ask for a document from an independent source. Do not guess which one is right.")] },
    { id: "ch1-example", h: "Worked example", b: [EX("The ID says \"Dela Cruz, Maria Santos\", the form says \"Maria S. Dela Cruz\", and the proof of address says \"Ma. Santos Dela Cruz\". These are likely format differences. Date of birth and address agree. Accept, note the variants, and move on.")] },
    { id: "ch1-mistakes", h: "Common mistakes", b: [MIS(["Accepting an expired ID.", "Treating a different date of birth as a typo without asking.", "Deciding on nationality or occupation alone.", "Writing \"looks fine\" as the reason."])] },
    { id: "ch1-terms", h: "Terms", b: [TERMS([["CDD", "Customer due diligence: knowing who the customer is, checking it, understanding the purpose of the account, and watching it afterwards."], ["AMLA", "The Anti-Money Laundering Act of the Philippines."], ["AMLC", "The Anti-Money Laundering Council."], ["BSP", "Bangko Sentral ng Pilipinas, the central bank."], ["Covered person", "A firm that must follow the AML rules."]])] }
  ] },
  { id: "ch2", n: 2, title: "Risk rating", desks: ["d1", "d2"], secs: [
    { id: "ch2-rating", h: "What a rating does", b: [P("Customer risk rating turns facts into Low, Medium or High, which then decides the level of due diligence and how often the file is reviewed. Common factor groups are customer, geography, product or service, and delivery channel.", T([10], "vendor guidance")),
      TBL(["Group", "Examples of factors"], [["Customer", "Customer type, occupation, ownership complexity, PEP status"], ["Geography", "Residence, nationality, where the funds come from"], ["Product or service", "What the customer asked for"], ["Delivery channel", "Face to face, assisted digital, fully digital"]])] },
    { id: "ch2-levels", h: "Levels of diligence", b: [P("Philippine rules use three levels of diligence: reduced (low risk), average (medium risk, the default) and enhanced (high risk). The IRR text says its requirements are for average due diligence unless stated otherwise.", T([6, 5], "secondary source quoting the IRR")),
      TBL(["Level", "Risk", "Note"], [["Reduced due diligence", "Low", "Allowed in this app only if every factor is Low and screening is clean"], ["Average due diligence", "Medium", "The default"], ["Enhanced due diligence", "High", "More information, evidence and senior approval"]]),
      P("The institution must document how a customer was risk-profiled and which standard of CDD was applied.", T([7], "BSP circular letter, secondary copy"))] },
    { id: "ch2-override", h: "Overrides", b: [P("A manual override of a system rating must carry a documented, defensible reason. An override with no rationale is a standard audit finding.", T([11], "vendor guidance"))] },
    { id: "ch2-app", h: "How this app suggests a band", b: [P("In this app the highest single factor sets the suggested band. You pick each factor yourself. You may override the band, but you must type a reason that names the fact or record behind it. The country list and the desk rules in the cases are invented.")] },
    { id: "ch2-example", h: "Worked example", b: [EX("A salaried employee with a local ID, face to face, simple product and clean screening is Low. The same person opening through a fully digital channel with no video check may move up a notch on channel risk. The reason is the channel, not the person.")] },
    { id: "ch2-mistakes", h: "Common mistakes", b: [MIS(["Letting the highest score hide a mitigating fact without writing it.", "Lowering a rating to avoid the extra work (the audit trail will show it)."])] },
    { id: "ch2-terms", h: "Terms", b: [TERMS([["Risk rating", "Low, Medium or High, set from the risk factors."], ["Override", "Changing a rating by hand. It needs a typed reason."], ["RDD", "Reduced due diligence, for low risk."], ["ADD", "Average due diligence, the default."], ["EDD", "Enhanced due diligence, for high risk."]])] }
  ] },
  { id: "ch3", n: 3, title: "Business customers and beneficial ownership", desks: ["d2"], secs: [
    { id: "ch3-bo", h: "Who counts as a beneficial owner", b: [P("A beneficial owner is a real person who ultimately owns or controls the customer, or on whose behalf a transaction is made.", T([5], "AMLA IRR definition"))] },
    { id: "ch3-threshold", h: "The ownership test", b: [
      P("For AML covered persons the common threshold is 20 percent of ownership or voting rights. A BSP review found almost all supervised institutions apply 20 percent, and three foreign banks used 10 percent for high-risk customers.", T([2], "BSP thematic review")),
      P("SEC disclosure rules revised in 2025 (SEC MC 15-25) lowered the reporting threshold to 20 percent and say a person with effective control at any level of the chain is a beneficial owner even when multiplying the percentages gives less than 20 percent.", T([8], "law firm summary; check the SEC text")),
      P("Other sources found while building this app give 20 percent in some rules and 25 percent in others, depending on the rule and who is asking. This app uses 20 percent or more. Check the exact threshold in the primary text before relying on it.", T([], "web search during the build, not in the brief"))] },
    { id: "ch3-docs", h: "Sources and documents", b: [
      P("Typical sources are the company's General Information Sheet and a beneficial ownership declaration form.", T([2], "BSP thematic review")),
      P("Typical documents are proof of incorporation or registration, articles, an ownership chart, IDs of the real owners and board authority for the person opening the account.", T([], "regulator guidance; no source link in the list")),
      P("In this app the file holds a certificate of registration, articles, a general information sheet that lists officers and direct owners, a beneficial ownership declaration, and proof of business address. Some files add a holding company shareholder list, a shareholders' agreement or proxy, or a nominee or trust letter. The shareholder list must be dated within 12 months in this practice desk. Proof of address must be in the company's own name.")] },
    { id: "ch3-trace", h: "How to do the sum", b: [
      P("Multiply down the chain. A owns 40 percent of X. X owns 60 percent of the customer. A's indirect share is 24 percent. A person at 24 percent through a chain is a beneficial owner."),
      P("Do the sum for every person, at every layer. The calculator on the Ownership tab only multiplies what you type. It never fills in an answer."),
      EX("Holding company H owns 40 percent of the customer. Ana owns 60 percent of H and Ben owns 40 percent of H. Ana: 40 percent x 60 percent = 24 percent, so Ana is a beneficial owner. Ben: 40 percent x 40 percent = 16 percent, below 20, so Ben is not on ownership alone. H itself is never the beneficial owner. A person at exactly 20 percent counts, because the test is 20 percent or more.")] },
    { id: "ch3-control", h: "Control by other means", b: [
      P("Then ask: who controls it by other means (appoints directors, side agreement, nominee arrangement)? If the declared owner is a nominee, who is behind them?"),
      P("Control can make someone a beneficial owner even when the multiplied percentage is below 20. Examples used in this app: the right to appoint most of the directors, a casting vote with a budget veto, a standing proxy over other holders' shares, the power to remove and replace directors. Read what a clause covers and when it expires. A proxy for one past meeting, or a veto only over a sale of the whole company, does not give control.")] },
    { id: "ch3-nominee", h: "Nominees and family members", b: [
      P("Nominees are used: nominee shareholders and directors, sometimes spouses, children or extended family. Tell: a family member listed as owner with no role in the business.", T([18], "indicator wording came from excerpts; check the full report and Annex E")),
      P("A tell is a reason to ask, not proof. A nominee arrangement that a signed letter explains, naming the real person, is not a gap. A letter that names no one, or names a trust and no person, leaves the real owner unknown.")] },
    { id: "ch3-mistakes", h: "Common mistakes", b: [MIS(["Stopping at the first company layer.", "Treating a company as the beneficial owner.", "Trusting the declaration without a supporting document."])] },
    { id: "ch3-terms", h: "Terms", b: [TERMS([["Beneficial owner", "A real person who ultimately owns or controls the customer, or for whom a transaction is made."], ["UBO", "Ultimate beneficial owner. The same idea as beneficial owner."], ["Holding company", "A company whose main job is to own shares in another company."], ["Nominee", "A person or company that holds shares in its own name for someone else."], ["Control by other means", "Power over the company that does not come from the share percentage, for example a right to appoint directors, a proxy or a side agreement."], ["Layer", "One step in a chain of ownership: a holder, then the company that holder owns shares in."]])] }
  ] },
  { id: "ch4", n: 4, title: "Screening and adverse media at onboarding", desks: ["d1"], secs: [
    { id: "ch4-screening", h: "What screening is", b: [P("Screening compares names against sanctions lists, PEP lists and adverse media. A potential match is not a confirmed match. Potential matches need investigation and a recorded disposition.", T([14, 15], "vendor and practitioner guidance"))] },
    { id: "ch4-compare", h: "How to clear or confirm a hit", b: [P("To clear or confirm a hit, compare more than the name:", T([14, 15], "practitioner guidance")),
      TBL(["Identifier", "Ask"], [["Date of birth", "Does it match the list entry?"], ["Nationality", "Same country?"], ["Place of residence or business", "Same place?"], ["Role", "Same job or public position?"]]),
      P("Record which identifiers you compared. A reason that names none cannot be checked later.")] },
    { id: "ch4-sanctions", h: "Sanctions in the Philippines", b: [P("A confirmed target match must be frozen without delay and reported to AMLC. Analysts do not freeze or report themselves; compliance does.", T([1], "BSP MORB Part IX"))] },
    { id: "ch4-media", h: "Adverse media, in order", b: [OL(["Confirm it is the same person (identity first).", "Judge source credibility: established publications, court records and regulatory notices carry more weight than anonymous posts.", "Separate substantiated allegations from speculation.", "Check recency and relevance to financial crime.", "Record what you searched, including follow-up searches that found nothing."], T([14], "LexisNexis and others"))] },
    { id: "ch4-fatigue", h: "Alert fatigue", b: [P("Alert fatigue is real: analysts expecting false matches can dismiss a true one. Compare identifiers every time.")] },
    { id: "ch4-example", h: "Worked example", b: [EX("A strong PEP hit names \"Rosario Valdez\", born 1958, a provincial board member. The customer is a nurse born 1991. Date of birth and role both differ. Disposition: false match, with the reason \"date of birth differs by 33 years and the entry is a public official, the customer is a nurse\". The hit is cleared on identifiers, never on the name alone and never on nationality alone.")] },
    { id: "ch4-mistakes", h: "Common mistakes", b: [MIS(["Clearing a hit on nationality alone.", "Leaving the reason blank.", "Reading an article about a namesake."])] },
    { id: "ch4-terms", h: "Terms", b: [TERMS([["Sanctions list", "A list of people and groups that firms must not deal with."], ["Adverse media", "News or public records that say something negative about a person."], ["False match", "The hit is a different person."], ["Possible match", "The hit cannot be cleared or confirmed yet. You need more information."], ["True match", "The hit is the same person. Escalate."], ["Disposition", "The recorded outcome for a hit, with the reason."], ["Tipping off", "Telling a customer that suspicion or a report is the reason for an action. Never do it."]])] }
  ] },
  { id: "ch5", n: 5, title: "EDD", desks: ["d3"], stub: "Planned for milestone 3 (with Desk 3)." },
  { id: "ch6", n: 6, title: "Periodic and trigger review", desks: ["d4"], stub: "Planned for milestone 3 (with Desk 4)." },
  { id: "ch7", n: 7, title: "How concealment shows up in a file (typologies)", desks: [], stub: "Planned for milestone 3. The Concealer's view already works on Desk 1; its result screen names the records that expose each gap." },
  { id: "ch8", n: 8, title: "Glossary and sources", desks: [], stub: "The full glossary arrives in milestone 4. The source list is already at the bottom of every screen, and the index of terms below lists the terms of the finished chapters." }
];
