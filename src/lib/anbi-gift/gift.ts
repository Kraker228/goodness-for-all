import {
  MAX_CUSTOM_AMOUNT,
  MIN_CUSTOM_AMOUNT,
  PACKAGES,
  PRICE_PER_TWO_MEALS,
  TAX_RATE,
  YEARS,
  type GiftPackage,
} from "./config";

export type GiftChoice = GiftPackage["id"] | "eigen";

export type GiftAmounts = {
  perYear: number;
  total: number;
  netPerYear: number;
  mealsPerYear: number;
  mealsTotal: number;
};

/** Hele maaltijden voor een bedrag, naar beneden afgerond (€9 = twee maaltijden). */
export function mealsFor(amount: number): number {
  return Math.floor((amount * 2) / PRICE_PER_TWO_MEALS);
}

/** Jaarbedrag in hele euro's voor een aantal maaltijden, naar boven afgerond. */
export function amountForMeals(meals: number): number {
  return Math.ceil((meals * PRICE_PER_TWO_MEALS) / 2);
}

/** Bedragen voor een jaarbedrag in hele euro's. */
export function amountsFor(perYear: number): GiftAmounts {
  const mealsPerYear = mealsFor(perYear);
  return {
    perYear,
    total: perYear * YEARS,
    netPerYear: Math.round(perYear * (1 - TAX_RATE)),
    mealsPerYear,
    mealsTotal: mealsPerYear * YEARS,
  };
}

export function packageAmount(pkg: GiftPackage): number {
  return amountForMeals(pkg.meals);
}

/** Jaarbedrag bij een keuze; null als een eigen bedrag ontbreekt of ongeldig is. */
export function yearAmount(choice: GiftChoice, customAmount: string | number): number | null {
  if (choice !== "eigen") {
    const pkg = PACKAGES.find((p) => p.id === choice);
    return pkg ? packageAmount(pkg) : null;
  }
  const value = typeof customAmount === "number" ? customAmount : parseEuroInput(customAmount);
  if (value === null) return null;
  if (!Number.isInteger(value) || value < MIN_CUSTOM_AMOUNT || value > MAX_CUSTOM_AMOUNT)
    return null;
  return value;
}

/** Leest "120", "€ 120", "1.200" of "120,00" als heel getal; anders null. */
export function parseEuroInput(input: string): number | null {
  const cleaned = input.replace(/[€\s]/g, "").replace(/,00$/, "").replace(/\./g, "");
  if (!/^\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function formatEuro(amount: number): string {
  return new Intl.NumberFormat("nl-NL", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/€\s*/, "€")
    .replace(/\u00a0/g, " ");
}

/** Bedrag met centen, bv. "€43,33". */
export function formatEuroCents(amount: number): string {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" })
    .format(amount)
    .replace(/€\s*/, "€")
    .replace(/\u00a0/g, " ");
}

/** Maandtermijn bij een jaarbedrag, naar beneden afgerond op centen. */
export function monthlyAmount(perYear: number): number {
  return Math.floor((perYear / 12) * 100) / 100;
}

const UNITS = [
  "nul",
  "een",
  "twee",
  "drie",
  "vier",
  "vijf",
  "zes",
  "zeven",
  "acht",
  "negen",
  "tien",
  "elf",
  "twaalf",
  "dertien",
  "veertien",
  "vijftien",
  "zestien",
  "zeventien",
  "achttien",
  "negentien",
];
const TENS = [
  "",
  "",
  "twintig",
  "dertig",
  "veertig",
  "vijftig",
  "zestig",
  "zeventig",
  "tachtig",
  "negentig",
];

function below100(n: number): string {
  if (n < 20) return UNITS[n];
  const unit = n % 10;
  const ten = TENS[Math.floor(n / 10)];
  if (unit === 0) return ten;
  const joiner = unit === 2 || unit === 3 ? "ën" : "en";
  return `${UNITS[unit]}${joiner}${ten}`;
}

function below1000(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const head = hundreds === 0 ? "" : hundreds === 1 ? "honderd" : `${UNITS[hundreds]}honderd`;
  if (rest === 0) return head;
  return head + below100(rest);
}

/** Bedrag in letters, zoals op het model van de Belastingdienst ("honderdtwintig"). */
export function euroInWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n >= 1_000_000_000) return String(n);
  if (n === 0) return "nul";
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (millions) parts.push(`${millions === 1 ? "een" : below1000(millions)} miljoen`);
  if (thousands) parts.push(thousands === 1 ? "duizend" : `${below1000(thousands)}duizend`);
  if (rest) parts.push(below1000(rest));
  return parts.join(" ");
}

export type GiftFormData = {
  keuze: GiftChoice;
  eigenBedrag: string;
  startjaar: number;
  termijn: "jaar" | "maand";
  voornamen: string;
  achternaam: string;
  geboortedatum: string;
  geboorteplaats: string;
  straat: string;
  postcode: string;
  woonplaats: string;
  email: string;
  telefoon: string;
  partnerNaam: string;
  stoptBijWerkloosheid: boolean;
  akkoord: boolean;
};

export type GiftErrors = Partial<Record<keyof GiftFormData, string>>;

const CHOICES: GiftChoice[] = ["gezin", "jaar", "avond", "eigen"];

export function validateGift(data: GiftFormData, allowedYears: number[]): GiftErrors {
  const errors: GiftErrors = {};
  const need = (key: keyof GiftFormData, label: string) => {
    const value = data[key];
    if (typeof value !== "string" || value.trim().length === 0) errors[key] = `Vul je ${label} in.`;
  };

  if (!CHOICES.includes(data.keuze)) errors.keuze = "Kies een bijdrage.";
  if (data.keuze === "eigen" && yearAmount("eigen", data.eigenBedrag) === null) {
    errors.eigenBedrag = `Vul een heel bedrag in van minimaal ${formatEuro(MIN_CUSTOM_AMOUNT)} per jaar.`;
  }
  if (!allowedYears.includes(data.startjaar))
    errors.startjaar = "Kies het jaar van je eerste gift.";
  if (data.termijn !== "jaar" && data.termijn !== "maand") errors.termijn = "Kies hoe je betaalt.";

  need("voornamen", "voornamen");
  need("achternaam", "achternaam");
  need("geboorteplaats", "geboorteplaats");
  need("straat", "straat en huisnummer");
  need("woonplaats", "woonplaats");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.geboortedatum)) {
    errors.geboortedatum = "Vul je geboortedatum in.";
  } else {
    const born = new Date(`${data.geboortedatum}T12:00:00Z`);
    const age = (Date.now() - born.getTime()) / (365.25 * 24 * 3600 * 1000);
    if (Number.isNaN(age) || age < 18 || age > 120) {
      errors.geboortedatum = "Je moet 18 jaar of ouder zijn om een periodieke gift aan te gaan.";
    }
  }
  if (data.postcode.trim().length < 4) errors.postcode = "Vul je postcode in.";
  if (data.startjaar === allowedYears[0] && data.termijn === "maand") {
    errors.termijn = "Start je dit jaar, dan maak je het jaarbedrag in één keer over.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = "Vul een geldig e-mailadres in.";
  }
  if (!data.akkoord) errors.akkoord = "Bevestig dat je je voor 5 jaar verbindt.";

  return errors;
}

/** Zet onbekende invoer veilig om naar formulierdata (server). */
export function parseGift(payload: unknown): GiftFormData {
  const r = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const text = (key: string, max = 200) =>
    typeof r[key] === "string" ? (r[key] as string).trim().slice(0, max) : "";
  return {
    keuze: text("keuze") as GiftChoice,
    eigenBedrag: text("eigenBedrag", 20),
    startjaar: Number(r.startjaar),
    termijn: text("termijn") === "maand" ? "maand" : "jaar",
    voornamen: text("voornamen"),
    achternaam: text("achternaam"),
    geboortedatum: text("geboortedatum", 10),
    geboorteplaats: text("geboorteplaats"),
    straat: text("straat"),
    postcode: text("postcode", 12).toUpperCase(),
    woonplaats: text("woonplaats"),
    email: text("email"),
    telefoon: text("telefoon", 30),
    partnerNaam: text("partnerNaam"),
    stoptBijWerkloosheid: r.stoptBijWerkloosheid === true,
    akkoord: r.akkoord === true,
  };
}

/** Uniek nummer waaronder de overeenkomst in de administratie staat, bv. GFA-2026-7K3QD. */
export function makeTransactionNumber(year: number, random: () => number = Math.random): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < 5; i++) code += alphabet[Math.floor(random() * alphabet.length)];
  return `GFA-${year}-${code}`;
}
