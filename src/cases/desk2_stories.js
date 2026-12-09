/* ===== desk2_stories.js: Desk 2 story wording and structure. STORY2.<shape>[v](K) returns {h, d}: the honest and the risky version of one story.
   Fields: nodes (who holds what, for the true picture), ctrl, bod (what the declaration says, default: the true owners), nom, agr, noHold, officers,
   outcome (clear, cond, verify, edd, decline), req, fac, hit, gap and odd rows (t = the true picture, rec = records that show it, why), text. All invented. ===== */
const STORY2 = { simple: [], layered: [], control: [], nominee: [] };
const N5 = () => [["p1", 18], ["p2", 18], ["p3", 18], ["p4", 18], ["p5", 28]];
const LAY_A = { co: [["p1", 60], ["h1", 40]], h1: [["p2", 60], ["p3", 40]] };
const LAY_B = { co: [["p1", 50], ["h1", 50]], h1: [["p2", 50], ["p3", 50]] };
const LAY_C = { co: [["p1", 50], ["h1", 50]], h1: [["h2", 60], ["p2", 40]], h2: [["p3", 80], ["p4", 20]] };

STORY2.simple[0] = K => ({
  h: { nodes: { co: [["p1", 100]] }, fac: { c_own: ["L"] }, text: `${K.n(1)} owns all the shares. The shareholder list, the declaration and the officer list agree. Nothing needs resolving.` },
  d: { nodes: { co: [["p1", 60], ["p2", 40]] }, bod: [["p1", 100]], outcome: "verify", req: [["r_bod"]], fac: { c_own: ["L", "M"] },
    gap: { bo: { t: `${K.n(2)} holds 40 percent and is a beneficial owner. The declaration names only ${K.n(1)}.`, rec: ["gis"], why: "The shareholder list shows a second holder at 40 percent. The declaration leaves that person out." } },
    text: `The shareholder list shows two holders, ${K.n(1)} at 60 percent and ${K.n(2)} at 40 percent. The declaration names only ${K.n(1)}. A person at 40 percent must be declared.` }
});
STORY2.simple[1] = K => ({
  h: { nodes: { co: [["p1", 70], ["p2", 30]] }, art: false, outcome: "cond", req: [["r_art"]], fac: { c_own: ["L"] },
    text: `${K.n(1)} holds 70 percent and ${K.n(2)} holds 30 percent. Both are declared and verified. Only the articles of incorporation are still to come, so the file can be approved with that one condition.` },
  d: { nodes: { co: [["p1", 100]] }, outcome: "edd", fac: { c_own: ["L"], c_pep: ["H"] },
    hit: { on: "p1", list: "PEP list", strength: "Strong", disp: "true", role: "Provincial board member", src: "Practice PEP list, entry 412", note: "Strong name match." },
    gap: { screen: { t: `${K.n(1)} is a politically exposed person. The list entry matches on date of birth, nationality and place.`, rec: ["screen"], why: "A true PEP match on the sole owner changes the due diligence level. It is only seen if the owner is screened and the identifiers are compared." } },
    text: `The sole owner, ${K.n(1)}, is a true match to a PEP list entry. The ownership is simple and tidy. The PEP link means enhanced due diligence with senior approval.` }
});
STORY2.simple[2] = K => ({
  h: { nodes: { co: [["p1", 100]] }, cnameFmt: true, fac: { c_own: ["L"] },
    odd: { cname: { t: "Same company. \"Corp.\" on the form and \"Corporation\" on the certificate are one word written two ways.", rec: ["reg"], why: "An abbreviation is a format difference. The registration number is the same on every paper." } },
    text: `One owner. The form writes "Corp." where the certificate writes "Corporation". That is a format difference. Registration number, address and owner all agree.` },
  d: { nodes: { co: [["p1", 100]] }, poaOther: true, outcome: "verify", req: [["r_poa"]], fac: { c_own: ["L"] },
    gap: { addr: { t: "The bill is for a different company that shares the building. This company's own presence at the address is not shown.", rec: ["poa"], why: "A bill in another company's name proves nothing about this company's address. Proof of address must be in the company's own name." } },
    text: `The ownership is simple and every paper agrees, but the proof of business address is in the name of another company. Proof of address must be in the company's own name.` }
});
STORY2.simple[3] = K => ({
  h: { nodes: { co: [["p1", 60], ["p2", 40]] }, gisAge: 330, officers: [["President", "p1"], ["Treasurer", "p2"]], fac: { c_own: ["L"] },
    odd: { own: { t: "The shareholder list is almost a year old, which looks stale, but it is inside the 12 month rule and nothing in the file contradicts it.", rec: ["gis"], why: "The desk rule is a list dated within 12 months. It is, so it stands." } },
    text: `Two owners, 60 and 40 percent. The shareholder list is 11 months old, inside the 12 month rule. ${K.n(2)} is the Treasurer, so the 40 percent holder has a role in the firm.` },
  d: { nodes: { co: [["p1", 60], ["p2", 40]] }, officers: [["President", "p1"]], flag: true, outcome: "verify", req: [["r_share"]], fac: { c_own: ["M"] },
    gap: { own: { t: `${K.n(2)} is the president's relative and has no role in the firm. ${K.n(1)} runs the company and paid for the 40 percent.`, rec: ["gis", "bod"], why: "A family member listed as owner with no role is a tell, not proof. Ask for proof of how and when the shares were paid for." } },
    text: `Two owners are listed and declared. ${K.n(2)}, at 40 percent, holds no office and the declaration calls ${K.n(2)} a relative of the president. A family member listed as owner with no role is a tell. Ask for proof of how the shares were paid for.` }
});

STORY2.layered[0] = K => ({
  h: { nodes: LAY_A, fac: { c_own: ["M"] }, text: `${K.n(1)} holds 60 percent directly. ${K.h(1)} holds 40 percent, and ${K.n(2)} owns 60 percent of it, so ${K.n(2)} holds 24 percent of the company. ${K.n(3)} holds 16 percent and is below 20. The declaration names ${K.n(1)} and ${K.n(2)}.` },
  d: { nodes: LAY_A, bod: [["p1", 60]], outcome: "verify", req: [["r_bod"]], fac: { c_own: ["M"] },
    gap: { bo: { t: `${K.n(2)} owns 60 percent of ${K.h(1)}, which holds 40 percent of the company: 24 percent. ${K.n(2)} is a beneficial owner and is not declared.`, rec: ["hold1"], why: "Multiply down the chain: 40 percent x 60 percent is 24 percent. A person at 24 percent through a holding company is a beneficial owner." } },
    text: `${K.n(2)} owns 24 percent through ${K.h(1)} and is missing from the declaration. Stopping at the first company layer hides a beneficial owner.` }
});
STORY2.layered[1] = K => ({
  h: { nodes: LAY_B, fac: { c_own: ["M"] }, text: `${K.n(1)} holds 50 percent. ${K.h(1)} holds 50 percent and is owned half by ${K.n(2)} and half by ${K.n(3)}, so each holds 25 percent. All three are declared.` },
  d: { nodes: LAY_B, bod: [["p1", 50], ["p2", 25]], outcome: "verify", req: [["r_bod"]], fac: { c_own: ["M"] },
    gap: { bo: { t: `${K.n(3)} owns half of ${K.h(1)}, which holds 50 percent: 25 percent. ${K.n(3)} is a beneficial owner and is not declared.`, rec: ["hold1"], why: "50 percent x 50 percent is 25 percent. Each owner of the holding company needs the same sum." } },
    text: `Two of the three people at 20 percent or more are declared. ${K.n(3)}, at 25 percent through ${K.h(1)}, is left out.` }
});
STORY2.layered[2] = K => ({
  h: { nodes: LAY_C, fac: { c_own: ["M"] },
    odd: { bo: { t: `${K.n(2)} holds exactly 20 percent (40 percent of 50 percent). The test is 20 percent or more, so ${K.n(2)} is a beneficial owner and the declaration is right to name ${K.n(2)}.`, rec: ["hold1"], why: "20 percent is on the line and the line counts. The declaration is correct." } },
    text: `Three layers. ${K.n(1)} holds 50 percent. ${K.n(3)} holds 24 percent (50 x 60 x 80). ${K.n(2)} holds exactly 20 percent (50 x 40). ${K.n(4)} holds 6 percent. The declaration names the first three. That is correct, because 20 counts.` },
  d: { nodes: LAY_C, bod: [["p1", 50], ["p3", 24]], outcome: "verify", req: [["r_bod"]], fac: { c_own: ["M"] },
    gap: { bo: { t: `${K.n(2)} holds exactly 20 percent (40 percent of ${K.h(1)}'s 50 percent). ${K.n(2)} is a beneficial owner and is not declared.`, rec: ["hold1"], why: "The test is 20 percent or more. A person at exactly 20 is a beneficial owner." } },
    text: `Three layers. The declaration names ${K.n(1)} and ${K.n(3)} but not ${K.n(2)}, who holds exactly 20 percent. The test is 20 or more.` }
});
STORY2.layered[3] = K => ({
  h: { nodes: LAY_A, foreign: "h1", fac: { c_own: ["M"] },
    odd: { own: { t: "A holding company registered abroad is not unusual. Its shareholder list is certified by its own registry, so the people behind it are shown.", rec: ["hold1"], why: "A foreign holding company is a reason to ask, and here the certified list answers it." } },
    text: `The 40 percent holder is registered abroad, which looks odd. Its shareholder list, certified by its own registry, shows ${K.n(2)} at 60 percent and ${K.n(3)} at 40 percent. That makes ${K.n(2)} a 24 percent owner, and the declaration names ${K.n(2)}.` },
  d: { nodes: LAY_A, foreign: "h1", noHold: ["h1"], bod: [["p1", 60], ["h1", 40]], outcome: "verify", req: [["r_hold"]], fac: { c_own: ["M", "H"] },
    gap: { bo: { t: `${K.n(2)} owns 60 percent of ${K.h(1)}, which holds 40 percent of the company: 24 percent. The declaration names the company, not the person, and no list shows who is behind it.`, rec: ["gis", "bod"], why: "A company is never the beneficial owner. Find the person behind it. Here the file has no list of the holding company's owners, so ask for one." } },
    text: `A foreign holding company holds 40 percent and the declaration names the company itself as the owner. The file has no list of who owns the holding company. A company is not a beneficial owner, so ask for its certified shareholder list.` }
});

STORY2.control[0] = K => ({
  h: { nodes: { co: N5() }, agr: { kind: "prefs" }, officers: [["President", "p5"], ["Treasurer", "p1"]], fac: { c_own: ["M"] },
    text: `${K.n(5)} holds 28 percent. Four others hold 18 percent each. A shareholders' agreement gives pre-emption rights only, so no one has control by other means. Only ${K.n(5)} is a beneficial owner.` },
  d: { nodes: { co: N5() }, agr: { kind: "appoint" }, ctrl: ["p1"], bod: [["p5", 28]], officers: [["President", "p5"], ["Treasurer", "p1"]], outcome: "verify", req: [["r_bod"]], fac: { c_own: ["M", "H"] },
    gap: { ctrl: { t: `${K.n(1)} holds 18 percent but has the right to appoint three of the five directors. That is control by other means, so ${K.n(1)} is a beneficial owner.`, rec: ["agr"], why: "Control by other means can make a person a beneficial owner even when the multiplied share is below 20 percent." } },
    text: `Five holders, none of the four at 18 percent reaches 20. The shareholders' agreement lets ${K.n(1)} appoint three of five directors. That control makes ${K.n(1)} a beneficial owner. The declaration names only ${K.n(5)}.` }
});
STORY2.control[1] = K => ({
  h: { nodes: { co: N5() }, officers: [["President", "p5"], ["Treasurer", "p1"]], hit: { on: "p5", list: "PEP list", strength: "Medium", disp: "false", diff: ["dob", "place", "role"], role: "Municipal councillor", src: "Practice PEP list, entry 233", note: "Name match, same nationality." }, fac: { c_own: ["M"] },
    text: `${K.n(5)} holds 28 percent and the other four hold 18 each. There is no control document in the file. A PEP list hit on ${K.n(5)} differs on date of birth, place and role, so it is a false match.` },
  d: { nodes: { co: N5() }, agr: { kind: "casting" }, ctrl: ["p1"], bod: [["p5", 28]], officers: [["President", "p5"], ["Treasurer", "p1"]], outcome: "verify", req: [["r_bod"]], fac: { c_own: ["M", "H"] },
    gap: { ctrl: { t: `${K.n(1)} holds 18 percent but has the casting vote on the board and a veto over the budget. That is control by other means.`, rec: ["agr"], why: "A casting vote and a budget veto decide what the company does. Control by other means can make a person a beneficial owner below 20 percent." } },
    text: `${K.n(1)}, at 18 percent, holds the casting vote and a budget veto under a side agreement. That is control. The declaration names only ${K.n(5)}.` }
});
STORY2.control[2] = K => ({
  h: { nodes: { co: N5() }, agr: { kind: "proxy_expired" }, officers: [["President", "p5"], ["Treasurer", "p1"]], fac: { c_own: ["M"] },
    odd: { ctrl: { t: `A voting proxy to ${K.n(1)} is in the file, but it covered one meeting over a year ago and has expired. It gives ${K.n(1)} no control now.`, rec: ["agr"], why: "Read the dates. An expired proxy is history, not control." } },
    text: `A voting proxy in favour of ${K.n(1)} is in the file. It covered a single meeting 14 months ago and has expired. No one has control by other means. Only ${K.n(5)} is a beneficial owner.` },
  d: { nodes: { co: N5() }, agr: { kind: "proxy" }, ctrl: ["p1"], bod: [["p5", 28]], officers: [["President", "p5"], ["Treasurer", "p1"]], outcome: "verify", req: [["r_bod"]], fac: { c_own: ["M", "H"] },
    gap: { ctrl: { t: `${K.n(2)}, ${K.n(3)} and ${K.n(4)} gave ${K.n(1)} a proxy to vote their shares on all matters until revoked. ${K.n(1)} controls 72 percent of the votes.`, rec: ["agr"], why: "A standing proxy puts the votes in one person's hands. That is control by other means." } },
    text: `Three holders signed a standing proxy for ${K.n(1)}. ${K.n(1)} votes 72 percent of the shares. The declaration names only ${K.n(5)}.` }
});
STORY2.control[3] = K => ({
  h: { nodes: { co: N5() }, agr: { kind: "veto_limited" }, officers: [["President", "p5"], ["Treasurer", "p1"]], fac: { c_own: ["M"] },
    odd: { ctrl: { t: `${K.n(1)} has a veto, but only over a sale of the whole company. That is an ordinary protection for a minority holder and gives no control over running the company.`, rec: ["agr"], why: "Read what the clause covers. A narrow veto is not control." } },
    text: `${K.n(1)} has a veto only over a sale of the whole company, a common protection for a minority holder. It does not give control. Only ${K.n(5)} is a beneficial owner.` },
  d: { nodes: { co: N5() }, agr: { kind: "sideletter" }, ctrl: ["p1"], bod: [["p5", 28]], officers: [["President", "p5"], ["Treasurer", "p1"]], outcome: "verify", req: [["r_bod"]], fac: { c_own: ["M", "H"] },
    gap: { ctrl: { t: `A side letter lets ${K.n(1)} remove any director and name the replacement. That is control by other means.`, rec: ["agr"], why: "The power to remove and replace directors is control. It makes ${K.n(1)} a beneficial owner at 18 percent." } },
    text: `A side letter lets ${K.n(1)} remove any director and appoint the replacement. ${K.n(1)} controls the board at 18 percent. The declaration names only ${K.n(5)}.` }
});

STORY2.nominee[0] = K => ({
  h: { nodes: { co: [["p1", 60], ["p2", 40]] }, nom: { holder: "p1", principal: "p3", mode: "full" }, fac: { c_own: ["M"] },
    text: `${K.n(1)} holds 60 percent as a nominee. A nominee letter signed by ${K.n(1)} and ${K.n(3)} names ${K.n(3)} as the person the shares are held for, with an ID. ${K.n(3)} and ${K.n(2)} are the beneficial owners and both are declared.` },
  d: { nodes: { co: [["p1", 60], ["p2", 40]] }, nom: { holder: "p1", mode: "none" }, bod: [["p1", 60], ["p2", 40]], outcome: "verify", req: [["r_nom"]], fac: { c_own: ["H"] },
    gap: { bo: { t: `${K.n(1)} holds the 60 percent for someone else. The declaration names ${K.n(1)} as the owner and says the shares are held for a relative. Nobody is named and there is no nominee letter.`, rec: ["bod"], why: "A nominee hides the real owner. The declaration's own line says the shares are held for someone, but not whom. The customer's word is not independent." } },
    text: `The declaration names ${K.n(1)} as owner of 60 percent, then says the shares are held on behalf of a relative. No one is named and there is no nominee letter. Ask for a nominee letter that names the person, with an ID.` }
});
STORY2.nominee[1] = K => ({
  h: { nodes: { co: [["p1", 60], ["n1", 40]], n1: [["p3", 100]] }, nom: { holder: "n1", principal: "p3", mode: "full", corp: true }, fac: { c_own: ["M"] },
    text: `${K.nominee} holds 40 percent as a corporate nominee. Its letter names ${K.n(3)} as the person the shares are held for. ${K.n(1)} and ${K.n(3)} are the beneficial owners and are declared.` },
  d: { nodes: { co: [["p1", 60], ["n1", 40]] }, nom: { holder: "n1", mode: "none", corp: true }, bod: [["p1", 60], ["n1", 40]], outcome: "verify", req: [["r_nom"]], fac: { c_own: ["H"] },
    gap: { bo: { t: `${K.nominee} holds the 40 percent for "a client". The declaration names the nominee company as the owner. No person is named.`, rec: ["nom", "bod"], why: "A company is never the beneficial owner, and a letter that says \"a client\" names no one. Ask for the person." } },
    text: `${K.nominee} holds 40 percent and the declaration names that company as owner. Its letter refers to "a client" and names no one. Ask for a letter that names the person.` }
});
STORY2.nominee[2] = K => ({
  h: { nodes: { co: [["p1", 100]] }, nom: { holder: "p1", principal: "p2", mode: "full" }, officers: [["President", "p2"], ["Corporate Secretary", "p1"]], fac: { c_own: ["M"] },
    odd: { own: { t: `The only shareholder is ${K.n(1)}, the corporate secretary and a lawyer. A signed nominee letter names ${K.n(2)} as the real owner, and the declaration names ${K.n(2)}.`, rec: ["nom"], why: "A nominee is a reason to ask who is behind. Here the letter answers it and the declaration agrees." } },
    text: `The sole shareholder is the corporate secretary. A signed nominee letter names ${K.n(2)} as the real owner, and the declaration names ${K.n(2)}. A nominee arrangement is explained by a document, so it is not a gap.` },
  d: { nodes: { co: [["p1", 100]] }, nom: { holder: "p1", mode: "trust" }, bod: [["t1", 100]], officers: [["President", "p1"]], outcome: "verify", req: [["r_nom"]], fac: { c_own: ["H"] }, extraCorps: [{ id: "t1", state: "missing" }],
    gap: { bo: { t: `The declared owner is ${K.trust}. A trust is not a beneficial owner. The letter names the trust and no trustee, settlor or beneficiary.`, rec: ["nom", "bod"], why: "Find the natural persons behind a trust. The letter names none of them." } },
    text: `The sole shareholder holds the shares for ${K.trust}. The declaration names the trust as the owner, and the letter names no person. Ask for the trustee, settlor and beneficiaries.` }
});
STORY2.nominee[3] = K => ({
  h: { nodes: { co: [["p1", 55], ["p2", 45]] }, nom: { holder: "p1", principal: "p3", mode: "full" }, fac: { c_own: ["M"] },
    hit: { on: "p3", list: "PEP list", strength: "Strong", disp: "false", diff: ["dob", "role"], role: "Barangay captain", src: "Practice PEP list, entry 318", note: "Strong name match." },
    odd: { own: { t: `${K.n(1)} is listed as the holder of 55 percent, but holds it as a nominee. A signed letter names ${K.n(3)} as the real owner, and the declaration names ${K.n(3)}.`, rec: ["nom"], why: "A nominee is a reason to ask who is behind. Here the letter answers it." } },
    text: `${K.n(1)} holds 55 percent as a nominee for ${K.n(3)}, named in the letter. Screening ${K.n(3)} gives a strong name match to a PEP entry that differs on date of birth and role. It is a false match.` },
  d: { nodes: { co: [["p1", 55], ["p2", 45]] }, nom: { holder: "p1", principal: "p3", mode: "full" }, outcome: "decline", fac: { c_own: ["M"] },
    hit: { on: "p3", list: "Sanctions list (practice)", strength: "Strong", disp: "true", role: "Port authority officer", src: "Practice sanctions list, entry 77", note: "Strong name match." },
    gap: { screen: { t: `${K.n(3)}, the real owner behind the nominee, is a true match to a sanctions list entry.`, rec: ["screen", "nom"], why: "The real owner is only found by reading the nominee letter. Screening only the nominee would miss the match." } },
    text: `The nominee letter names ${K.n(3)} as the real owner of 55 percent. ${K.n(3)} is a true match to a sanctions list entry. Analysts do not decide on this alone: escalate to compliance and do not tell the customer why.` }
});
