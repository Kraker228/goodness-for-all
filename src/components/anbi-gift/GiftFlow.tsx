"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  FOUNDATION,
  MIN_CUSTOM_AMOUNT,
  ONE_TIME_GIFT_URL,
  PACKAGES,
  PRICE_PER_TWO_MEALS,
  TAX_RATE_LABEL,
  TAX_RATE_LOW_LABEL,
  YEARS,
} from "@/lib/anbi-gift/config";
import {
  amountsFor,
  formatEuro,
  formatEuroCents,
  monthlyAmount,
  packageAmount,
  validateGift,
  yearAmount,
  type GiftChoice,
  type GiftErrors,
  type GiftFormData,
} from "@/lib/anbi-gift/gift";
import {
  fieldError,
  fieldLabel,
  focusRing,
  inputField,
  primaryButton,
} from "@/components/nlmtd/styles";

const sectionTitle =
  "hero-title font-bold text-headline-lg-mobile md:text-[48px] md:leading-tight text-evergreen";

/**
 * Bedragen onderaan een keuzekaart. Elke kaart heeft precies dezelfde opbouw
 * en korte regels die niet afbreken, zodat de streep en het netto-vlak in alle
 * kaarten op dezelfde hoogte staan. Zonder bedrag (eigen bijdrage nog leeg)
 * tonen we dezelfde opbouw met een streepje.
 */
function AmountRows({ perYear }: { perYear: number | null }) {
  const a = perYear !== null ? amountsFor(perYear) : null;
  const show = (value: number | undefined) => (value !== undefined ? formatEuro(value) : "€...");
  const label = "font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant";
  const row = "flex justify-between gap-3 text-on-surface-variant whitespace-nowrap";
  return (
    <dl className="mt-4 border-t-2 border-evergreen/20 pt-4 space-y-2 font-body-md text-body-md">
      {/* Het netto bedrag is wat de gever echt voelt; dat staat voorop. */}
      <div className="flex flex-col bg-sandstone-beige border-l-4 border-harvest-orange -mx-2 px-3 py-3 mb-3">
        <dt className={label}>Kost je netto*</dt>
        <dd className="hero-title font-bold text-[32px] leading-tight text-evergreen whitespace-nowrap">
          ca. {show(a?.netPerYear)}
          <span className="font-body-md text-body-md font-normal"> per jaar</span>
        </dd>
      </div>
      <div className={row}>
        <dt>Je geeft</dt>
        <dd>{show(a?.perYear)} per jaar</dd>
      </div>
      <div className={row}>
        <dt>Looptijd</dt>
        <dd>{YEARS} jaar</dd>
      </div>
      <div className={row}>
        <dt>Samen</dt>
        <dd>{show(a?.total)}</dd>
      </div>
    </dl>
  );
}

function Fieldset({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-2 border-evergreen bg-pure-mist p-gutter md:p-8">
      <legend className="hero-title font-bold text-headline-md text-evergreen px-2 -ml-2">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

const EMPTY: Omit<GiftFormData, "keuze" | "startjaar"> = {
  eigenBedrag: "",
  termijn: "jaar",
  voornamen: "",
  achternaam: "",
  geboortedatum: "",
  geboorteplaats: "",
  straat: "",
  postcode: "",
  woonplaats: "",
  email: "",
  telefoon: "",
  partnerNaam: "",
  stoptBijWerkloosheid: false,
  akkoord: false,
};

/**
 * Keuzekaarten en formulier delen dezelfde state. `between` wordt tussen de
 * kaarten en het formulier getoond (uitleg over wie wat doet).
 */
export default function GiftFlow({
  years,
  between,
  fixed,
  formOnly = false,
  editHref = "#kies",
}: {
  years: number[];
  between?: ReactNode;
  /** Keuze die van buiten komt (bv. het schuifje op /geef); dan tonen we geen kaarten. */
  fixed?: Pick<GiftFormData, "keuze" | "eigenBedrag">;
  formOnly?: boolean;
  editHref?: string;
}) {
  const [form, setForm] = useState<GiftFormData>({ ...EMPTY, keuze: "gezin", startjaar: years[0] });
  const [errors, setErrors] = useState<GiftErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [transactionNumber, setTransactionNumber] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const current: GiftFormData = fixed ? { ...form, ...fixed } : form;

  const perYear = useMemo(
    () => yearAmount(current.keuze, current.eigenBedrag),
    [current.keuze, current.eigenBedrag],
  );
  const customAmount = yearAmount("eigen", form.eigenBedrag);
  const firstYear = form.startjaar === years[0];

  function set<K extends keyof GiftFormData>(key: K, value: GiftFormData[K]) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      // Wie dit jaar start, maakt het jaarbedrag in één keer over.
      if (key === "startjaar" && value === years[0]) next.termijn = "jaar";
      return next;
    });
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function choose(choice: GiftChoice) {
    set("keuze", choice);
    document.getElementById("formulier")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateGift(current, years);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(`gift-${first}`)?.focus();
      return;
    }
    setStatus("sending");
    setServerMessage("");
    try {
      const response = await fetch("/api/anbi-gift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...current, website: honeypot }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        message?: string;
        errors?: GiftErrors;
        transactionNumber?: string;
      };
      if (!response.ok) {
        if (body.errors) setErrors(body.errors);
        setServerMessage(body.message ?? "Er ging iets mis. Probeer het opnieuw.");
        setStatus("error");
        return;
      }
      setTransactionNumber(body.transactionNumber ?? "");
      setStatus("done");
      document.getElementById("formulier")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setServerMessage("Er ging iets mis met de verbinding. Probeer het opnieuw.");
      setStatus("error");
    }
  }

  const errorProps = (key: keyof GiftFormData) =>
    errors[key] ? { "aria-invalid": true as const, "aria-describedby": `gift-${key}-error` } : {};
  const errorText = (key: keyof GiftFormData) =>
    errors[key] ? (
      <p id={`gift-${key}-error`} className={fieldError}>
        {errors[key]}
      </p>
    ) : null;

  const textInput = (
    key: keyof GiftFormData,
    label: string,
    opts: { type?: string; autoComplete?: string; optional?: boolean; className?: string } = {},
  ) => (
    <div className={opts.className}>
      <label htmlFor={`gift-${key}`} className={fieldLabel}>
        {label}
        {opts.optional && <span className="normal-case font-normal opacity-75"> (optioneel)</span>}
      </label>
      <input
        id={`gift-${key}`}
        type={opts.type ?? "text"}
        autoComplete={opts.autoComplete}
        value={form[key] as string}
        onChange={(e) => set(key, e.target.value as never)}
        className={inputField}
        {...errorProps(key)}
      />
      {errorText(key)}
    </div>
  );

  const summary = perYear !== null ? amountsFor(perYear) : null;

  return (
    <>
      {!formOnly && (
        <>
          {/* Stap 1: kies je bijdrage */}
          <section
            id="kies"
            className="scroll-mt-[184px] md:scroll-mt-[124px] bg-surface py-section-gap-lg"
          >
            <div className="max-w-[1200px] mx-auto px-container-margin">
              <h2 className={sectionTitle}>Kies wat je elk jaar mogelijk maakt</h2>
              <p className="mt-3 max-w-3xl font-body-lg text-body-lg text-on-surface-variant">
                Elke {formatEuro(PRICE_PER_TWO_MEALS)} is twee maaltijden. Je verbindt je voor{" "}
                {YEARS} jaar en betaalt per jaar.
              </p>

              <div className="mt-10 grid gap-gutter md:grid-cols-2 xl:grid-cols-4">
                {PACKAGES.map((pkg) => {
                  const selected = form.keuze === pkg.id;
                  return (
                    <article
                      key={pkg.id}
                      className={`flex flex-col border-2 p-6 bg-pure-mist transition-colors ${
                        selected
                          ? "border-harvest-orange ring-4 ring-harvest-orange/30"
                          : "border-evergreen"
                      }`}
                    >
                      <p className="hero-title font-bold text-[56px] leading-none text-harvest-orange">
                        {pkg.meals}
                      </p>
                      <p className="font-label-sm text-label-sm uppercase tracking-widest text-evergreen">
                        maaltijden per jaar
                      </p>
                      <h3 className="hero-title font-bold text-headline-md text-evergreen mt-4">
                        {pkg.title}
                      </h3>
                      <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
                        {pkg.story}
                      </p>
                      <div className="mt-auto">
                        <AmountRows perYear={packageAmount(pkg)} />
                        <button
                          type="button"
                          onClick={() => choose(pkg.id)}
                          aria-pressed={selected}
                          className={`mt-6 w-full ${primaryButton} ${focusRing} ${
                            selected ? "" : "!bg-evergreen !text-sandstone-beige"
                          }`}
                        >
                          {selected ? "Gekozen" : "Kies dit"}
                        </button>
                      </div>
                    </article>
                  );
                })}

                {/* Eigen bedrag */}
                <article
                  className={`flex flex-col border-2 p-6 bg-pure-mist ${
                    form.keuze === "eigen"
                      ? "border-harvest-orange ring-4 ring-harvest-orange/30"
                      : "border-evergreen"
                  }`}
                >
                  <p className="hero-title font-bold text-[56px] leading-none text-harvest-orange">
                    {customAmount !== null ? amountsFor(customAmount).mealsPerYear : "?"}
                  </p>
                  <p className="font-label-sm text-label-sm uppercase tracking-widest text-evergreen">
                    maaltijden per jaar
                  </p>
                  <h3 className="hero-title font-bold text-headline-md text-evergreen mt-4">
                    Je eigen bijdrage
                  </h3>
                  <label
                    htmlFor="gift-eigenBedrag"
                    className="mt-2 block font-body-md text-body-md text-on-surface-variant"
                  >
                    Per jaar, minimaal {formatEuro(MIN_CUSTOM_AMOUNT)}.
                  </label>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="font-bold text-headline-md">€</span>
                    <input
                      id="gift-eigenBedrag"
                      inputMode="numeric"
                      placeholder="450"
                      value={form.eigenBedrag}
                      onChange={(e) => {
                        set("eigenBedrag", e.target.value);
                        set("keuze", "eigen");
                      }}
                      className={inputField}
                      {...errorProps("eigenBedrag")}
                    />
                    <span className="font-body-md whitespace-nowrap">per jaar</span>
                  </div>
                  {errorText("eigenBedrag")}
                  <div className="mt-auto">
                    <AmountRows perYear={customAmount} />
                    <button
                      type="button"
                      onClick={() => choose("eigen")}
                      aria-pressed={form.keuze === "eigen"}
                      className={`mt-6 w-full ${primaryButton} ${focusRing} ${
                        form.keuze === "eigen" ? "" : "!bg-evergreen !text-sandstone-beige"
                      }`}
                    >
                      {form.keuze === "eigen" ? "Gekozen" : "Kies dit"}
                    </button>
                  </div>
                </article>
              </div>

              <p className="mt-6 max-w-3xl font-body-md text-label-sm text-on-surface-variant">
                * Een periodieke gift is volledig aftrekbaar. We rekenen met {TAX_RATE_LABEL}{" "}
                teruggave, het hoogste tarief in 2026; in de eerste schijf is het{" "}
                {TAX_RATE_LOW_LABEL}. Alleen als je aangifte doet. Wij zijn geen belastingadviseur.
              </p>

              {/* Eenmalig geven, zonder overeenkomst */}
              <div className="mt-12 border-2 border-evergreen bg-sandstone-beige p-8 flex flex-col md:flex-row md:items-center gap-6 md:justify-between">
                <div>
                  <h3 className="hero-title font-bold text-headline-md text-evergreen">
                    Liever één keer geven?
                  </h3>
                  <p className="mt-2 font-body-md text-body-md text-on-surface-variant max-w-xl">
                    Dat kan direct, zonder overeenkomst. Ook dan is elke €9 twee maaltijden. Een
                    eenmalige gift is alleen boven een drempel aftrekbaar.
                  </p>
                </div>
                <a
                  href={ONE_TIME_GIFT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`shrink-0 ${primaryButton} ${focusRing} !bg-evergreen !text-sandstone-beige`}
                >
                  Geef eenmalig
                </a>
              </div>
            </div>
          </section>

          {between}
        </>
      )}

      {/* Stap 2: formulier */}
      <section
        id="formulier"
        className="scroll-mt-[184px] md:scroll-mt-[124px] bg-pure-mist border-y-2 border-evergreen py-section-gap-sm md:py-section-gap-lg"
      >
        <div className="max-w-[860px] mx-auto px-container-margin">
          {status === "done" ? (
            <div className="border-2 border-evergreen bg-surface p-gutter md:p-10" role="status">
              <span className="material-symbols-outlined text-harvest-orange text-5xl">
                mark_email_read
              </span>
              <h2 className={`${sectionTitle} mt-2`}>Dank je wel. Check je mail.</h2>
              <p className="mt-4 font-body-lg text-body-lg">
                We hebben je overeenkomst naar <strong>{form.email}</strong> gestuurd.
                {transactionNumber && (
                  <>
                    {" "}
                    Je transactienummer is <strong>{transactionNumber}</strong>.
                  </>
                )}
              </p>
              <ol className="mt-6 space-y-3 font-body-md text-body-md list-decimal pl-5">
                <li>Open de bijlage, vul je burgerservicenummer in en onderteken.</li>
                <li>
                  Beantwoord de mail met de getekende overeenkomst, of mail hem naar{" "}
                  {FOUNDATION.email}.
                </li>
                <li>Onze penningmeester tekent mee. Daarna maak je pas je eerste bijdrage over.</li>
              </ol>
              <p className="mt-6 font-body-md text-body-md text-on-surface-variant">
                Geen mail binnen een kwartier? Kijk in je spam of mail ons op {FOUNDATION.email}.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-8">
              <div>
                <h2 className={sectionTitle}>Leg je gift vast</h2>
                <p className="mt-3 font-body-lg text-body-lg text-on-surface-variant">
                  Hiermee maken we je overeenkomst. Er wordt nog niets afgeschreven.
                </p>
              </div>

              {/* Samenvatting van de keuze */}
              <div className="bg-evergreen text-sandstone-beige p-gutter md:p-6" aria-live="polite">
                <p className="font-label-sm text-label-sm uppercase tracking-widest opacity-80">
                  Jouw keuze
                </p>
                {summary ? (
                  <>
                    <p className="hero-title font-bold text-headline-md mt-1">
                      {summary.mealsPerYear} maaltijden per jaar, {YEARS} jaar lang
                    </p>
                    <p className="mt-2 font-body-md text-body-md">
                      Netto kost het je ca.{" "}
                      <strong className="text-harvest-orange text-body-lg">
                        {formatEuro(summary.netPerYear)} per jaar*
                      </strong>
                      . Je geeft {formatEuro(summary.perYear)} per jaar
                      {form.termijn === "maand" && (
                        <> (ongeveer {formatEuroCents(monthlyAmount(summary.perYear))} per maand)</>
                      )}
                      , samen {formatEuro(summary.total)} in {YEARS} jaar.
                    </p>
                  </>
                ) : (
                  <p className="mt-1 font-body-md text-body-md">
                    Kies hierboven een bijdrage of vul je eigen bedrag in.
                  </p>
                )}
                <p className="mt-2 font-body-md text-label-sm opacity-80">
                  * Bij {TAX_RATE_LABEL} teruggave; in de eerste schijf {TAX_RATE_LOW_LABEL}.
                </p>
                <a
                  href={editHref}
                  className="mt-3 inline-block font-label-sm text-label-sm underline underline-offset-4"
                >
                  Wijzig je keuze
                </a>
              </div>

              <Fieldset title="1. Wanneer en hoe je betaalt">
                <div className="grid gap-6 sm:grid-cols-2 mt-2">
                  <div role="radiogroup" aria-labelledby="gift-startjaar-label">
                    <p id="gift-startjaar-label" className={fieldLabel}>
                      Jaar van je eerste gift
                    </p>
                    {years.map((y, i) => (
                      <label
                        key={y}
                        className="flex items-start gap-3 py-1 cursor-pointer font-body-md"
                      >
                        <input
                          id={i === 0 ? "gift-startjaar" : undefined}
                          type="radio"
                          name="startjaar"
                          checked={form.startjaar === y}
                          onChange={() => set("startjaar", y)}
                          className="mt-1 accent-evergreen w-5 h-5"
                        />
                        <span>
                          {y}
                          {i === 0 && (
                            <span className="block text-label-sm text-on-surface-variant">
                              Telt mee als alles vóór 31 december rond is
                            </span>
                          )}
                        </span>
                      </label>
                    ))}
                    {errorText("startjaar")}
                  </div>
                  <div role="radiogroup" aria-labelledby="gift-termijn-label">
                    <p id="gift-termijn-label" className={fieldLabel}>
                      Je betaalt
                    </p>
                    {(["jaar", "maand"] as const).map((t) => (
                      <label
                        key={t}
                        className={`flex items-start gap-3 py-1 font-body-md ${
                          t === "maand" && firstYear
                            ? "opacity-50 cursor-not-allowed"
                            : "cursor-pointer"
                        }`}
                      >
                        <input
                          id={t === "jaar" ? "gift-termijn" : undefined}
                          type="radio"
                          name="termijn"
                          disabled={t === "maand" && firstYear}
                          checked={form.termijn === t}
                          onChange={() => set("termijn", t)}
                          className="mt-1 accent-evergreen w-5 h-5"
                        />
                        <span>
                          {t === "jaar" ? "Eén keer per jaar" : "Per maand"}
                          {t === "maand" && firstYear && (
                            <span className="block text-label-sm">
                              Kan vanaf {years[1]}. Start je in {years[0]}, dan maak je het
                              jaarbedrag in één keer over.
                            </span>
                          )}
                        </span>
                      </label>
                    ))}
                    {errorText("termijn")}
                  </div>
                </div>
                <p className="mt-4 font-body-md text-label-sm text-on-surface-variant">
                  Je maakt het bedrag zelf over, met je transactienummer als omschrijving.
                </p>
              </Fieldset>

              <Fieldset title="2. Over jou">
                <p className="font-body-md text-label-sm text-on-surface-variant mb-4">
                  De Belastingdienst vraagt deze gegevens. Je burgerservicenummer vul je zelf in op
                  de overeenkomst; dat slaan wij niet op.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {textInput("voornamen", "Voornamen (voluit)", { autoComplete: "given-name" })}
                  {textInput("achternaam", "Achternaam", { autoComplete: "family-name" })}
                  {textInput("geboortedatum", "Geboortedatum", {
                    type: "date",
                    autoComplete: "bday",
                  })}
                  {textInput("geboorteplaats", "Geboorteplaats")}
                  {textInput("straat", "Straat en huisnummer", {
                    autoComplete: "street-address",
                    className: "sm:col-span-2",
                  })}
                  {textInput("postcode", "Postcode", { autoComplete: "postal-code" })}
                  {textInput("woonplaats", "Woonplaats", { autoComplete: "address-level2" })}
                  {textInput("email", "E-mailadres", { type: "email", autoComplete: "email" })}
                  {textInput("telefoon", "Telefoonnummer", {
                    type: "tel",
                    autoComplete: "tel",
                    optional: true,
                  })}
                </div>
              </Fieldset>

              <Fieldset title="3. Afspraken">
                {textInput("partnerNaam", "Naam van je fiscale partner", { optional: true })}
                <p className="mt-1 font-body-md text-label-sm text-on-surface-variant">
                  Getrouwd of geregistreerd partner? Dan tekent je partner mee.
                </p>

                <label className="mt-6 flex items-start gap-3 cursor-pointer font-body-md text-body-md">
                  <input
                    type="checkbox"
                    checked={form.stoptBijWerkloosheid}
                    onChange={(e) => set("stoptBijWerkloosheid", e.target.checked)}
                    className="mt-1 accent-evergreen w-5 h-5 shrink-0"
                  />
                  <span>
                    De gift stopt ook als ik mijn baan verlies of arbeidsongeschikt word.
                    <span className="block text-label-sm text-on-surface-variant">
                      Optioneel. De gift stopt altijd bij overlijden, en als wij geen ANBI meer
                      zijn.
                    </span>
                  </span>
                </label>

                <label className="mt-6 flex items-start gap-3 cursor-pointer font-body-md text-body-md">
                  <input
                    id="gift-akkoord"
                    type="checkbox"
                    checked={form.akkoord}
                    onChange={(e) => set("akkoord", e.target.checked)}
                    className="mt-1 accent-evergreen w-5 h-5 shrink-0"
                    {...errorProps("akkoord")}
                  />
                  <span>
                    Ik begrijp dat ik me met deze overeenkomst voor {YEARS} jaar verbind, en ik kan
                    dit bedrag missen.
                  </span>
                </label>
                {errorText("akkoord")}
              </Fieldset>

              {/* Honeypot, onzichtbaar voor mensen */}
              <div aria-hidden className="absolute -left-[9999px] w-px h-px overflow-hidden">
                <label>
                  Website
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </label>
              </div>

              {status === "error" && serverMessage && (
                <p
                  className="border-2 border-error bg-error-container text-on-error-container p-4 font-body-md"
                  role="alert"
                >
                  {serverMessage}
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className={`${primaryButton} ${focusRing} disabled:opacity-60`}
                >
                  {status === "sending" ? "Bezig met versturen..." : "Stuur mij de overeenkomst"}
                </button>
                <p className="font-body-md text-label-sm text-on-surface-variant">
                  Lees hoe we met je gegevens omgaan in onze{" "}
                  <a href="/privacy" className="underline underline-offset-4">
                    privacyverklaring
                  </a>
                  .
                </p>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
