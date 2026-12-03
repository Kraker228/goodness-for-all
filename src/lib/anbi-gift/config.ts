/**
 * Instellingen voor de pagina /ANBI-gift (periodieke schenking aan de
 * stichting). Alle bedragen in hele euro's.
 */

/** Wat een gever betaalt per maaltijd die hij mogelijk maakt (gelijk aan de bijdrage van bedrijven). */
export const PRICE_PER_MEAL = 5;

/** Wettelijke minimale looptijd van een periodieke gift. */
export const YEARS = 5;

/**
 * Teruggave via de inkomstenbelasting waarmee we de netto kosten tonen.
 * 37,56% is het maximale tarief voor aftrekposten in 2026. Valt iemands
 * inkomen in de eerste schijf, dan is het 35,7%.
 */
export const TAX_RATE = 0.3756;
export const TAX_RATE_LABEL = "37,56%";
export const TAX_RATE_LOW_LABEL = "35,7%";

/** Ondergrens voor een zelf gekozen bedrag, per jaar. */
export const MIN_CUSTOM_AMOUNT = 50;
/** Bovengrens per jaar voor het formulier; hogere bedragen gaan via een gesprek. */
export const MAX_CUSTOM_AMOUNT = 100000;

export const FOUNDATION = {
  name: "Stichting Goodness for All",
  rsin: "868079194",
  rsinDisplay: "8680.79.194",
  kvk: "73004521",
  street: "Van der Duyn van Maasdamweg 480",
  city: "Rotterdam",
  email: "info@goodnessforall.nl",
  /** Rekeningnummer van de stichting. Leeg: dan staat het in de mail met de getekende overeenkomst. */
  iban: "NL90 RABO 0152 4262 72",
};

/** Wie namens de stichting tekent. */
export const SIGNATORY = {
  name: "Martijn Bekking",
  role: "Penningmeester",
};

export type GiftPackage = {
  id: "gezin" | "jaar" | "avond";
  meals: number;
  title: string;
  story: string;
  detail: string;
};

export const PACKAGES: GiftPackage[] = [
  {
    id: "gezin",
    meals: 24,
    title: "Een gezin, acht weken lang",
    story: "Een gezin van drie eet acht weken lang elke week samen een gezonde maaltijd.",
    detail: "Zij betalen zelf €3 voor drie maaltijden.",
  },
  {
    id: "jaar",
    meals: 104,
    title: "Twee mensen, een heel jaar",
    story: "Twee mensen eten een jaar lang elke week een gezonde maaltijd.",
    detail: "Zij betalen zelf €1 per maaltijd.",
  },
  {
    id: "avond",
    meals: 200,
    title: "Een avond voor 200 mensen",
    story:
      "Een avond in bijvoorbeeld Vadercentrum ADAM in Den Haag, waar 200 mensen samen mee-eten.",
    detail: "Voor gemiddeld €1 per persoon.",
  },
];

/** Jaren waarin de eerste gift kan vallen: dit jaar (tot en met december) en volgend jaar. */
export function startYearOptions(now: Date = new Date()): number[] {
  const year = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", year: "numeric" }).format(now),
  );
  return [year, year + 1];
}
