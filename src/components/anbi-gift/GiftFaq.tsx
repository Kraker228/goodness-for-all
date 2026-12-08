import { FOUNDATION, TAX_RATE_LABEL, TAX_RATE_LOW_LABEL, YEARS } from "@/lib/anbi-gift/config";
import { focusRing } from "@/components/nlmtd/styles";

const FAQ: { q: string; a: string }[] = [
  {
    q: "Wat is een periodieke gift precies?",
    a: `Je spreekt met een ANBI af dat je minstens ${YEARS} jaar lang elk jaar hetzelfde bedrag geeft, vastgelegd in een overeenkomst. Dan is de gift volledig aftrekbaar, zonder de drempel van losse giften.`,
  },
  {
    q: "Wat kost het mij nu echt?",
    a: `Je krijgt via je aangifte tot ${TAX_RATE_LABEL} terug, of ${TAX_RATE_LOW_LABEL} in de eerste schijf. Twijfel je, vraag het je belastingadviseur.`,
  },
  {
    q: "Wat als ik het bedrag niet meer kan missen?",
    a: `Geef alleen wat je ${YEARS} jaar kunt missen. De gift stopt bij overlijden, en als wij geen ANBI meer zijn. Wil je dat hij ook stopt bij baanverlies of arbeidsongeschiktheid, vink dat aan. Kom je in de knel, neem contact op: we zoeken samen een oplossing.`,
  },
  {
    q: "Kan ik per maand betalen?",
    a: "Ja, vanaf het tweede jaar, of als je in het nieuwe jaar start.",
  },
  {
    q: "Wanneer maak ik het geld over?",
    a: "Pas als de overeenkomst door jou en door ons getekend is. Eerdere betalingen tellen niet mee.",
  },
  {
    q: "Waar komen de maaltijden terecht?",
    a: "Bij buurthuizen en andere vaste plekken in Rotterdam en Den Haag. Dankzij jouw gift krijgen mensen daar de maaltijden. In je rapport lees je waar ze zijn uitgegeven.",
  },
  {
    q: "Ik wil meer geven, of als bedrijf.",
    a: `Mail ons op ${FOUNDATION.email}, dan maken we een afspraak op maat. Voor bedrijven hebben we partnerpakketten.`,
  },
];

export default function GiftFaq({ exclude = [] }: { exclude?: string[] }) {
  return (
    <section className="bg-pure-mist border-t-2 border-evergreen py-section-gap-sm md:py-section-gap-lg">
      <div className="max-w-[1200px] mx-auto px-container-margin">
        <h2 className="hero-title font-bold text-headline-lg-mobile md:text-[48px] md:leading-tight text-evergreen mb-8">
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
