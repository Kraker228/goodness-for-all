import "server-only";

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { FOUNDATION, SIGNATORY, YEARS } from "./config";
import { euroInWords, formatEuro, type GiftFormData } from "./gift";

const GREEN = rgb(0.2, 0.306, 0.122);
const ORANGE = rgb(0.929, 0.588, 0.114);
const GREY = rgb(0.35, 0.35, 0.33);
const A4: [number, number] = [595.28, 841.89];
const MARGIN = 50;

export type AgreementInput = {
  data: GiftFormData;
  amountPerYear: number;
  transactionNumber: string;
  createdAt: Date;
};

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

/**
 * Bouwt de overeenkomst periodieke gift in geld, met dezelfde onderdelen als
 * het model van de Belastingdienst. De schenker tekent, daarna tekent de
 * penningmeester namens de stichting.
 */
export async function buildAgreementPdf(input: AgreementInput): Promise<Uint8Array> {
  const { data, amountPerYear, transactionNumber } = input;
  const doc = await PDFDocument.create();
  doc.setTitle(`Overeenkomst periodieke gift ${transactionNumber}`);
  doc.setAuthor(FOUNDATION.name);
  doc.setLanguage("nl-NL");

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  // Standaardfonts kennen alleen WinAnsi-tekens. Andere tekens (bijvoorbeeld
  // een ş in een naam) vervangen we door de letter zonder accent.
  const safe = (text: string, font: PDFFont = regular): string =>
    Array.from(text)
      .map((ch) => {
        try {
          font.widthOfTextAtSize(ch, 10);
          return ch;
        } catch {
          const plain = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
          try {
            font.widthOfTextAtSize(plain, 10);
            return plain;
          } catch {
            return "?";
          }
        }
      })
      .join("");

  let page: PDFPage = doc.addPage(A4);
  let y = A4[1] - MARGIN;
  const width = A4[0] - MARGIN * 2;

  const ensure = (space: number) => {
    if (y - space < MARGIN + 20) {
      page = doc.addPage(A4);
      y = A4[1] - MARGIN;
    }
  };

  const wrap = (text: string, font: PDFFont, size: number, max: number): string[] => {
    const words = safe(text, font).split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > max && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  const paragraph = (
    text: string,
    opts: { size?: number; font?: PDFFont; color?: typeof GREEN; gap?: number } = {},
  ) => {
    const size = opts.size ?? 10;
    const font = opts.font ?? regular;
    for (const line of wrap(text, font, size, width)) {
      ensure(size + 4);
      page.drawText(line, { x: MARGIN, y, size, font, color: opts.color ?? rgb(0.1, 0.1, 0.1) });
      y -= size + 4;
    }
    y -= opts.gap ?? 4;
  };

  // keepWith: ruimte die na de kop op dezelfde pagina moet passen (handtekeningblokken).
  const heading = (text: string, keepWith = 40) => {
    ensure(keepWith);
    y -= 8;
    page.drawRectangle({ x: MARGIN, y: y - 4, width: 4, height: 16, color: ORANGE });
    page.drawText(safe(text, bold), { x: MARGIN + 10, y, size: 12, font: bold, color: GREEN });
    y -= 22;
  };

  const field = (label: string, value: string) => {
    ensure(18);
    page.drawText(safe(label), { x: MARGIN, y, size: 9, font: regular, color: GREY });
    const lines = wrap(value || " ", bold, 10, width - 170);
    lines.forEach((line, i) => {
      if (i > 0) {
        y -= 14;
        ensure(14);
      }
      page.drawText(line, { x: MARGIN + 170, y, size: 10, font: bold, color: rgb(0.1, 0.1, 0.1) });
    });
    y -= 6;
    page.drawLine({
      start: { x: MARGIN + 170, y },
      end: { x: MARGIN + width, y },
      thickness: 0.5,
      color: rgb(0.8, 0.8, 0.8),
    });
    y -= 12;
  };

  const blank = (label: string) => field(label, "");

  // Kop
  page.drawRectangle({ x: 0, y: A4[1] - 8, width: A4[0], height: 8, color: GREEN });
  page.drawText("Overeenkomst periodieke gift in geld", {
    x: MARGIN,
    y,
    size: 18,
    font: bold,
    color: GREEN,
  });
  y -= 22;
  paragraph(`${FOUNDATION.name} · Transactienummer ${transactionNumber}`, {
    font: bold,
    color: ORANGE,
    gap: 2,
  });
  paragraph(
    "Deze overeenkomst volgt de onderdelen van het model van de Belastingdienst. Bewaar het door beide partijen getekende exemplaar in je administratie. Je hoeft het niet naar de Belastingdienst te sturen.",
    { size: 9, color: GREY, gap: 6 },
  );

  heading("1  Verklaring gift");
  const fullName = `${data.voornamen} ${data.achternaam}`;
  paragraph(
    `De ondergetekende, ${fullName}, verklaart een gift te doen aan ${FOUNDATION.name}, in de vorm van vaste en gelijkmatige periodieke uitkeringen.`,
  );
  field("Bedrag per jaar in cijfers", formatEuro(amountPerYear));
  field("Bedrag per jaar in letters", `${euroInWords(amountPerYear)} euro`);
  field(
    "Betaling",
    data.termijn === "maand"
      ? `in 12 maandelijkse termijnen, samen ${formatEuro(amountPerYear)} per jaar`
      : "eenmaal per jaar",
  );

  heading("2  Looptijd");
  field("Looptijd", `${YEARS} jaar`);
  field("Jaar eerste uitkering", String(data.startjaar));
  field("Jaar laatste uitkering", String(data.startjaar + YEARS - 1));
  paragraph(
    `De verplichting tot uitkering eindigt uiterlijk bij het overlijden van de schenker. De verplichting eindigt ook als ${FOUNDATION.name} niet langer als ANBI is aangemerkt.`,
    { gap: 2 },
  );
  if (data.stoptBijWerkloosheid) {
    paragraph(
      "De verplichting eindigt ook als de schenker zijn of haar baan verliest of arbeidsongeschikt wordt.",
      { gap: 2 },
    );
  }

  heading("3  Gegevens schenker");
  field("Voornamen (voluit)", data.voornamen);
  field("Achternaam", data.achternaam);
  blank("Burgerservicenummer (zelf invullen)");
  field("Geboortedatum", formatDate(data.geboortedatum));
  field("Geboorteplaats", data.geboorteplaats);
  field("Straat en huisnummer", data.straat);
  field("Postcode en woonplaats", `${data.postcode} ${data.woonplaats}`);
  field("Telefoonnummer", data.telefoon);
  field("E-mailadres", data.email);

  heading("4  Gegevens instelling");
  field("Naam instelling", FOUNDATION.name);
  field("Transactienummer", transactionNumber);
  field("RSIN/fiscaal nummer", FOUNDATION.rsinDisplay);
  field("KvK-nummer", FOUNDATION.kvk);
  field("Adres", `${FOUNDATION.street}, ${FOUNDATION.city}`);

  heading("5  Ondertekening schenker", data.partnerNaam ? 230 : 140);
  blank("Plaats");
  blank("Datum");
  y -= 24;
  blank("Handtekening schenker");
  if (data.partnerNaam) {
    paragraph("Ondertekening door de echtgeno(o)t(e) of geregistreerd partner van de schenker:", {
      gap: 6,
    });
    field("Naam partner", data.partnerNaam);
    y -= 24;
    blank("Handtekening partner");
  }

  heading("6  Ondertekening namens de instelling", 160);
  field("Naam", SIGNATORY.name);
  field("Functie", SIGNATORY.role);
  field("Plaats", FOUNDATION.city);
  blank("Datum");
  y -= 24;
  blank("Handtekening namens ontvanger");

  heading("Zo rond je het af");
  paragraph(
    `1. Controleer je gegevens, vul je burgerservicenummer in en onderteken (digitaal of op papier). Mail de getekende overeenkomst naar ${FOUNDATION.email}.`,
  );
  paragraph("2. Onze penningmeester tekent mee en stuurt je de complete overeenkomst terug.");
  paragraph(
    `3. Maak daarna pas je eerste bedrag over${FOUNDATION.iban ? ` naar ${FOUNDATION.iban} t.n.v. ${FOUNDATION.name}` : ""}, met als omschrijving je transactienummer ${transactionNumber}. Giften van vóór het sluiten van de overeenkomst tellen niet mee als periodieke gift.`,
  );
  paragraph(
    `4. In je aangifte inkomstenbelasting vul je bij Giften de periodieke gift in, met RSIN ${FOUNDATION.rsinDisplay} en transactienummer ${transactionNumber}.`,
  );

  // Voettekst op elke pagina
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    p.drawText(
      safe(
        `${FOUNDATION.name} · KvK ${FOUNDATION.kvk} · RSIN ${FOUNDATION.rsinDisplay} · ${FOUNDATION.email} · pagina ${i + 1} van ${pages.length}`,
      ),
      { x: MARGIN, y: 28, size: 8, font: regular, color: GREY },
    );
  });

  return doc.save();
}
