import Image from "next/image";

const PHOTOS = [
  {
    src: "/images/home/carrousel-1.jpg",
    alt: "Twee mannen voor Huiskamer Crooswijk, een van hen met een duim omhoog",
  },
  {
    src: "/images/home/carrousel-2.jpg",
    alt: "Vrijwilligers en een partner leveren maaltijden af in een buurthuis",
  },
  {
    src: "/images/impact/gallery-1.jpg",
    alt: "Twee mensen achter de bar van een buurthuis",
  },
  {
    src: "/images/home/carrousel-3.jpg",
    alt: "Mensen pakken samen een doos maaltijden uit",
  },
];

/** Paginabrede strook van vier foto's uit de buurthuizen. */
export default function PhotoBanner() {
  return (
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
  );
}
