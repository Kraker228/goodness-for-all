"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import GiftFlow from "@/components/anbi-gift/GiftFlow";
import { FOUNDATION, TAX_RATE_LABEL, YEARS } from "@/lib/anbi-gift/config";
import { amountForMeals, amountsFor, formatEuro, formatEuroCents, type GiftChoice } from "@/lib/anbi-gift/gift";
import { focusRing, focusRingOnDark, primaryButton } from "@/components/nlmtd/styles";

const STOPS: { meals: number; story: string }[] = [
  { meals: 12, story: "Iemand eet drie maanden lang elke week een gezonde maaltijd." },
  { meals: 24, story: "Een gezin van drie eet acht weken lang elke week samen." },
  { meals: 52, story: "Iemand eet een heel jaar lang elke week gezond." },
  { meals: 100, story: "Een gezin van vier eet een half jaar lang elke week samen." },
  { meals: 250, story: "Vijf mensen eten een heel jaar lang elke week gezond." },
  { meals: 416, story: "Acht mensen eten een heel jaar lang elke week gezond." },
];

const GOAL_PER_MONTH = 10000;
const MIN_MEALS = 10;

type Way = "eenmalig" | "maand" | "vast";

/** Veel kleine bordjes: hoe meer maaltijden, hoe voller het vak. */
function Plates({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(520);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const height = 190;
  const n = Math.min(count, 600);
  const size = Math.max(9, Math.min(58, Math.floor(Math.sqrt((width * height) / n) * 0.82)));
  return (
    <div ref={ref} className="h-[190px] overflow-hidden" aria-hidden>
      <div className="flex flex-wrap content-start" style={{ gap: Math.max(2, size * 0.14) }}>
        {Array.from({ length: n }, (_, i) => (
          <span
            key={i}
            className="rounded-full motion-safe:animate-[pop_.35s_ease-out_both]"
            style={{
              width: size,
              height: size,
              animationDelay: `${Math.min(i, 60) * 8}ms`,
              background:
                i % 3 === 0
                  ? "radial-gradient(circle, #e8732a 0 42%, #f6f2e9 44% 60%, #fbf8f1 62%)"
                  : i % 3 === 1
                    ? "radial-gradient(circle, #7ca84c 0 42%, #f6f2e9 44% 60%, #fbf8f1 62%)"
                    : "radial-gradient(circle, #c97a34 0 42%, #f6f2e9 44% 60%, #fbf8f1 62%)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-evergreen/15 py-2">
      <div>
        <p className="font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant">
          {label}
        </p>
        <p className="font-body-md text-body-md font-bold">{value}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(value.replace(/\s/g, label === "IBAN" ? "" : " "));
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className={`shrink-0 font-label-sm text-label-sm uppercase tracking-widest border-2 border-evergreen px-3 py-2 hover:bg-evergreen hover:text-sandstone-beige ${focusRing}`}
      >
        {copied ? "Gekopieerd" : "Kopieer"}
      </button>
    </div>
  );
}

export default function GeefExperience({
  years,
  currentPerMonth,
}: {
  years: number[];
  currentPerMonth: number;
}) {
  const [stop, setStop] = useState(1);
  const [custom, setCustom] = useState("");
  const [way, setWay] = useState<Way>("vast");
  const [formOpen, setFormOpen] = useState(false);

  const customMeals = Number(custom);
  const useCustom = custom !== "" && Number.isInteger(customMeals) && customMeals >= MIN_MEALS;
  const meals = useCustom ? Math.min(customMeals, 20000) : STOPS[stop].meals;
  const story = useCustom
    ? `${meals} gezonde maaltijden per jaar, bij mensen in de buurt.`
    : STOPS[stop].story;
  const perYear = amountForMeals(meals);
  const a = amountsFor(perYear);

  const fixed = useMemo((): { keuze: GiftChoice; eigenBedrag: string } => {
    const pkg: Record<number, GiftChoice> = { 24: "gezin", 100: "jaar", 250: "avond" };
    return pkg[meals]
      ? { keuze: pkg[meals], eigenBedrag: "" }
      : { keuze: "eigen", eigenBedrag: String(amountForMeals(meals)) };
  }, [meals]);

  const currentPct = (currentPerMonth / GOAL_PER_MONTH) * 100;
  const tabs: { id: Way; label: string; badge?: string }[] = [
    { id: "eenmalig", label: "Eenmalig" },
    { id: "maand", label: "Per maand" },
    { id: "vast", label: `${YEARS} jaar vast`, badge: "Belastingdienst betaalt mee" },
  ];

  return (
    <>
      {/* Impact kiezen */}
      <section
        id="kies-impact"
        className="scroll-mt-[184px] md:scroll-mt-[124px] bg-evergreen text-sandstone-beige py-section-gap-sm md:py-section-gap-lg"
      >
        <div className="max-w-[1200px] mx-auto px-container-margin grid gap-10 lg:grid-cols-[1.25fr_1fr] items-start">
          <div>
            <p className="inline-block bg-harvest-orange text-evergreen font-label-sm text-label-sm uppercase tracking-widest px-3 py-1 mb-6">
              Decemberactie
            </p>
            <h1 className="hero-title font-bold text-[40px] md:text-[60px] leading-none">
              Hoeveel gezonde maaltijden wil jij mogelijk maken?
            </h1>

            <div className="mt-8 flex items-end gap-4">
              <span className="hero-title font-bold text-[88px] md:text-[112px] leading-none text-harvest-orange tabular-nums">
                {meals}
              </span>
              <span className="font-body-lg text-body-lg pb-3">maaltijden per jaar</span>
            </div>
            <p
              className="mt-2 font-body-lg text-body-lg md:text-2xl min-h-[2.4em]"
              aria-live="polite"
            >
              {story}
            </p>

            <label htmlFor="geef-slider" className="sr-only">
              Aantal maaltijden per jaar
            </label>
            <input
              id="geef-slider"
              type="range"
              min={0}
              max={STOPS.length - 1}
              step={1}
              value={stop}
              onChange={(e) => {
                setStop(Number(e.target.value));
                setCustom("");
              }}
              aria-valuetext={`${STOPS[stop].meals} maaltijden per jaar`}
              className={`mt-6 w-full accent-harvest-orange h-3 cursor-pointer ${focusRingOnDark}`}
            />
            <div className="mt-2 flex justify-between font-label-sm text-label-sm opacity-80 tabular-nums">
              {STOPS.map((s, i) => (
                <button
                  key={s.meals}
                  type="button"
                  onClick={() => {
                    setStop(i);
                    setCustom("");
                  }}
                  className={`px-1 ${!useCustom && i === stop ? "text-harvest-orange font-bold" : ""} ${focusRingOnDark}`}
                >
                  {s.meals}
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3 font-body-md text-body-md">
              <label htmlFor="geef-ander">Ander aantal:</label>
              <input
                id="geef-ander"
                inputMode="numeric"
                placeholder={String(STOPS[stop].meals)}
                value={custom}
                onChange={(e) => setCustom(e.target.value.replace(/\D/g, "").slice(0, 5))}
                className="w-24 bg-transparent border-2 border-sandstone-beige/60 focus:border-harvest-orange focus:outline-none px-2 py-1"
              />
              {custom !== "" && !useCustom && (
                <span className="text-label-sm">Minimaal {MIN_MEALS}</span>
              )}
            </div>
          </div>

          <div className="bg-sandstone-beige text-evergreen p-gutter md:p-8 border-l-8 border-harvest-orange">
            <Plates count={meals} />
            <div className="mt-6">
              <p className="font-label-sm text-label-sm uppercase tracking-widest">
                Samen naar {GOAL_PER_MONTH.toLocaleString("nl-NL")} maaltijden per maand in 2027
              </p>
              <div
                className="relative mt-3 h-5 bg-white border-2 border-evergreen"
                role="img"
                aria-label={`Nu ${currentPerMonth.toLocaleString("nl-NL")} van ${GOAL_PER_MONTH.toLocaleString("nl-NL")} maaltijden per maand`}
              >
                <div
                  className="absolute inset-y-0 left-0 bg-asparagus"
                  style={{ width: `${currentPct}%` }}
                />
                <div
                  className="absolute inset-y-0 bg-harvest-orange motion-safe:transition-all"
                  style={{
                    left: `${currentPct}%`,
                    width: `max(6px, ${(meals / 12 / GOAL_PER_MONTH) * 100}%)`,
                  }}
                />
              </div>
              <div className="mt-2 flex justify-between font-body-md text-label-sm">
                <span>Nu {currentPerMonth.toLocaleString("nl-NL")} per maand</span>
                <span className="font-bold">Jouw {meals} tellen mee</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Manier van geven */}
      <section className="bg-surface py-section-gap-sm md:py-section-gap-lg">
        <div className="max-w-[860px] mx-auto px-container-margin">
          <h2 className="hero-title font-bold text-headline-lg-mobile md:text-headline-lg text-evergreen">
            Hoe wil je geven?
          </h2>
          <div
            role="tablist"
            aria-label="Manier van geven"
            className="mt-6 grid grid-cols-3 border-2 border-evergreen"
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={way === t.id}
                aria-controls="geef-panel"
                onClick={() => setWay(t.id)}
                className={`relative px-2 py-4 font-cta text-label-sm md:text-cta uppercase tracking-widest ${
                  way === t.id
                    ? "bg-evergreen text-sandstone-beige"
                    : "bg-pure-mist text-evergreen hover:bg-sandstone-beige"
                } ${focusRing}`}
              >
                {t.label}
                {t.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap bg-harvest-orange text-evergreen font-label-sm text-[11px] md:text-label-sm normal-case tracking-normal px-2 py-0.5">
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div
            id="geef-panel"
            role="tabpanel"
            aria-labelledby={`tab-${way}`}
            className="border-2 border-t-0 border-evergreen bg-pure-mist p-gutter md:p-8"
          >
            {way === "vast" ? (
              <>
                <p className="font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant">
                  Kost je netto*
                </p>
                <p className="hero-title font-bold text-[48px] md:text-[64px] leading-none text-evergreen">
                  ca. {formatEuro(a.netPerYear)}
                  <span className="font-body-md text-body-lg font-normal"> per jaar</span>
                </p>
                <p className="mt-3 font-body-md text-body-md text-on-surface-variant">
                  Je geeft {formatEuro(perYear)} per jaar, {YEARS} jaar lang. Een periodieke gift is
                  volledig aftrekbaar.
                </p>
                {!formOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(true);
                      setTimeout(
                        () =>
                          document
                            .getElementById("formulier")
                            ?.scrollIntoView({ behavior: "smooth" }),
                        50,
                      );
                    }}
                    className={`mt-6 ${primaryButton} ${focusRing}`}
                  >
                    Leg vast in 3 minuten
                  </button>
                )}
                <p className="mt-6 font-body-md text-label-sm text-on-surface-variant">
                  * Bij een teruggave van {TAX_RATE_LABEL} via je aangifte inkomstenbelasting. Valt
                  je inkomen in de eerste schijf, dan krijg je iets minder terug.
                </p>
              </>
            ) : (
              <>
                <p className="hero-title font-bold text-[48px] md:text-[64px] leading-none text-evergreen">
                  {way === "eenmalig" ? formatEuro(perYear) : formatEuroCents(perYear / 12)}
                  <span className="font-body-md text-body-lg font-normal">
                    {way === "eenmalig" ? " eenmalig" : " per maand"}
                  </span>
                </p>
                <p className="mt-3 font-body-md text-body-md text-on-surface-variant">
                  {way === "eenmalig"
                    ? `Maak het bedrag over, dan zorgen wij voor ${meals} maaltijden.`
                    : "Zet in je bank-app een maandelijkse overboeking klaar. Stoppen kan altijd."}
                </p>
                <div className="mt-4">
                  <CopyRow label="IBAN" value={FOUNDATION.iban} />
                  <CopyRow label="Ten name van" value={FOUNDATION.name} />
                  <CopyRow
                    label="Omschrijving"
                    value={way === "eenmalig" ? "Maaltijden" : "Maaltijden maandelijks"}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {way === "vast" && formOpen && (
        <GiftFlow years={years} formOnly fixed={fixed} editHref="#kies-impact" />
      )}
    </>
  );
}
