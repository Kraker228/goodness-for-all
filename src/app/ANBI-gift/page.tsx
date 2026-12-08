import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import GiftFlow from "@/components/anbi-gift/GiftFlow";
import GiftFaq from "@/components/anbi-gift/GiftFaq";
import { getSiteContent } from "@/lib/content";
import {
  FOUNDATION,
  TAX_RATE_LABEL,
  startYearOptions,
} from "@/lib/anbi-gift/config";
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
  "hero-title font-bold text-headline-lg-mobile md:text-headline-lg text-evergreen";

const WE_DO = [
  "We sturen je direct per mail de overeenkomst, al ingevuld, met je eigen transactienummer.",
  "Onze penningmeester tekent mee en stuurt je binnen vijf werkdagen de complete overeenkomst en het rekeningnummer.",
  "We zetten je bijdrage om in maaltijden bij buurthuizen en andere vaste plekken in Rotterdam en Den Haag.",
  "Elk voorjaar krijg je je persoonlijke rapport, en in het najaar een korte update.",
];

const YOU_DO = [
  "Kies je bijdrage en vul het formulier hieronder in. Dat kost je drie minuten.",
  "Controleer de overeenkomst, vul je burgerservicenummer in, onderteken en mail hem terug.",
  "Maak na ontvangst van de getekende overeenkomst je bijdrage over, met je transactienummer als omschrijving. Elk jaar opnieuw, vijf jaar lang.",
  `Vul in je aangifte bij Giften de periodieke gift in, met RSIN ${FOUNDATION.rsinDisplay} en je transactienummer.`,
];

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
        <section className="bg-evergreen text-sandstone-beige py-section-gap-sm md:py-section-gap-lg">
          <div className="max-w-[1200px] mx-auto px-container-margin grid gap-10 lg:grid-cols-[1.2fr_1fr] items-center">
            <div>
              <p className="inline-block bg-harvest-orange text-evergreen font-label-sm text-label-sm uppercase tracking-widest px-3 py-1 mb-6">
                Decemberactie · periodieke ANBI-gift
              </p>
              <h1 className="hero-title font-bold text-[44px] md:text-[64px] leading-none">
                Geen woorden, maar maaltijden.
              </h1>
              <p className="mt-6 font-body-lg text-body-lg md:text-2xl opacity-90 max-w-xl">
                Leg vijf jaar lang vast hoeveel gezonde maaltijden jij elk jaar mogelijk maakt. Voor
                €9 maak je twee maaltijden mogelijk. De Belastingdienst betaalt tot {TAX_RATE_LABEL}{" "}
                mee.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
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
              <p className="mt-8 border-l-4 border-harvest-orange pl-4 font-body-md text-body-md opacity-90 max-w-xl">
                <strong>Teken je nog in december?</strong> Dan kan je eerste gift al meetellen in je
                aangifte over {years[0]}. Daarvoor moeten we de overeenkomst vóór 31 december
                allebei getekend hebben en moet je eerste bijdrage in {years[0]} binnen zijn.
              </p>
            </div>
            <div className="relative">
              <Image
                src="/images/home/carrousel-2.jpg"
                alt="Vrijwilligers en een partner leveren maaltijden af in een buurthuis"
                width={1200}
                height={800}
                priority
                sizes="(min-width: 1024px) 480px, 100vw"
                className="w-full h-auto border-4 border-sandstone-beige"
              />
              <p className="absolute -bottom-5 left-4 right-4 md:left-auto md:right-6 md:max-w-[300px] bg-harvest-orange text-evergreen p-4 font-body-md text-body-md font-bold">
                Put your money where your mouth is. Mits je het zelf kunt missen, natuurlijk.
              </p>
            </div>
          </div>
        </section>

        {/* Keuze, uitleg en formulier */}
        <GiftFlow
          years={years}
          between={
            <>
              {/* Wie doet wat */}
              <section
                id="zo-werkt-het"
                className="scroll-mt-[184px] md:scroll-mt-[124px] bg-surface py-section-gap-sm md:py-section-gap-lg"
              >
                <div className="max-w-[1200px] mx-auto px-container-margin">
                  <h2 className={sectionTitle}>Zo werkt het: wie doet wat</h2>
                  <p className="mt-2 max-w-3xl font-body-lg text-body-lg text-on-surface-variant">
                    Sinds 2014 heb je geen notaris meer nodig. Een schriftelijke overeenkomst tussen
                    jou en ons is genoeg. Die maken we voor je klaar.
                  </p>
                  <div className="mt-8 grid gap-gutter md:grid-cols-2">
                    <div className="border-2 border-evergreen p-6 bg-pure-mist">
                      <h3 className="hero-title font-bold text-headline-md text-evergreen">
                        Wat jij doet
                      </h3>
                      <ol className="mt-4 space-y-4">
                        {YOU_DO.map((step, i) => (
                          <li key={step} className="flex gap-4">
                            <span className="shrink-0 w-9 h-9 bg-harvest-orange text-evergreen font-cta font-bold flex items-center justify-center">
                              {i + 1}
                            </span>
                            <span className="font-body-md text-body-md">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="border-2 border-evergreen p-6 bg-evergreen text-sandstone-beige">
                      <h3 className="hero-title font-bold text-headline-md">Wat wij doen</h3>
                      <ol className="mt-4 space-y-4">
                        {WE_DO.map((step, i) => (
                          <li key={step} className="flex gap-4">
                            <span className="shrink-0 w-9 h-9 bg-sandstone-beige text-evergreen font-cta font-bold flex items-center justify-center">
                              {String.fromCharCode(65 + i)}
                            </span>
                            <span className="font-body-md text-body-md opacity-95">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                  <p className="mt-6 font-body-md text-body-md text-on-surface-variant max-w-3xl">
                    Goodness for All is een erkende ANBI. Bekijk onze gegevens, het beleidsplan en
                    het jaarverslag op de{" "}
                    <Link
                      href="/anbi"
                      className="font-bold underline underline-offset-4 hover:text-harvest-orange"
                    >
                      ANBI-pagina
                    </Link>
                    . Je kunt onze status ook zelf controleren in het ANBI-register van de
                    Belastingdienst.
                  </p>
                </div>
              </section>

              {/* Wat je terugkrijgt */}
              <section className="bg-sandstone-beige py-section-gap-sm md:py-section-gap-lg">
                <div className="max-w-[1200px] mx-auto px-container-margin">
                  <h2 className={sectionTitle}>Wat je van ons terugkrijgt</h2>
                  <p className="mt-2 max-w-3xl font-body-lg text-body-lg text-on-surface-variant">
                    Je geeft vijf jaar lang. Dan wil je ook vijf jaar lang zien wat het oplevert.
                  </p>
                  <div className="mt-8 grid gap-gutter md:grid-cols-3">
                    {[
                      {
                        icon: "description",
                        when: "Elk voorjaar",
                        title: "Je persoonlijke rapport",
                        text: "Hoeveel maaltijden je mogelijk hebt gemaakt, op welke plekken ze zijn uitgegeven en wat dat betekende voor de mensen die ze kregen. Met verhalen uit de buurthuizen.",
                      },
                      {
                        icon: "receipt_long",
                        when: "Begin van het jaar",
                        title: "Alles voor je aangifte",
                        text: `Een overzicht van wat je het afgelopen jaar gaf, met ons RSIN (${FOUNDATION.rsinDisplay}) en je transactienummer. Dan vul je het in één keer goed in.`,
                      },
                      {
                        icon: "mark_email_unread",
                        when: "In het najaar",
                        title: "Een korte update",
                        text: "Hoe het gaat, wat er nieuw is en een herinnering voor je volgende bijdrage. Geen nieuwsbrief vol vragen om meer.",
                      },
                    ].map((card) => (
                      <div key={card.title} className="bg-pure-mist border-2 border-evergreen p-6">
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
