import { describe, expect, it } from "vitest";
import { PACKAGES } from "./config";
import {
  amountForMeals,
  amountsFor,
  euroInWords,
  makeTransactionNumber,
  mealsFor,
  packageAmount,
  parseEuroInput,
  validateGift,
  yearAmount,
  type GiftFormData,
} from "./gift";

describe("bedragen", () => {
  it("rekent de pakketten met €9 voor twee maaltijden", () => {
    expect(PACKAGES.map((p) => p.meals)).toEqual([24, 100, 250]);
    expect(PACKAGES.map(packageAmount)).toEqual([108, 450, 1125]);
  });

  it("toont totaal en netto kosten", () => {
    expect(amountsFor(108)).toEqual({
      perYear: 108,
      total: 540,
      netPerYear: 67,
      mealsPerYear: 24,
      mealsTotal: 120,
    });
    expect(amountsFor(450)).toMatchObject({ total: 2250, netPerYear: 281, mealsTotal: 500 });
    expect(amountsFor(1125)).toMatchObject({ total: 5625, netPerYear: 702, mealsTotal: 1250 });
  });

  it("rondt een eigen bedrag af naar hele maaltijden", () => {
    expect(mealsFor(50)).toBe(11);
    expect(mealsFor(9)).toBe(2);
    expect(mealsFor(13)).toBe(2);
    expect(amountForMeals(25)).toBe(113);
    expect(mealsFor(amountForMeals(25))).toBe(25);
  });

  it("leest eigen bedragen", () => {
    expect(parseEuroInput("€ 1.200")).toBe(1200);
    expect(parseEuroInput("250,00")).toBe(250);
    expect(parseEuroInput("12,50")).toBeNull();
    expect(yearAmount("eigen", "40")).toBeNull();
    expect(yearAmount("eigen", "50")).toBe(50);
    expect(yearAmount("jaar", "")).toBe(450);
  });
});

describe("bedrag in letters", () => {
  it.each([
    [120, "honderdtwintig"],
    [520, "vijfhonderdtwintig"],
    [1000, "duizend"],
    [2600, "tweeduizend zeshonderd"],
    [53, "drieënvijftig"],
    [1500000, "een miljoen vijfhonderdduizend"],
  ])("%i", (n, words) => {
    expect(euroInWords(n)).toBe(words);
  });
});

describe("validatie", () => {
  const valid: GiftFormData = {
    keuze: "gezin",
    eigenBedrag: "",
    startjaar: 2026,
    termijn: "jaar",
    voornamen: "Anna Maria",
    achternaam: "Jansen",
    geboortedatum: "1980-05-01",
    geboorteplaats: "Rotterdam",
    straat: "Coolsingel 1",
    postcode: "3011 AD",
    woonplaats: "Rotterdam",
    email: "anna@example.nl",
    telefoon: "",
    partnerNaam: "",
    stoptBijWerkloosheid: false,
    akkoord: true,
  };

  it("accepteert een volledig formulier", () => {
    expect(validateGift(valid, [2026, 2027])).toEqual({});
  });

  it("weigert maandbetaling in het lopende jaar en minderjarigen", () => {
    const errors = validateGift(
      { ...valid, termijn: "maand", geboortedatum: "2015-01-01", akkoord: false },
      [2026, 2027],
    );
    expect(Object.keys(errors).sort()).toEqual(["akkoord", "geboortedatum", "termijn"]);
  });
});

it("maakt een transactienummer", () => {
  expect(makeTransactionNumber(2027, () => 0)).toBe("GFA-2027-22222");
});
