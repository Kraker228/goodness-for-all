import { FOUNDATION, TAX_RATE_LABEL, TAX_RATE_LOW_LABEL, YEARS } from "@/lib/anbi-gift/config";
import { focusRing } from "@/components/nlmtd/styles";

const FAQ: { q: string; a: string }[] = [
  {
    q: "Wat is een periodieke gift precies?",
    a: `Je spreekt met een ANBI af dat je minstens ${YEARS} jaar lang elk jaar hetzelfde bedrag geeft, en je legt dat vast in een schriftelijke overeenkomst. Dan mag je de gift helemaal aftrekken, zonder de drempel die voor losse giften geldt. Een notaris is sinds 2014 niet meer nodig.`,
  },
  {
    q: "Wat kost het mij nu echt?",
    a: `Je krijgt een deel terug via je aangifte inkomstenbelasting: tot ${TAX_RATE_LABEL}, of ${TAX_RATE_LOW_LABEL} als je inkomen in de eerste schijf valt. Doe je geen aangifte, dan krijg je ook niets terug. Twijfel je over jouw situatie, vraag het dan even na bij je belastingadviseur.`,
  },
  {
    q: "Wat als ik het bedrag niet meer kan missen?",
    a: `Geef alleen wat je ${YEARS} jaar lang kunt missen: je verbindt je echt. De gift stopt altijd bij overlijden, en als wij geen ANBI meer zijn. Wil je dat hij ook stopt als je je baan verliest of arbeidsongeschikt wordt, vink dat dan aan in het formulier. Kom je toch in de knel, neem dan contact met ons op. We zoeken samen naar een oplossing.`,
  },
  {
    q: "Waarom vragen jullie mijn geboortedatum en adres?",
    a: "Die gegevens horen in de overeenkomst, zoals in het model van de Belastingdienst. We gebruiken ze alleen voor je overeenkomst en je jaarlijkse rapport. Je burgerservicenummer vul je zelf in op de overeenkomst; dat komt niet bij ons in het systeem.",
  },
  {
    q: "Kan ik per maand betalen?",
    a: "Ja, vanaf het tweede jaar, of als je in het nieuwe jaar start. Je maakt dan elke maand een twaalfde van je jaarbedrag over. Een automatische incasso volgt later.",
  },
  {
    q: "Wanneer maak ik het geld over?",
    a: "Pas als de overeenkomst door jou en door ons getekend is. Giften van vóór die ondertekening tellen niet mee als periodieke gift.",
  },
  {
    q: "Waar komen de maaltijden terecht?",
    a: "Bij buurthuizen, huiskamers en andere vaste plekken in Rotterdam en Den Haag waar mensen komen die niet makkelijk aan gezond eten komen. Zij betalen zelf een klein bedrag, meestal €1 per maaltijd. Die euro blijft in de kas van het buurthuis, ter ondersteuning van de vrijwilligers die helpen bij het uitdelen. In je jaarlijkse rapport lees je precies waar jouw maaltijden zijn uitgegeven.",
  },
  {
    q: "Ik wil meer geven dan hier staat, of als bedrijf.",
    a: `Wat leuk. Mail ons op ${FOUNDATION.email}, dan maken we samen een afspraak op maat. Voor bedrijven hebben we ook partnerpakketten.`,
  },
];

export default function GiftFaq({ exclude = [] }: { exclude?: string[] }) {
  return (
    <section className="bg-pure-mist border-t-2 border-evergreen py-section-gap-sm md:py-section-gap-lg">
      <div className="max-w-[1200px] mx-auto px-container-margin">
        <h2 className="hero-title font-bold text-headline-lg-mobile md:text-headline-lg text-evergreen mb-6">
          Veelgestelde vragen
        </h2>
        <div className="border-b-2 border-evergreen max-w-3xl">
          {FAQ.filter((item) => !exclude.includes(item.q)).map((item) => (
            <details key={item.q} className="border-t-2 border-evergreen py-4">
              <summary
                className={`cursor-pointer hero-title font-bold text-body-lg md:text-headline-md text-evergreen marker:text-harvest-orange ${focusRing}`}
              >
                {item.q}
              </summary>
              <p className="mt-3 font-body-md text-body-md text-on-surface-variant">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
