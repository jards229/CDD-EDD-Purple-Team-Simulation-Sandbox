/* ===== names.js: per-market name pools and invented places. Everything here is invented practice material. ===== */
const PEOPLE = {
  PH: {
    first: ["Maria", "Jose", "Ana", "Juan", "Carmela", "Ramon", "Liza", "Paolo", "Rosario", "Eduardo", "Grace", "Miguel", "Teresita", "Antonio", "Joy", "Rafael", "Corazon", "Bernardo", "Lourdes", "Nestor", "Imelda", "Dennis", "Cristina", "Arturo", "Jocelyn", "Felix"],
    mid: ["Santos", "Reyes", "Garcia", "Bautista", "Mendoza", "Aquino", "Villanueva", "Castillo", "Navarro", "Pascual", "Soriano", "Dizon", "Lacson", "Ramos", "Tolentino", "Salazar", "Macaraeg", "Cabrera"],
    last: ["Dela Cruz", "Manalo", "Dimaculangan", "Ocampo", "Valdez", "Lim", "Tan", "Evangelista", "Magsaysay", "Hernandez", "Domingo", "Alcantara", "Panganiban", "Arellano", "Sison", "Yap", "Bonifacio", "Cunanan", "Zamora", "Esguerra"]
  },
  FOREIGN: {
    first: ["Elias", "Marta", "Ivo", "Selene", "Tomas", "Linnea", "Darius", "Petra"],
    mid: ["Anders", "Mira", "Joren", "Alva"],
    last: ["Brandvik", "Corvell", "Dunmere", "Ostrel", "Varnholt", "Quillen"]
  }
};
const STREETS = ["Sampaguita Street", "Narra Avenue", "Kamagong Lane", "Ilang-Ilang Road", "Acacia Street", "Molave Drive", "Yakal Street", "Banaba Road", "Dapdap Lane", "Tindalo Street"];
const BARANGAYS = ["Tanglaw", "Hinahon", "Sinag", "Pag-asa Heights", "Dalumat", "Mulawin", "Lunsod Bago", "Hilom"];
const CITIES = ["Marikit City", "Dalisay City", "Santa Rosalia", "San Teodoro Bay", "Bagong Liwayway"];
const FSTREETS = ["Harbour Row", "Linden Walk", "Old Mill Road", "Quay Street"];
const FCITIES = ["Port Vell", "Ostrel Bay", "Kestrow"];
const COUNTRY_RISK = { Philippines: "L", Valdera: "L", Karnesia: "M", Orsolia: "H" };
const COUNTRY_RULE = "Country risk list for this practice desk: Philippines Low, Valdera Low, Karnesia Medium, Orsolia High.";
function makePerson(r, market, forceForeign) {
  const foreign = forceForeign || (market === "PHX" && r() < 0.25);
  const pool = foreign ? PEOPLE.FOREIGN : PEOPLE.PH;
  const P = { first: pick(r, pool.first), mid: pick(r, pool.mid), last: pick(r, pool.last), foreign };
  P.dobY = ri(r, 1962, 2002); P.dobM = ri(r, 1, 12); P.dobD = ri(r, 1, 28);
  P.dob = P.dobY + "-" + String(P.dobM).padStart(2, "0") + "-" + String(P.dobD).padStart(2, "0");
  P.nat = foreign ? pick(r, [["Valderan", "Valdera"], ["Karnesian", "Karnesia"]]) : ["Filipino", "Philippines"];
  P.natCountry = P.nat[1]; P.natName = P.nat[0];
  P.resCountry = foreign ? "Valdera" : "Philippines";
  P.city = pick(r, CITIES); P.brgy = pick(r, BARANGAYS);
  P.addr = ri(r, 3, 88) + " " + pick(r, STREETS) + ", Brgy. " + P.brgy + ", " + P.city;
  P.oldAddr = ri(r, 3, 88) + " " + pick(r, STREETS) + ", Brgy. " + pick(r, BARANGAYS) + ", " + pick(r, CITIES);
  if (foreign) { P.city = pick(r, FCITIES); P.addr = ri(r, 3, 88) + " " + pick(r, FSTREETS) + ", " + P.city + ", Valdera"; P.oldAddr = ri(r, 3, 88) + " " + pick(r, FSTREETS) + ", " + pick(r, FCITIES) + ", Valdera"; }
  return P;
}
function nameForms(P) {
  const ma = P.first === "Maria" ? "Ma." : P.first;
  return { id: (P.last + ", " + P.first + " " + P.mid).toUpperCase(), form: P.first + " " + P.mid[0] + ". " + P.last, poa: ma + " " + P.mid + " " + P.last, full: P.first + " " + P.mid + " " + P.last };
}
