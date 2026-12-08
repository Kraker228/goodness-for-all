import type { Metadata } from "next";
import { connection } from "next/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import GeefExperience from "@/components/geef/GeefExperience";
import GiftFaq from "@/components/anbi-gift/GiftFaq";
import PhotoBanner from "@/components/PhotoBanner";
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
  {
    icon: "storefront",
    text: "Wij brengen ze naar buurthuizen in Rotterdam en Den Haag",
  },
  { icon: "favorite", text: "Mensen krijgen daar een gezonde maaltijd" },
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

        <PhotoBanner />

        <GiftFaq exclude={["Kan ik per maand betalen?"]} />
      </main>
      <Footer />
    </>
  );
}
