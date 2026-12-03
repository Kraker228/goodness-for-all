import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import GeefExperience from "@/components/geef/GeefExperience";
import GiftFaq from "@/components/anbi-gift/GiftFaq";
import { getSiteContent } from "@/lib/content";
import { startYearOptions } from "@/lib/anbi-gift/config";

// Tweede versie van de geefpagina. Staat naast /ANBI-gift en wordt (nog) niet
// geïndexeerd, tot de keuze is gemaakt welke versie in het menu komt.
export const metadata: Metadata = {
  title: "Geef gezonde maaltijden | Goodness for All",
  description:
    "Kies hoeveel gezonde maaltijden jij mogelijk maakt. Eenmalig, per maand of 5 jaar vast.",
  robots: { index: false, follow: true },
};

const HOW = [
  { icon: "touch_app", text: "Jij kiest hoeveel maaltijden" },
  { icon: "storefront", text: "Wij brengen ze naar buurthuizen in Rotterdam en Den Haag" },
  { icon: "favorite", text: "Mensen eten gezond, voor €1 per maaltijd" },
];

const PHOTOS = [
  {
    src: "/images/home/carrousel-1.jpg",
    alt: "Twee mannen voor Huiskamer Crooswijk, een van hen met een duim omhoog",
  },
  {
    src: "/images/home/carrousel-2.jpg",
    alt: "Vrijwilligers en een partner leveren maaltijden af in een buurthuis",
  },
  { src: "/images/impact/gallery-1.jpg", alt: "Twee mensen achter de bar van een buurthuis" },
  { src: "/images/home/carrousel-3.jpg", alt: "Mensen pakken samen een doos maaltijden uit" },
];

export default async function GeefPage() {
  await connection();
  const { settings, home } = getSiteContent();

  return (
    <>
      <Header active="/geef-concept-7k3q" settings={settings} />
      <main>
        <GeefExperience years={startYearOptions()} currentPerMonth={home.counter.value} />

        <section className="bg-sandstone-beige py-section-gap-sm">
          <div className="max-w-[1200px] mx-auto px-container-margin grid gap-gutter md:grid-cols-3">
            {HOW.map((h) => (
              <div key={h.text} className="flex items-center gap-4">
                <span className="material-symbols-outlined text-harvest-orange text-5xl shrink-0">
                  {h.icon}
                </span>
                <span className="hero-title font-bold text-headline-md text-evergreen leading-tight">
                  {h.text}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-2 md:grid-cols-4">
          {PHOTOS.map((p) => (
            <div key={p.src} className="relative aspect-[4/3]">
              <Image
                src={p.src}
                alt={p.alt}
                fill
                sizes="(min-width: 768px) 25vw, 50vw"
                className="object-cover"
              />
            </div>
          ))}
        </section>

        <GiftFaq exclude={["Kan ik per maand betalen?"]} />
      </main>
      <Footer />
    </>
  );
}
