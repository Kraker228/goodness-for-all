/* eslint-disable @typescript-eslint/no-require-imports */
// Tests voor de rekenlogica van Bestelronde.gs (zonder Google).
// Draaien: node docs/apps-script/bestelronde.test.js
const assert = require("node:assert/strict");
const g = require("./Bestelronde.gs");

const FLAVORS = [
  "Gnocchi al Pesto Rosso",
  "Korean Noodles",
  "Risotto Funghi",
  "Tikka Masala",
  "Thai Green Curry",
  "Falafel Mexican Fusion",
  "Falafel Lebanese Bulgur",
];
const MIX = ["Thai Green Curry", "Tikka Masala", "Korean Noodles", "Falafel Lebanese Bulgur"];

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("✓ " + name);
}

function split(chosenText, boxes, comment) {
  const chosen = g.parseChosenFlavors_(chosenText, FLAVORS, MIX);
  const even = g.evenSplit_(boxes, chosen.flavors);
  const proposal = g.parseComment_(comment, chosen.flavors, FLAVORS, boxes);
  return { chosen, even, proposal };
}

test("gelijke verdeling, rest naar eerst gekozen smaak", () => {
  assert.deepEqual(g.evenSplit_(10, ["A", "B", "C"]), { A: 4, B: 3, C: 3 });
  assert.deepEqual(g.evenSplit_(5, MIX), {
    "Thai Green Curry": 2,
    "Tikka Masala": 1,
    "Korean Noodles": 1,
    "Falafel Lebanese Bulgur": 1,
  });
});

test("Mexican Fiesta valt weg en wordt over de andere smaken verdeeld (Hartjes)", () => {
  const { chosen, even } = split("Korean Noodles, Mexican Fiesta, Thai Green Curry, Tikka Masala", 8);
  assert.deepEqual(chosen.dropped, ["Mexican Fiesta"]);
  assert.deepEqual(even, { "Korean Noodles": 3, "Thai Green Curry": 3, "Tikka Masala": 2 });
});

test("oude formuliernamen worden herkend", () => {
  const { chosen } = split("Gnocchi Al Pesto, Falafel: Lebanese Bulgur, Falafel: Mexican Fusion", 6);
  assert.deepEqual(chosen.flavors, ["Gnocchi al Pesto Rosso", "Falafel Lebanese Bulgur", "Falafel Mexican Fusion"]);
});

test("Mix en leeg = mix-smaken", () => {
  assert.deepEqual(split("Mix", 100).even, {
    "Thai Green Curry": 25,
    "Tikka Masala": 25,
    "Korean Noodles": 25,
    "Falafel Lebanese Bulgur": 25,
  });
  assert.deepEqual(split("", 4).chosen.flavors, MIX);
});

test("opmerking Crooswijk juli: 1 + 1 en de andere 2 per soort", () => {
  const { proposal } = split(
    "Gnocchi Al Pesto, Tikka Masala, Risotto Funghi, Thai Green Curry, Falafel: Mexican Fusion, Falafel: Lebanese Bulgur",
    10,
    "graag 1 doos Falafel: Mexican Fusion en 1 doos Falafel: Lebanese Bulgur. De andere soorten 2 dozen per soort."
  );
  assert.deepEqual(proposal.split, {
    "Gnocchi al Pesto Rosso": 2,
    "Tikka Masala": 2,
    "Risotto Funghi": 2,
    "Thai Green Curry": 2,
    "Falafel Mexican Fusion": 1,
    "Falafel Lebanese Bulgur": 1,
  });
  assert.equal(proposal.adjusted, false);
});

test("opmerking Crooswijk september: 4 Tikka, per 2 van de andere", () => {
  const { proposal } = split(
    "Korean Noodles, Tikka Masala, Falafel: Lebanese Bulgur, Risotto Funghi",
    10,
    "graag, als het kan, 4 dozen Tikka massala en per 2 dozen van andere smakken."
  );
  assert.deepEqual(proposal.split, {
    "Korean Noodles": 2,
    "Tikka Masala": 4,
    "Falafel Lebanese Bulgur": 2,
    "Risotto Funghi": 2,
  });
});

test("opmerking Weena: 2 dozen van alle 4 (gelijk aan gewone verdeling)", () => {
  const r = split("Falafel: Lebanese Bulgur, Gnocchi Al Pesto, Tikka Masala, Korean Noodles", 8, "Liefst 2 dozen van alle 4");
  assert.ok(g.sameSplit_(r.proposal.split, r.even));
});

test("opmerkingen zonder verdeling geven geen voorstel", () => {
  const chosen = ["Tikka Masala", "Korean Noodles"];
  for (const c of [
    "Dank jullie wel",
    "graag een appje vantevoren op 0652356755",
    "Ik heb gisteren met Reinout afgesproken dat we 80 doosjes zouden bestellen.",
    "wij halen op zo als vorige keer",
    "liever geen Tai green curry, de kinderen vinden hem te pittig.",
  ]) {
    assert.equal(g.parseComment_(c, chosen, FLAVORS, 8), null, c);
  }
  assert.equal(g.mentionsFlavor_("liever geen Tai green curry", FLAVORS), true);
});

test("'geen' haalt een gekozen smaak eruit", () => {
  const r = g.parseComment_("liever geen thai green curry", ["Thai Green Curry", "Tikka Masala"], FLAVORS, 6);
  assert.deepEqual(r.split, { "Tikka Masala": 6 });
});

test("voorstel wordt aangevuld tot het aantal dozen", () => {
  const r = g.parseComment_("graag 2 dozen tikka", ["Tikka Masala", "Korean Noodles", "Risotto Funghi"], FLAVORS, 9);
  assert.deepEqual(r.split, { "Tikka Masala": 2, "Korean Noodles": 4, "Risotto Funghi": 3 });
  const over = g.parseComment_("graag 10 dozen tikka en per 2 van de andere", ["Tikka Masala", "Korean Noodles"], FLAVORS, 8);
  assert.equal(Object.values(over.split).reduce((a, b) => a + b, 0), 8);
  assert.equal(over.adjusted, true);
});

test("ronde na 25 november: 5 bestellingen, 132 dozen", () => {
  const orders = [
    ["Korean Noodles, Mexican Fiesta, Thai Green Curry, Tikka Masala", 8],
    ["Mix", 5],
    ["Mix", 100],
    ["Mix", 12],
    ["Tikka Masala, Risotto Funghi", 7],
  ];
  const total = {};
  let boxes = 0;
  for (const [chosen, n] of orders) {
    boxes += n;
    for (const [f, v] of Object.entries(split(chosen, n).even)) total[f] = (total[f] || 0) + v;
  }
  assert.equal(boxes, 132);
  assert.deepEqual(total, {
    "Korean Noodles": 32,
    "Thai Green Curry": 33,
    "Tikka Masala": 35,
    "Falafel Lebanese Bulgur": 29,
    "Risotto Funghi": 3,
  });
  assert.equal(Object.values(total).reduce((a, b) => a + b, 0), 132);
});

test("partijen: andere schrijfwijzen en vast ophalen", () => {
  const parties = g.buildPartyIndex_([
    ["Vadercentrum ADAM (Den Haag)", "Impact", "Jonckbloetplein 24, 2523 AR Den Haag", "", "Adam; vader centrum ADAM"],
    ["Hartjes Bergen op Zoom", "Impact", "", "Ophalen", ""],
    ["Maastoren", "Zakelijk", "Wilhelminakade 1, 3072 AP Rotterdam", "", "Deloitte"],
  ]);
  assert.equal(parties.find("adam").name, "Vadercentrum ADAM (Den Haag)");
  assert.equal(parties.find("Vader centrum ADAM").name, "Vadercentrum ADAM (Den Haag)");
  assert.equal(parties.find("DELOITTE").name, "Maastoren");
  const hartjes = parties.find("Hartjes Bergen op Zoom");
  assert.equal(g.resolveMode_(hartjes, "Levering"), "Ophalen");
  assert.equal(g.resolveAddress_(hartjes, "Ophalen", ""), "Haalt op bij Hotspot Hutspot");
  const adam = parties.find("Adam");
  assert.equal(g.resolveAddress_(adam, g.resolveMode_(adam, "Levering"), ""), "Jonckbloetplein 24, 2523 AR Den Haag");
});

test("tijdstippen lezen en vergelijken", () => {
  const from = g.parseDateTime_("25-11-2026 00:00");
  assert.ok(g.parseDateTime_("2026-11-26 13:11:19") > from);
  assert.ok(g.parseDateTime_("2026-10-28 13:19:59") < from);
  assert.equal(g.parseDateTime_("zelf"), null);
  assert.equal(g.parseDateTime_(""), null);
  assert.equal(g.formatDateTime_(g.parseDateTime_("2026-11-30 23:17:31")), "30-11-2026 23:17:31");
  assert.equal(g.formatShortDate_(g.parseDateTime_("8-12-2026")), "8 dec 2026");
  assert.equal(g.parseDateTime_("31-02-2026"), null);
});

test("dashboard: cumulatief, herverdeling telt mee bij vorige levering (zelfde cijfers als de slide)", () => {
  const totalen = [
    ["30 okt 2025", 0, 288],
    ["18 dec 2025", 0, 600],
    ["9 mrt 2026", 144, 0],
    ["20 apr 2026", 2992, 0],
    ["9 jun 2026", 1888, 0],
    ["20 jul 2026", 1856, 48],
    ["28 sep 2026", 1640, 72],
    ["2 nov 2026", 2480, 104],
    ["Herverdeling", -72, 72],
  ].map(([label, impact, commercial]) => ({ label, impact, commercial }));
  const points = g.cumulativePoints_(totalen);
  assert.deepEqual(
    points.map((p) => p.cumImpact),
    [0, 0, 144, 3136, 5024, 6880, 8520, 10928]
  );
  assert.deepEqual(
    points.map((p) => p.cumCommercial),
    [288, 888, 888, 888, 888, 936, 1008, 1184]
  );
  assert.equal(points.length, 8);
});

test("mail aan Lazy: leverdatum, tijd, totalen", () => {
  const mail = g.buildLazyEmail_(
    [
      { flavor: "Tikka Masala", boxes: 35 },
      { flavor: "Thai Green Curry", boxes: 33 },
    ],
    68,
    g.parseDateTime_("8-12-2026"),
    "10.00 – 12.00",
    "Hotspot Hutspot, Brugwachter 8, Rotterdam",
    "GFA-261202"
  );
  assert.match(mail.text, /dinsdag 8 december 2026 tussen 10\.00 – 12\.00/);
  assert.match(mail.text, /35 × Tikka Masala/);
  assert.match(mail.text, /Totaal: 68 dozen/);
  assert.match(mail.subject, /GFA-261202/);
});

test("al verwerkte ronde herkennen", () => {
  assert.deepEqual(
    g.parseProcessed_("Bestelronde 02-12-2026 – verwerkt op 02-12-2026 10:32:58 (levering 08-12-2026, GFA-261202)"),
    { dateText: "08-12-2026", ref: "GFA-261202" }
  );
  assert.equal(g.parseProcessed_("Bestelronde 02-12-2026"), null);
});

test("wijzigingstekst: verschil per smaak en nieuwe totale bestelling", () => {
  const first = g.buildLazyEmail_(
    [
      { flavor: "Tikka Masala", boxes: 77 },
      { flavor: "Thai Green Curry", boxes: 33 },
      { flavor: "Risotto Funghi", boxes: 3 },
    ],
    113,
    g.parseDateTime_("8-12-2026"),
    "10.00 – 12.00",
    "Hotspot Hutspot",
    "GFA-261202"
  );
  const before = g.parseOrderedFromMailText_(first.text);
  assert.deepEqual(before, { "Tikka Masala": 77, "Thai Green Curry": 33, "Risotto Funghi": 3 });
  assert.equal(g.parseDeliveryTime_(first.text), "10.00 – 12.00");

  const lines = [
    { flavor: "Tikka Masala", boxes: 79 },
    { flavor: "Thai Green Curry", boxes: 33 },
    { flavor: "Korean Noodles", boxes: 4 },
  ];
  const amend = g.buildLazyAmendment_(before, lines, g.parseDateTime_("8-12-2026"), "10.00 – 12.00", "Hotspot Hutspot", "GFA-261202");
  assert.match(amend.subject, /Wijziging.*GFA-261202/);
  assert.match(amend.text, /\+2 × Tikka Masala/);
  assert.match(amend.text, /\+4 × Korean Noodles/);
  assert.match(amend.text, /−3 × Risotto Funghi/);
  assert.doesNotMatch(amend.text, /× Thai Green Curry\n.*Totaal: \+/);
  assert.match(amend.text, /Totaal: \+3 dozen/);
  assert.match(amend.text, /Totaal: 116 dozen \(was 113\)/);
  assert.match(amend.text, /blijft dinsdag 8 december 2026 tussen 10\.00 – 12\.00/);
  // Een tweede wijziging leest de nieuwe totale bestelling, niet de verschillen.
  assert.deepEqual(g.parseOrderedFromMailText_(amend.text), { "Tikka Masala": 79, "Thai Green Curry": 33, "Korean Noodles": 4 });
  assert.equal(g.parseDeliveryTime_(amend.text), "10.00 – 12.00");
  const same = g.buildLazyAmendment_(g.parseOrderedFromMailText_(amend.text), lines, g.parseDateTime_("8-12-2026"), "10.00 – 12.00", "", "GFA-261202");
  assert.equal(same.noChange, true);
});

test("Overzicht: formules twee kolommen opschuiven, Totalen naar de nieuwe regel", () => {
  assert.equal(g.shiftFormula_("=SUM(S7:S24)", 2, 14), "=SUM(U7:U24)");
  assert.equal(g.shiftFormula_("=Totalen!E13-S36", 2, 14), "=Totalen!E14-U36");
  assert.equal(g.shiftFormula_("=S25+T25", 2, 14), "=U25+V25");
  assert.equal(g.shiftFormula_("=$B7+S7", 2, 14), "=$B7+U7");
  assert.equal(g.shiftFormula_('=IF(S7>0,"A1",LOG10(S8))', 2, 14), '=IF(U7>0,"A1",LOG10(U8))');
  assert.equal(g.shiftFormula_("='8 dec 2026'!D40+Z5", 2, 14), "='8 dec 2026'!D40+AB5");
});

test("verdeellijst Hotspot Hutspot: volgorde, kolommen per smaak, totalen en controles", () => {
  const o = (org, mode, boxes, split, extra = {}) => ({ org, mode, boxes, split, addr: "adres " + org, contact: "", comment: "", note: "", ...extra });
  const orders = [
    o("Hartjes", "Ophalen", 8, { "Korean Noodles": 3, "Tikka Masala": 2, "Thai Green Curry": 3 }, {
      note: "Niet meer leverbaar: Mexican Fiesta (verdeeld over de andere smaken). Nieuw of gewijzigd.",
    }),
    o("Hotspot Hutspot", "Blijft", 10, { "Tikka Masala": 10 }),
    o("Crooswijk", "Levering", 7, { "Risotto Funghi": 3, "Tikka Masala": 4 }, { contact: "Olga, 0612345678" }),
  ];
  const lines = [
    { flavor: "Korean Noodles", boxes: 3 },
    { flavor: "Risotto Funghi", boxes: 3 },
    { flavor: "Tikka Masala", boxes: 16 },
    { flavor: "Thai Green Curry", boxes: 3 },
  ];
  const g2 = g.buildDistributionGrid_(orders, lines, {
    deliveryDate: g.parseDateTime_("8-12-2026"),
    deliveryTime: "10.00 – 12.00",
    ref: "GFA-261202",
    address: "Hotspot Hutspot, Brugwachter 8",
    mealsPerBox: 8,
  });
  const header = g2.grid[g2.headerRow - 1];
  assert.deepEqual(header.slice(0, 10), ["Partij", "Ophalen / levering", "Adres", "Contact", "Dozen", "Maaltijden", "Korean Noodles", "Risotto Funghi", "Tikka Masala", "Thai Green Curry"]);
  assert.deepEqual(header.slice(10), ["Controle", "Opmerking", "Afgevinkt"]);
  const data = g2.grid.slice(g2.first - 1, g2.last);
  assert.deepEqual(data.map((r) => r[0]), ["Crooswijk", "Hartjes", "Hotspot Hutspot"]);
  assert.deepEqual(data[0].slice(3, 10), ["Olga, 0612345678", 7, "=E5*8", "", 3, 4, ""]);
  assert.equal(data[1][11], "Niet meer leverbaar: Mexican Fiesta (verdeeld over de andere smaken).");
  assert.equal(data[0][10], '=IF(SUM(G5:J5)=E5,"✓","✗ "&SUM(G5:J5))');
  assert.equal(g2.grid[g2.totalRow - 1][4], "=SUM(E5:E7)");
  assert.deepEqual(g2.grid[g2.lazyRow - 1].slice(4, 10), [25, "", 3, 3, 16, 3]);
  assert.equal(g2.grid[g2.checkRow - 1][8], '=IF(I8=I9,"✓","✗")');
  assert.match(g2.grid[0][0], /dinsdag 8 december 2026 \(10\.00 – 12\.00\)/);
  const modes = g2.grid.slice(g2.perModeRow).map((r) => r[0]);
  assert.deepEqual(modes, ["Levering", "Ophalen", "Blijft"]);
  assert.ok(g2.grid.every((r) => r.length === g2.width));
});

test("verdeellijst: kleuren per regel", () => {
  const rows = ["Levering", "Levering", "Reinout brengt", "Ophalen", "Ophalen", "Blijft"].map((mode) => ({ mode }));
  assert.deepEqual(g.distributionRowColors_(rows), ["#D9F2D9", "#D6E9F8", "#D9F2D9", "#FFFF66", "#FFFF66", "#F8C8DC"]);
});

test("kolomletters", () => {
  assert.equal(g.columnLetter_(1), "A");
  assert.equal(g.columnLetter_(22), "V");
  assert.equal(g.columnLetter_(27), "AA");
});

console.log("\n" + passed + " tests geslaagd");
