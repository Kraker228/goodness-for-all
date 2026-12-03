import { FOUNDATION, YEARS, startYearOptions } from "@/lib/anbi-gift/config";
import {
  amountsFor,
  formatEuro,
  makeTransactionNumber,
  parseGift,
  validateGift,
  yearAmount,
  type GiftFormData,
} from "@/lib/anbi-gift/gift";
import { buildAgreementPdf } from "@/lib/anbi-gift/pdf";

export const runtime = "nodejs";

const SHEET_NAME = "ANBI-giften";

const SHEET_HEADERS = [
  "ingediend_op",
  "transactienummer",
  "keuze",
  "bedrag_per_jaar",
  "totaal_5_jaar",
  "maaltijden_per_jaar",
  "startjaar",
  "termijn",
  "voornamen",
  "achternaam",
  "geboortedatum",
  "geboorteplaats",
  "straat",
  "postcode",
  "woonplaats",
  "email",
  "telefoon",
  "partner",
  "stopt_bij_werkloosheid",
  "status",
];

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function amsterdamNow(): string {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date());
}

async function logToSheet(values: (string | number)[]): Promise<void> {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  if (!url) {
    console.warn("ANBI-gift: GOOGLE_SHEETS_WEBHOOK_URL ontbreekt, niet gelogd in de sheet.");
    return;
  }
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      secret: process.env.GOOGLE_SHEETS_WEBHOOK_SECRET?.trim() || undefined,
      sheetName: SHEET_NAME,
      headers: SHEET_HEADERS,
      values,
    }),
    redirect: "follow",
  });
  if (!response.ok) throw new Error(`Google Sheets webhook gaf status ${response.status}`);
}

type Mail = {
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachment: { filename: string; content: string };
};

async function sendMail(mail: Mail, apiKey: string, from: string): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: mail.to,
      reply_to: mail.replyTo ? [mail.replyTo] : undefined,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      attachments: [mail.attachment],
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Resend gaf status ${response.status}: ${body}`);
  }
}

function donorMail(
  data: GiftFormData,
  perYear: number,
  tn: string,
): { text: string; html: string } {
  const a = amountsFor(perYear);
  const lines = [
    `Beste ${data.voornamen.split(" ")[0]},`,
    "",
    `Wat mooi dat je de komende ${YEARS} jaar elk jaar ${a.mealsPerYear} gezonde maaltijden mogelijk wilt maken.`,
    "",
    `In de bijlage staat je overeenkomst, al ingevuld. Je bijdrage is ${formatEuro(perYear)} per jaar, ${YEARS} jaar lang (samen ${formatEuro(a.total)}), met als eerste jaar ${data.startjaar}. Je transactienummer is ${tn}.`,
    "",
    "Wat jij nu doet:",
    "1. Controleer je gegevens, vul je burgerservicenummer in en onderteken de overeenkomst. Digitaal tekenen mag, bijvoorbeeld met Adobe Acrobat Reader (Invullen en ondertekenen) of Voorvertoning op een Mac. Printen, tekenen en scannen kan ook.",
    `2. Stuur de getekende overeenkomst terug door deze mail te beantwoorden, of mail hem naar ${FOUNDATION.email}.`,
    "",
    "Wat wij daarna doen:",
    "3. Onze penningmeester tekent mee en stuurt je binnen vijf werkdagen de complete overeenkomst, met het rekeningnummer.",
    `4. Pas dan maak je je eerste bedrag over, met ${tn} als omschrijving. Giften van vóór de ondertekening tellen niet mee.`,
    "5. Elk voorjaar krijg je van ons een persoonlijk rapport: hoeveel maaltijden je mogelijk maakte, waar ze terechtkwamen en wat dat betekende.",
    "",
    "Vragen? Beantwoord gewoon deze mail.",
    "",
    "Hartelijke groet,",
    "Goodness for All",
  ];
  const text = lines.join("\n");
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.55;color:#334e1f;max-width:620px">${lines
    .map((l) => (l === "" ? "<br>" : `<p style="margin:0 0 6px">${escapeHtml(l)}</p>`))
    .join("")}</div>`;
  return { text, html };
}

export async function POST(request: Request): Promise<Response> {
  const payload = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!payload) return Response.json({ message: "Ongeldige aanvraag." }, { status: 400 });

  // Honeypot: bots vullen dit verborgen veld in, mensen niet.
  if (typeof payload.website === "string" && payload.website.trim() !== "") {
    return Response.json({ ok: true, transactionNumber: "" });
  }

  const data = parseGift(payload);
  const errors = validateGift(data, startYearOptions());
  if (Object.keys(errors).length > 0) {
    return Response.json({ message: "Controleer het formulier.", errors }, { status: 400 });
  }

  const perYear = yearAmount(data.keuze, data.eigenBedrag);
  if (perYear === null) {
    return Response.json({ message: "Ongeldig bedrag." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM ?? "Goodness for All <noreply@goodnessforall.nl>";
  const teamTo = process.env.CONTACT_TO ?? FOUNDATION.email;
  if (!apiKey) {
    return Response.json({ message: "De mailservice is nog niet ingesteld." }, { status: 500 });
  }

  const tn = makeTransactionNumber(data.startjaar);
  const pdf = await buildAgreementPdf({
    data,
    amountPerYear: perYear,
    transactionNumber: tn,
    createdAt: new Date(),
  });
  const attachment = {
    filename: `Overeenkomst-periodieke-gift-${tn}.pdf`,
    content: Buffer.from(pdf).toString("base64"),
  };
  const a = amountsFor(perYear);

  try {
    const donor = donorMail(data, perYear, tn);
    await sendMail(
      {
        to: [data.email],
        replyTo: FOUNDATION.email,
        subject: `Je overeenkomst periodieke gift (${tn})`,
        text: donor.text,
        html: donor.html,
        attachment,
      },
      apiKey,
      from,
    );

    const rows: [string, string][] = [
      ["Transactienummer", tn],
      [
        "Bijdrage",
        `${formatEuro(perYear)} per jaar (${a.mealsPerYear} maaltijden), totaal ${formatEuro(a.total)}`,
      ],
      ["Keuze", data.keuze],
      ["Startjaar", String(data.startjaar)],
      ["Betaling", data.termijn === "maand" ? "per maand" : "per jaar"],
      ["Naam", `${data.voornamen} ${data.achternaam}`],
      ["Geboren", `${data.geboortedatum} te ${data.geboorteplaats}`],
      ["Adres", `${data.straat}, ${data.postcode} ${data.woonplaats}`],
      ["E-mail", data.email],
      ["Telefoon", data.telefoon || "-"],
      ["Partner", data.partnerNaam || "-"],
      ["Stopt bij baanverlies/AO", data.stoptBijWerkloosheid ? "ja" : "nee"],
    ];
    await sendMail(
      {
        to: [teamTo],
        replyTo: data.email,
        subject: `Nieuwe periodieke gift: ${formatEuro(perYear)} per jaar (${tn})`,
        text: [
          "Nieuwe aanmelding via goodnessforall.nl/ANBI-gift. Wacht op de getekende overeenkomst van de schenker; daarna tekent de penningmeester.",
          "",
          ...rows.map(([k, v]) => `${k}: ${v}`),
        ].join("\n"),
        html: `<div style="font-family:Arial,sans-serif;color:#334e1f"><p>Nieuwe aanmelding via goodnessforall.nl/ANBI-gift. Wacht op de getekende overeenkomst van de schenker; daarna tekent de penningmeester.</p><table cellpadding="6" style="border-collapse:collapse">${rows
          .map(
            ([k, v]) => `<tr><th align="left">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`,
          )
          .join("")}</table></div>`,
        attachment,
      },
      apiKey,
      from,
    );
  } catch (error) {
    console.error("ANBI-gift: mail mislukt", error);
    return Response.json(
      {
        message:
          "Het versturen is mislukt. Probeer het later opnieuw of mail info@goodnessforall.nl.",
      },
      { status: 502 },
    );
  }

  // De sheet is een extra administratie: lukt het loggen niet, dan staat alles al in de mail.
  try {
    await logToSheet([
      amsterdamNow(),
      tn,
      data.keuze,
      perYear,
      a.total,
      a.mealsPerYear,
      data.startjaar,
      data.termijn,
      data.voornamen,
      data.achternaam,
      data.geboortedatum,
      data.geboorteplaats,
      data.straat,
      data.postcode,
      data.woonplaats,
      data.email,
      data.telefoon,
      data.partnerNaam,
      data.stoptBijWerkloosheid ? "ja" : "nee",
      "wacht op handtekening schenker",
    ]);
  } catch (error) {
    console.error("ANBI-gift: loggen in sheet mislukt", error);
  }

  return Response.json({ ok: true, transactionNumber: tn });
}
