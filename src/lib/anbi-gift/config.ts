/**
 * Instellingen voor de pagina /ANBI-gift (periodieke schenking aan de
 * stichting). Alle bedragen in hele euro's.
 */

/**
 * Twee maaltijden kosten €9: de één betaalt €8, de ander €1. Een gever betaalt
 * hetzelfde: €9 voor elke twee maaltijden, dus €4,50 per maaltijd (gelijk aan
 * de bijdrage van bedrijven). Reken met PRICE_PER_TWO_MEALS om centen te vermijden.
 */
export const PRICE_PER_TWO_MEALS = 9;
export const PRICE_PER_MEAL = PRICE_PER_TWO_MEALS / 2;

/** Betaalverzoek voor een eenmalige gift, zonder overeenkomst. */
export const ONE_TIME_GIFT_URL =
  "https://betaalverzoek.rabobank.nl/betaalverzoek/?id=V4-RGJdzSySXCkeTV_WskQ";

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
  kvk: "97500739",
  street: "Van der Duijn van Maasdamweg 480",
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
};

/** Met een gift krijgen mensen de maaltijden; zij betalen zelf niets. */
export const PACKAGES: GiftPackage[] = [
  {
    id: "gezin",
    meals: 24,
    title: "Een gezin, acht weken lang",
    story: "Een gezin van drie krijgt acht weken lang elke week een gezonde maaltijd.",
  },
  {
    id: "jaar",
    meals: 100,
    title: "Een gezin van vier, een half jaar lang",
    story: "Een gezin van vier krijgt een half jaar lang elke week een gezonde maaltijd.",
  },
  {
    id: "avond",
    meals: 250,
    title: "Vijf mensen eten dankzij jou een jaar lang elke week gezond",
    story: "Of je sponsort bijvoorbeeld een avond voor 250 mensen.",
  },
];

/** Jaren waarin de eerste gift kan vallen: dit jaar (tot en met december) en volgend jaar. */
export function startYearOptions(now: Date = new Date()): number[] {
  const year = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", year: "numeric" }).format(now),
  );
  return [year, year + 1];
}
