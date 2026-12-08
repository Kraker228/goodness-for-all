import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PhotoBanner from "@/components/PhotoBanner";
import GiftFlow from "@/components/anbi-gift/GiftFlow";
import GiftFaq from "@/components/anbi-gift/GiftFaq";
import { getSiteContent } from "@/lib/content";
import { FOUNDATION, TAX_RATE_LABEL, startYearOptions } from "@/lib/anbi-gift/config";
import { focusRingOnDark, primaryButton } from "@/components/nlmtd/styles";

export const metadata: Metadata = {
  title: "Periodieke ANBI-gift | Goodness for All",
  description:
    "Maak 5 jaar lang gezonde maaltijden mogelijk met een periodieke gift aan Goodness for All. Volledig aftrekbaar: zie direct wat het je netto kost.",
  openGraph: {
    title: "Maak 5 jaar lang gezonde maaltijden mogelijk",
    description:
      "Een periodieke gift aan Goodness for All (ANBI). Jij kiest hoeveel maaltijden, de Belastingdienst betaalt mee.",
    url: "/ANBI-gift",
  },
};

const sectionTitle =
  "hero-title font-bold text-headline-lg-mobile md:text-[48px] md:leading-tight text-evergreen";

const YOU_DO = [
  "Kies je bijdrage en vul het formulier in.",
  "Vul je burgerservicenummer in op de overeenkomst, onderteken en mail hem terug.",
  "Maak je bijdrage over met je transactienummer als omschrijving. Elk jaar, vijf jaar lang.",
  `Zet de gift in je aangifte, met ons RSIN ${FOUNDATION.rsinDisplay}.`,
];

const WE_DO = [
  "We mailen je direct de ingevulde overeenkomst.",
  "Onze penningmeester tekent binnen vijf werkdagen mee.",
  "We zetten je bijdrage om in maaltijden bij buurthuizen in Rotterdam en Den Haag.",
  "Elk voorjaar krijg je een rapport, in het najaar een korte update.",
];

const RETURNS = [
  {
    icon: "description",
    when: "Elk voorjaar",
    title: "Je rapport",
    text: "Hoeveel maaltijden je mogelijk maakte, en waar ze terechtkwamen.",
  },
  {
    icon: "receipt_long",
    when: "Begin van het jaar",
    title: "Alles voor je aangifte",
    text: "Wat je gaf, met ons RSIN en je transactienummer.",
  },
  {
    icon: "mark_email_unread",
    when: "In het najaar",
    title: "Een korte update",
    text: "Hoe het gaat. Geen nieuwsbrief vol vragen om meer.",
  },
];

function Steps({
  items,
  badge,
  dark,
}: {
  items: string[];
  badge: (i: number) => string;
  dark?: boolean;
}) {
  return (
    <ol className="mt-6 space-y-5">
      {items.map((step, i) => (
        <li key={step} className="flex gap-4">
          <span
            className={`shrink-0 w-9 h-9 font-cta font-bold flex items-center justify-center text-evergreen ${
              dark ? "bg-sandstone-beige" : "bg-harvest-orange"
            }`}
          >
            {badge(i)}
          </span>
          <span className="font-body-lg text-body-lg pt-0.5">{step}</span>
        </li>
      ))}
    </ol>
  );
}

export default async function AnbiGiftPage() {
  // Per verzoek renderen, zodat de keuze voor het startjaar altijd klopt.
  await connection();
  const { settings } = getSiteContent();
  const years = startYearOptions();

  return (
    <>
      <Header active="/ANBI-gift" settings={settings} />
      <main>
        {/* Hero */}
        <section className="bg-evergreen text-sandstone-beige py-section-gap-lg">
          <div className="max-w-[1200px] mx-auto px-container-margin">
            <p className="inline-block bg-harvest-orange text-evergreen font-label-sm text-label-sm uppercase tracking-widest px-3 py-1 mb-8">
              Decemberactie · periodieke ANBI-gift
            </p>
            <h1 className="hero-title font-bold text-[48px] md:text-[88px] leading-none max-w-4xl">
              Geen woorden, maar maaltijden.
            </h1>
            <p className="mt-8 font-body-lg text-body-lg md:text-2xl opacity-90 max-w-2xl">
              Voor €9 maak je twee gezonde maaltijden mogelijk. Leg het vijf jaar vast, dan betaalt
              de Belastingdienst tot {TAX_RATE_LABEL} mee.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <a href="#kies" className={`${primaryButton} ${focusRingOnDark}`}>
                Kies je bijdrage
              </a>
              <a
                href="#zo-werkt-het"
                className={`inline-flex items-center justify-center border-2 border-sandstone-beige px-8 py-4 font-cta text-cta uppercase tracking-widest hover:bg-sandstone-beige hover:text-evergreen transition-colors ${focusRingOnDark}`}
              >
                Zo werkt het
              </a>
            </div>
            <p className="mt-10 border-l-4 border-harvest-orange pl-4 font-body-md text-body-md opacity-90 max-w-2xl">
              <strong>
                Teken je vóór 31 december en maak je je eerste bijdrage dit jaar over?
              </strong>{" "}
              Dan telt die al mee voor {years[0]}.
            </p>
          </div>
        </section>

        <PhotoBanner />

        {/* Keuze, uitleg en formulier */}
        <GiftFlow
          years={years}
          between={
            <>
              {/* Wie doet wat */}
              <section
                id="zo-werkt-het"
                className="scroll-mt-[184px] md:scroll-mt-[124px] bg-surface py-section-gap-lg"
              >
                <div className="max-w-[1200px] mx-auto px-container-margin">
                  <h2 className={sectionTitle}>Zo werkt het</h2>
                  <p className="mt-3 max-w-3xl font-body-lg text-body-lg text-on-surface-variant">
                    Geen notaris nodig: een overeenkomst tussen jou en ons is genoeg. Die maken wij
                    klaar.
                  </p>
                  <div className="mt-10 grid gap-gutter md:grid-cols-2">
                    <div className="border-2 border-evergreen p-8 bg-pure-mist">
                      <h3 className="hero-title font-bold text-headline-md text-evergreen">
                        Wat jij doet
                      </h3>
                      <Steps items={YOU_DO} badge={(i) => String(i + 1)} />
                    </div>
                    <div className="border-2 border-evergreen p-8 bg-evergreen text-sandstone-beige">
                      <h3 className="hero-title font-bold text-headline-md">Wat wij doen</h3>
                      <Steps items={WE_DO} badge={(i) => String.fromCharCode(65 + i)} dark />
                    </div>
                  </div>
                  <p className="mt-8 font-body-md text-body-md text-on-surface-variant max-w-3xl">
                    Goodness for All is een erkende ANBI. Onze gegevens en jaarverslagen staan op de{" "}
                    <Link
                      href="/anbi"
                      className="font-bold underline underline-offset-4 hover:text-harvest-orange"
                    >
                      ANBI-pagina
                    </Link>
                    .
                  </p>
                </div>
              </section>

              {/* Wat je terugkrijgt */}
              <section className="bg-sandstone-beige py-section-gap-lg">
                <div className="max-w-[1200px] mx-auto px-container-margin">
                  <h2 className={sectionTitle}>Wat je van ons terugkrijgt</h2>
                  <div className="mt-10 grid gap-gutter md:grid-cols-3">
                    {RETURNS.map((card) => (
                      <div key={card.title} className="bg-pure-mist border-2 border-evergreen p-8">
                        <span className="material-symbols-outlined text-harvest-orange text-4xl">
                          {card.icon}
                        </span>
                        <p className="mt-3 font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant">
                          {card.when}
                        </p>
                        <h3 className="hero-title font-bold text-headline-md text-evergreen mt-1">
                          {card.title}
                        </h3>
                        <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
                          {card.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </>
          }
        />

        <GiftFaq />
      </main>
      <Footer />
    </>
  );
}
