/**
 * Goodness for All – bestelronde Lazy.
 *
 * Voegt in de bestelsheet een menu "🍲 Goodness for All" toe met drie stappen:
 *
 *   1. Bestellingen ophalen  → nieuw tabblad "Ronde <datum>" met alle formulier-
 *                              bestellingen na het laatst verwerkte moment, plus
 *                              lege regels voor eigen (handmatige) bestellingen.
 *   2. Smaken verdelen       → verdeelt per besteller de dozen over de smaken
 *                              (document 1). Opmerkingen met een eigen verdeling
 *                              worden automatisch toegepast, na een checkvraag.
 *   3. Lazy-mail + overzicht → controleert de totalen, maakt de tekst voor de
 *                              mail aan Lazy om te kopiëren (document 2) en zet
 *                              de levering in het overzicht + dashboard (document 3).
 *
 * Instellingen staan in het tabblad "Instellingen", organisaties in "Partijen".
 * Zie BESTELRONDE.md voor installatie en gebruik.
 */

// ─── Vaste indeling van een ronde-tabblad ─────────────────────────────────────

var ROUND_PREFIX = "Ronde ";
var HEADER_ROW = 5;
var FIRST_DATA_ROW = 6;
var MANUAL_ROWS = 15;
var COL = {
  SRC: 1, // Bron
  TS: 2, // Ingediend op
  ORG: 3, // Organisatie
  CAT: 4, // Categorie
  BOX: 5, // Dozen
  MODE: 6, // Ophalen / levering
  ADDR: 7, // Adres
  CHOSEN: 8, // Gekozen smaken
  COMMENT: 9, // Opmerking
  CONTACT: 10, // Contact
  CHECK: 11, // Controle
  FLAV: 12, // eerste smaakkolom
};
var MODES = ["Ophalen", "Levering", "Blijft", "Reinout brengt"];
var PICKUP_LOCATION = "Hotspot Hutspot";
var COLORS = { header: "#F2EAD8", check: "#FFF3C4", error: "#F8D7DA", ok: "#DCEFE3" };
var MONTHS_SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
var MONTHS_LONG = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
var WEEKDAYS = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];

// Andere schrijfwijzen van smaken (alles in kleine letters, zonder leestekens).
var FLAVOR_ALIASES = {
  "Gnocchi al Pesto Rosso": ["gnocchi al pesto rosso", "gnocchi al pesto", "gnocchi", "pesto"],
  "Korean Noodles": ["korean noodles", "korean", "noodles"],
  "Risotto Funghi": ["risotto funghi", "risotto", "funghi"],
  "Tikka Masala": ["tikka masala", "tikka massala", "tikka", "masala", "massala"],
  "Thai Green Curry": ["thai green curry", "tai green curry", "thai green", "green curry", "thai", "tai"],
  "Falafel Mexican Fusion": ["falafel mexican fusion", "mexican fusion", "fusion"],
  "Falafel Lebanese Bulgur": ["falafel lebanese bulgur", "lebanese bulgur", "libanese bulgur", "lebanese", "libanese", "bulgur"],
};
// Smaken die niet meer besteld kunnen worden: worden overgeslagen.
var DISCONTINUED_ALIASES = ["mexican fiesta", "fiesta"];

// ─── Menu ─────────────────────────────────────────────────────────────────────

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("🍲 Goodness for All")
    .addItem("1. Bestellingen ophalen (nieuwe ronde)", "stap1BestellingenOphalen")
    .addItem("2. Smaken verdelen", "stap2SmakenVerdelen")
    .addItem("3. Lazy-mail maken + overzicht bijwerken", "stap3Afronden")
    .addSeparator()
    .addItem("Dashboard bijwerken", "dashboardBijwerken")
    .addItem("Uitleg", "toonUitleg")
    .addToUi();
}

function toonUitleg() {
  SpreadsheetApp.getUi().alert(
    "Bestelronde Lazy",
    "1. Bestellingen ophalen: kies vanaf welk moment. Er komt een tabblad 'Ronde <datum>'.\n" +
      "   Vul daarna in de lege regels je eigen bestellingen in (organisatie, dozen, ophalen/levering, smaken of 'Mix', eventueel adres).\n\n" +
      "2. Smaken verdelen: de dozen worden over de smaken verdeeld. Bij een opmerking met een eigen verdeling krijg je een checkvraag.\n" +
      "   Je kunt de aantallen daarna nog met de hand aanpassen; de kolom Controle laat zien of alles klopt.\n\n" +
      "3. Lazy-mail + overzicht: na de controle van de totalen krijg je de tekst voor de mail aan Lazy om te kopiëren,\n" +
      "   een los Excel-bestand met de verdeling en een nieuw leveringstabblad + dashboard in het overzicht.\n\n" +
      "Instellingen (mix-smaken, afleveradres, link naar het overzicht) staan in het tabblad 'Instellingen'.\n" +
      "Nieuwe organisaties voeg je toe in het tabblad 'Partijen'.",
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

// ─── Stap 1: bestellingen ophalen ─────────────────────────────────────────────

function stap1BestellingenOphalen() {
  var ui = SpreadsheetApp.getUi();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var settings = readSettings_(ss);
  var parties = readParties_(ss);

  var last = parseDateTime_(settings.get("Laatst verwerkt tot"));
  var lastText = last ? formatDateTime_(last) : "";
  var answer = ui.prompt(
    "Bestellingen ophalen",
    "Vanaf welk moment wil je de bestellingen ophalen? (dd-mm-jjjj of dd-mm-jjjj uu:mm)\n\n" +
      (lastText ? "Laat leeg voor: na " + lastText + " (laatst verwerkt)." : "Bijvoorbeeld: 25-11-2026"),
    ui.ButtonSet.OK_CANCEL
  );
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  var from = answer.getResponseText().trim() ? parseDateTime_(answer.getResponseText()) : last;
  if (!from) {
    ui.alert("Dit tijdstip begrijp ik niet. Gebruik bijvoorbeeld 25-11-2026 of 25-11-2026 14:30.");
    return;
  }

  var formSheet = ss.getSheetByName(settings.get("Formulier-tabblad") || "Sheet1");
  if (!formSheet) {
    ui.alert("Het formuliertabblad '" + settings.get("Formulier-tabblad") + "' bestaat niet. Pas dit aan in Instellingen.");
    return;
  }
  var orders = readFormOrders_(formSheet, from);

  var flavors = settings.list("Smaken die Lazy levert");
  var sheet = ss.insertSheet(uniqueSheetName_(ss, ROUND_PREFIX + formatDate_(new Date())), ss.getNumSheets());
  var nFlav = flavors.length;
  var noteCol = COL.FLAV + nFlav;

  sheet.getRange(1, 1).setValue("Bestelronde " + formatDate_(new Date())).setFontSize(14).setFontWeight("bold");
  sheet
    .getRange(2, 1)
    .setValue(
      orders.length +
        " formulierbestelling(en) na " +
        formatDateTime_(from) +
        ". Voeg eigen bestellingen toe in de lege regels (organisatie, dozen, ophalen/levering, smaken of 'Mix', eventueel adres)."
    );
  sheet.getRange(3, 1).setValue("Daarna: menu 🍲 Goodness for All → 2. Smaken verdelen.").setFontStyle("italic");

  var header = ["Bron", "Ingediend op", "Organisatie", "Categorie", "Dozen", "Ophalen / levering", "Adres", "Gekozen smaken", "Opmerking", "Contact", "Controle"]
    .concat(flavors)
    .concat(["Notitie"]);
  sheet
    .getRange(HEADER_ROW, 1, 1, header.length)
    .setValues([header])
    .setFontWeight("bold")
    .setBackground(COLORS.header)
    .setWrap(true)
    .setVerticalAlignment("top");

  var rows = orders.map(function (o) {
    var party = parties.find(o.org);
    var name = party ? party.name : o.org;
    var mode = resolveMode_(party, o.mode);
    var row = [
      "Formulier",
      o.tsText,
      name,
      party ? party.category : "",
      o.boxes,
      mode,
      resolveAddress_(party, mode, ""),
      o.chosen,
      o.comment,
      o.contact,
      "",
    ];
    for (var i = 0; i < nFlav; i++) row.push("");
    row.push(party ? "" : "Onbekende organisatie: voeg toe aan tabblad Partijen of kies de juiste naam.");
    return row;
  });
  for (var m = 0; m < MANUAL_ROWS; m++) {
    var empty = ["Handmatig"];
    for (var j = 1; j < header.length; j++) empty.push("");
    rows.push(empty);
  }
  sheet.getRange(FIRST_DATA_ROW, 1, rows.length, header.length).setValues(rows);
  sheet.getRange(FIRST_DATA_ROW, COL.TS, rows.length, 1).setNumberFormat("@");
  orders.forEach(function (o, i) {
    if (!parties.find(o.org)) sheet.getRange(FIRST_DATA_ROW + i, COL.ORG).setBackground(COLORS.error);
  });

  var dataRange = function (col) {
    return sheet.getRange(FIRST_DATA_ROW, col, rows.length, 1);
  };
  dataRange(COL.ORG).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(parties.names(), true).setAllowInvalid(true).build()
  );
  dataRange(COL.MODE).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(MODES, true).setAllowInvalid(true).build()
  );
  sheet.getRange(HEADER_ROW, COL.CHOSEN).setNote("Schrijf 'Mix', of smaken gescheiden door komma's. Leeg = Mix.");
  sheet.getRange(HEADER_ROW, COL.ADDR).setNote("Leeg = adres uit tabblad Partijen (of 'Haalt op bij Hotspot Hutspot' bij ophalen).");
  sheet.getRange(FIRST_DATA_ROW + orders.length, 1, MANUAL_ROWS, header.length).setBackground("#FAFAF7");

  sheet.setFrozenRows(HEADER_ROW);
  sheet.setColumnWidth(COL.ORG, 260);
  sheet.setColumnWidth(COL.ADDR, 230);
  sheet.setColumnWidth(COL.CHOSEN, 260);
  sheet.setColumnWidth(COL.COMMENT, 260);
  sheet.setColumnWidth(COL.CONTACT, 170);
  for (var f = 0; f < nFlav; f++) sheet.setColumnWidth(COL.FLAV + f, 90);
  sheet.setColumnWidth(noteCol, 320);
  sheet.activate();

  ss.toast(orders.length + " bestelling(en) opgehaald. Vul eventueel eigen bestellingen aan en kies dan stap 2.", "Klaar", 8);
}

/** Leest het formuliertabblad: alle rijen met een geldig tijdstip ná `from`. */
function readFormOrders_(sheet, from) {
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var head = values[0].map(function (h) {
    return String(h).trim();
  });
  var idx = function (name) {
    return head.indexOf(name);
  };
  var c = {
    ts: idx("ingediend_op"),
    org: idx("vraag_1_organisatie"),
    boxes: idx("vraag_2_aantal_doosjes"),
    mode: idx("vraag_3_4_bevestiging_type"),
    choice: idx("vraag_5_keuze_type"),
    flavors: idx("vraag_6_smaken"),
    comment: idx("vraag_7_opmerkingen"),
    first: idx("vraag_8_voornaam"),
    lastName: idx("vraag_8_achternaam"),
    phone: idx("vraag_8_telefoon"),
  };
  var cell = function (row, i) {
    return i >= 0 && row[i] !== undefined && row[i] !== null ? String(row[i]).trim() : "";
  };
  var out = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var ts = parseDateTime_(row[c.ts]);
    if (!ts || ts.getTime() <= from.getTime()) continue;
    var choice = cell(row, c.choice).toLowerCase();
    var modeRaw = cell(row, c.mode).toLowerCase();
    var contact = [cell(row, c.first), cell(row, c.lastName)].join(" ").trim();
    if (cell(row, c.phone)) contact += (contact ? ", " : "") + cell(row, c.phone);
    out.push({
      ts: ts,
      tsText: formatDateTime_(ts),
      org: cell(row, c.org),
      boxes: Number(cell(row, c.boxes)) || cell(row, c.boxes),
      mode: modeRaw.indexOf("ophaal") === 0 ? "Ophalen" : modeRaw.indexOf("lever") === 0 ? "Levering" : "",
      chosen: choice === "mix" || !cell(row, c.flavors) ? "Mix" : cell(row, c.flavors),
      comment: cell(row, c.comment),
      contact: contact,
    });
  }
  return out;
}

// ─── Stap 2: smaken verdelen ──────────────────────────────────────────────────

function stap2SmakenVerdelen() {
  var ui = SpreadsheetApp.getUi();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getRoundSheet_(ss);
  if (!sheet) return;
  var settings = readSettings_(ss);
  var parties = readParties_(ss);
  var round = readRound_(sheet);
  var flavors = round.flavors;
  var mixFlavors = settings.list("Mix-smaken").map(function (f) {
    return canonicalFlavor_(f, flavors) || f;
  });

  if (!round.orders.length) {
    ui.alert("Er staan geen bestellingen in dit tabblad (organisatie + dozen).");
    return;
  }

  // Oude totaalregel(s) weghalen; die zetten we straks opnieuw neer.
  for (var t = round.totalRows.length - 1; t >= 0; t--) sheet.deleteRow(round.totalRows[t]);
  round = readRound_(sheet);

  var noteCol = COL.FLAV + flavors.length;
  var applied = 0;
  round.orders.forEach(function (o) {
    var notes = [];
    var party = parties.find(o.org);
    if (party) {
      o.org = party.name;
      if (!o.cat) o.cat = party.category;
    } else {
      notes.push("Onbekende organisatie: voeg toe aan Partijen.");
    }
    o.mode = o.mode || resolveMode_(party, "");
    if (party && party.fixedMode && o.mode !== party.fixedMode) o.mode = party.fixedMode;
    if (!o.addr) o.addr = resolveAddress_(party, o.mode, "");

    var boxes = Number(o.boxes);
    var rowRange = sheet.getRange(o.row, 1, 1, noteCol);
    rowRange.setBackground(o.src === "Handmatig" ? "#FAFAF7" : null);
    if (!(boxes > 0) || Math.round(boxes) !== boxes) {
      notes.push("Aantal dozen ongeldig.");
      writeRow_(sheet, o, flavors, {}, notes);
      sheet.getRange(o.row, COL.BOX).setBackground(COLORS.error);
      return;
    }

    var chosen = parseChosenFlavors_(o.chosen, flavors, mixFlavors);
    if (chosen.dropped.length) notes.push("Niet meer leverbaar: " + chosen.dropped.join(", ") + " (verdeeld over de andere smaken).");
    if (chosen.unknown.length) notes.push("Onbekende smaak: " + chosen.unknown.join(", ") + ".");
    var split = evenSplit_(boxes, chosen.flavors);

    var proposal = parseComment_(o.comment, chosen.flavors, flavors, boxes);
    if (proposal && !sameSplit_(proposal.split, split)) {
      var answer = ui.alert(
        "Checkvraag: " + o.org + " (" + boxes + " dozen)",
        "Opmerking van de besteller:\n“" +
          o.comment +
          "”\n\nVoorstel op basis van deze opmerking:\n" +
          describeSplit_(proposal.split, flavors) +
          (proposal.adjusted ? "\n(aangevuld/afgerond zodat het optelt tot " + boxes + " dozen)" : "") +
          "\n\nZonder opmerking zou het zijn:\n" +
          describeSplit_(split, flavors) +
          "\n\nVoorstel gebruiken? (Nee = gelijke verdeling)",
        ui.ButtonSet.YES_NO
      );
      if (answer === ui.Button.YES) {
        split = proposal.split;
        notes.push("Verdeling volgens opmerking (door jou goedgekeurd).");
        applied++;
      } else {
        notes.push("Opmerking niet toegepast: gelijke verdeling. Pas eventueel met de hand aan.");
        sheet.getRange(o.row, COL.COMMENT).setBackground(COLORS.check);
      }
    } else if (!proposal && mentionsFlavor_(o.comment, flavors)) {
      notes.push("Opmerking noemt een smaak: controleer de verdeling.");
      sheet.getRange(o.row, COL.COMMENT).setBackground(COLORS.check);
    }
    writeRow_(sheet, o, flavors, split, notes);
  });

  // Controleformules en totaalregel.
  var lastRow = round.lastRow;
  var flavFirst = columnLetter_(COL.FLAV);
  var flavLast = columnLetter_(COL.FLAV + flavors.length - 1);
  round.orders.forEach(function (o) {
    var r = o.row;
    sheet
      .getRange(r, COL.CHECK)
      .setFormula('=IF(SUM(' + flavFirst + r + ":" + flavLast + r + ")=E" + r + ',"✓","Let op: "&SUM(' + flavFirst + r + ":" + flavLast + r + ')&" i.p.v. "&E' + r + ")");
  });
  var totalRow = lastRow + 2;
  var totals = ["Totaal", "", "", "", "=SUM(E" + FIRST_DATA_ROW + ":E" + lastRow + ")", "", "", "", "", ""];
  totals.push('=IF(SUM(' + flavFirst + totalRow + ":" + flavLast + totalRow + ")=E" + totalRow + ',"✓","Let op: "&SUM(' + flavFirst + totalRow + ":" + flavLast + totalRow + ')&" i.p.v. "&E' + totalRow + ")");
  for (var f = 0; f < flavors.length; f++) {
    var L = columnLetter_(COL.FLAV + f);
    totals.push("=SUM(" + L + FIRST_DATA_ROW + ":" + L + lastRow + ")");
  }
  setMixed_(sheet.getRange(totalRow, 1), [totals]);
  sheet.getRange(totalRow, 1, 1, noteCol).setFontWeight("bold").setBackground(COLORS.header);

  var checkRange = sheet.getRange(FIRST_DATA_ROW, COL.CHECK, totalRow - FIRST_DATA_ROW + 1, 1);
  sheet.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("✓").setBackground(COLORS.ok).setRanges([checkRange]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextStartsWith("Let op").setBackground(COLORS.error).setRanges([checkRange]).build(),
  ]);
  sheet.getRange(3, 1).setValue("Verdeeld. Pas aantallen eventueel aan (kolom Controle moet overal ✓ zijn) en kies dan stap 3.");

  ss.toast("Smaken verdeeld" + (applied ? " (" + applied + " opmerking(en) toegepast)" : "") + ". Controleer en kies dan stap 3.", "Klaar", 8);
}

function writeRow_(sheet, o, flavors, split, notes) {
  sheet.getRange(o.row, COL.ORG, 1, 1).setValue(o.org);
  sheet.getRange(o.row, COL.CAT, 1, 1).setValue(o.cat || "");
  sheet.getRange(o.row, COL.MODE, 1, 2).setValues([[o.mode || "", o.addr || ""]]);
  var vals = flavors.map(function (f) {
    return split[f] ? split[f] : "";
  });
  sheet.getRange(o.row, COL.FLAV, 1, flavors.length).setValues([vals]);
  sheet.getRange(o.row, COL.FLAV + flavors.length).setValue(notes.join(" "));
}

// ─── Stap 3: Lazy-mail, Excel en overzicht ────────────────────────────────────

function stap3Afronden() {
  var ui = SpreadsheetApp.getUi();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getRoundSheet_(ss);
  if (!sheet) return;
  var settings = readSettings_(ss);
  var parties = readParties_(ss);
  var round = readRound_(sheet);
  var flavors = round.flavors;

  if (String(sheet.getRange(1, 1).getValue()).indexOf("verwerkt") >= 0) {
    var again = ui.alert("Deze ronde is al verwerkt", "Nog een keer verwerken maakt een tweede leveringstabblad in het overzicht. Doorgaan?", ui.ButtonSet.YES_NO);
    if (again !== ui.Button.YES) return;
  }

  // Controles: per regel en in totaal.
  var problems = [];
  var totalBoxes = 0;
  var perFlavor = {};
  flavors.forEach(function (f) {
    perFlavor[f] = 0;
  });
  round.orders.forEach(function (o) {
    var boxes = Number(o.boxes);
    var sum = 0;
    flavors.forEach(function (f) {
      sum += o.split[f] || 0;
      perFlavor[f] += o.split[f] || 0;
    });
    if (!(boxes > 0)) problems.push("Rij " + o.row + " (" + o.org + "): aantal dozen ontbreekt.");
    else if (sum !== boxes) problems.push("Rij " + o.row + " (" + o.org + "): smaken tellen op tot " + sum + " in plaats van " + boxes + ".");
    if (!parties.find(o.org)) problems.push("Rij " + o.row + ": '" + o.org + "' staat niet in Partijen.");
    totalBoxes += boxes || 0;
  });
  var mailTotal = flavors.reduce(function (s, f) {
    return s + perFlavor[f];
  }, 0);
  if (!round.orders.length) problems.push("Er staan geen bestellingen in dit tabblad.");
  if (mailTotal !== totalBoxes) problems.push("Totaal smaken (" + mailTotal + ") is niet gelijk aan totaal dozen (" + totalBoxes + ").");
  if (problems.length) {
    ui.alert("Eerst corrigeren", problems.join("\n") + "\n\nTip: draai stap 2 opnieuw of pas de aantallen met de hand aan.", ui.ButtonSet.OK);
    return;
  }

  // Leverdatum en -tijd.
  var dateAnswer = ui.prompt("Gewenste leverdatum", "Op welke datum moet Lazy leveren? (dd-mm-jjjj)", ui.ButtonSet.OK_CANCEL);
  if (dateAnswer.getSelectedButton() !== ui.Button.OK) return;
  var deliveryDate = parseDateTime_(dateAnswer.getResponseText());
  if (!deliveryDate) {
    ui.alert("Deze datum begrijp ik niet. Gebruik bijvoorbeeld 8-12-2026.");
    return;
  }
  var defaultTime = settings.get("Standaard levertijd") || "10.00 – 12.00";
  var timeAnswer = ui.prompt("Levertijd", "Tussen welke tijden? Laat leeg voor: " + defaultTime, ui.ButtonSet.OK_CANCEL);
  if (timeAnswer.getSelectedButton() !== ui.Button.OK) return;
  var deliveryTime = timeAnswer.getResponseText().trim() || defaultTime;

  var ref = (settings.get("Referentie-voorvoegsel") || "GFA-") + formatRefDate_(new Date());
  var lines = flavors
    .filter(function (f) {
      return perFlavor[f] > 0;
    })
    .map(function (f) {
      return { flavor: f, boxes: perFlavor[f] };
    });

  // Document 2: tekst voor de mail aan Lazy (om te kopiëren), ook bewaard in het ronde-tabblad.
  var mail = buildLazyEmail_(lines, totalBoxes, deliveryDate, deliveryTime, settings.get("Afleveradres"), ref);
  var mailText = "Onderwerp: " + mail.subject + "\n\n" + mail.text;
  writeMailTextToRound_(sheet, mailText);

  // Document 1 als los Excel-bestand.
  var label = formatDate_(deliveryDate);
  var exportUrl = exportRoundAsFile_(sheet, "Goodness for All – verdeling levering " + label);

  // Document 3: overzicht + dashboard.
  var overviewMsg = "";
  var overviewLink = settings.get("Overzicht-spreadsheet");
  if (overviewLink) {
    var overview = openSpreadsheet_(overviewLink);
    var tabName = writeToOverview_(overview, {
      deliveryDate: deliveryDate,
      ref: ref,
      lines: lines,
      orders: round.orders,
      parties: parties,
      roundName: sheet.getName(),
      settings: settings,
      bestelsheetUrl: ss.getUrl(),
    });
    buildDashboard_(overview);
    overviewMsg = "✓ Overzicht: tabblad '" + tabName + "', Totalen, Overzicht en Dashboard bijgewerkt.\n   " + overview.getUrl();
  } else {
    overviewMsg = "! Overzicht niet bijgewerkt: vul in Instellingen de link naar het overzicht in en kies dan opnieuw stap 3 (of werk het met de hand bij).";
  }

  // Laatst verwerkte moment onthouden.
  var newest = null;
  round.orders.forEach(function (o) {
    if (o.src !== "Formulier") return;
    var d = parseDateTime_(o.ts);
    if (d && (!newest || d.getTime() > newest.getTime())) newest = d;
  });
  if (newest) settings.set("Laatst verwerkt tot", formatDateTime_(newest));

  sheet.getRange(1, 1).setValue("Bestelronde " + sheet.getName().replace(ROUND_PREFIX, "") + " – verwerkt op " + formatDateTime_(new Date()) + " (levering " + label + ", " + ref + ")");
  sheet.getRange(3, 1).setValue("Verwerkt: de tekst voor Lazy staat onderaan dit tabblad, de levering staat in het overzicht.");

  showDoneDialog_({
    check: "Controle: " + totalBoxes + " dozen in de verdeling = " + mailTotal + " dozen in de tekst voor Lazy ✓",
    mailText: mailText,
    exportUrl: exportUrl,
    overviewMsg: overviewMsg,
    nextMsg: newest ? "Volgende keer worden bestellingen ná " + formatDateTime_(newest) + " opgehaald." : "",
  });
}

/** Zet de mailtekst onderaan het ronde-tabblad (bij opnieuw draaien: op dezelfde plek). */
function writeMailTextToRound_(sheet, text) {
  var label = "Tekst voor Lazy (kopiëren en in je e-mail plakken):";
  var colA = sheet.getRange(1, 1, Math.max(sheet.getLastRow(), 1), 1).getValues();
  var row = 0;
  for (var i = 0; i < colA.length; i++) if (String(colA[i][0]) === label) row = i + 1;
  if (!row) row = sheet.getLastRow() + 3;
  sheet.getRange(row, 1).setValue(label).setFontWeight("bold");
  var cell = sheet.getRange(row + 1, 1, 1, COL.COMMENT);
  cell.breakApart();
  cell.merge();
  sheet.getRange(row + 1, 1).setNumberFormat("@").setValue(text).setWrap(true).setVerticalAlignment("top");
  sheet.setRowHeight(row + 1, 21 * (text.split("\n").length + 1));
}

/** Eindscherm met de mailtekst in een kopieerbaar vak. */
function showDoneDialog_(d) {
  var overview = escapeHtml_(d.overviewMsg)
    .replace(/(https:\/\/\S+)/, '<a href="$1" target="_blank">openen</a>')
    .replace(/\n/g, "<br>");
  var html = [
    '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.45">',
    "<p><b>" + escapeHtml_(d.check) + "</b></p>",
    "<p><b>Tekst voor Lazy</b> (staat ook onderaan het ronde-tabblad):</p>",
    '<textarea id="t" style="width:100%;height:300px;font-family:Arial,sans-serif;font-size:13px">' + escapeHtml_(d.mailText) + "</textarea>",
    '<p><button id="b" style="padding:6px 14px">Kopieer tekst</button> <span id="m" style="color:#2D4A3E"></span></p>',
    '<p>✓ Verdeling als Excel: <a href="' + escapeHtml_(d.exportUrl) + '" target="_blank">downloaden</a></p>',
    "<p>" + overview + "</p>",
    d.nextMsg ? "<p>" + escapeHtml_(d.nextMsg) + "</p>" : "",
    "</div>",
    "<script>",
    "document.getElementById('b').onclick = function () {",
    "  var t = document.getElementById('t'); t.focus(); t.select();",
    "  var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}",
    "  document.getElementById('m').textContent = ok ? 'Gekopieerd ✓ Plak het in je e-mail.' : 'Tekst is geselecteerd: druk op Ctrl+C (of Cmd+C).';",
    "};",
    "</script>",
  ].join("\n");
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(720).setHeight(640), "Klaar");
}

function buildLazyEmail_(lines, total, deliveryDate, deliveryTime, address, ref) {
  var dateLong = WEEKDAYS[deliveryDate.getDay()] + " " + deliveryDate.getDate() + " " + MONTHS_LONG[deliveryDate.getMonth()] + " " + deliveryDate.getFullYear();
  var subject = "Bestelling Goodness for All – levering " + formatDate_(deliveryDate) + " (" + ref + ")";
  var text =
    "Beste team van Lazy,\n\n" +
    "Graag bestellen wij het volgende, met als gewenste levering " + dateLong + " tussen " + deliveryTime + ":\n\n" +
    lines
      .map(function (l) {
        return "  " + l.boxes + " × " + l.flavor;
      })
      .join("\n") +
    "\n  ----------------\n  Totaal: " + total + " dozen\n\n" +
    (address ? "Afleveradres: " + address + "\n" : "") +
    "Referentie: " + ref + "\n\n" +
    "Willen jullie de bestelling en levering bevestigen?\n\n" +
    "Met vriendelijke groet,\n\nGoodness for All";
  var rowsHtml = lines
    .map(function (l) {
      return '<tr><td style="padding:2px 16px 2px 0">' + escapeHtml_(l.flavor) + '</td><td style="text-align:right">' + l.boxes + "</td></tr>";
    })
    .join("");
  var html =
    "<p>Beste team van Lazy,</p>" +
    "<p>Graag bestellen wij het volgende, met als gewenste levering <b>" + escapeHtml_(dateLong) + " tussen " + escapeHtml_(deliveryTime) + "</b>:</p>" +
    '<table style="border-collapse:collapse">' +
    '<tr><th style="text-align:left;padding:2px 16px 2px 0">Smaak</th><th style="text-align:right">Dozen</th></tr>' +
    rowsHtml +
    '<tr><td style="padding:4px 16px 2px 0;border-top:1px solid #999"><b>Totaal</b></td><td style="text-align:right;border-top:1px solid #999"><b>' + total + "</b></td></tr>" +
    "</table>" +
    (address ? "<p>Afleveradres: " + escapeHtml_(address) + "<br>" : "<p>") +
    "Referentie: " + escapeHtml_(ref) + "</p>" +
    "<p>Willen jullie de bestelling en levering bevestigen?</p>" +
    "<p>Met vriendelijke groet,<br><br>Goodness for All</p>";
  return { subject: subject, text: text, html: html };
}

/** Zet het ronde-tabblad als los bestand in Drive en geeft een Excel-downloadlink terug. */
function exportRoundAsFile_(sheet, title) {
  var file = SpreadsheetApp.create(title);
  var copy = sheet.copyTo(file).setName("Verdeling");
  file.deleteSheet(file.getSheets()[0]);
  // Formules omzetten naar waarden, zodat het bestand op zichzelf staat.
  var range = copy.getDataRange();
  range.setValues(range.getValues());
  return "https://docs.google.com/spreadsheets/d/" + file.getId() + "/export?format=xlsx";
}

// ─── Overzichtsbestand bijwerken ──────────────────────────────────────────────

function writeToOverview_(ss, data) {
  var name = uniqueSheetName_(ss, formatShortDate_(data.deliveryDate));
  ensureOverviewParties_(ss, data.orders, data.parties);

  // Partijen samenvoegen (één regel per organisatie), grootste eerst.
  var byOrg = {};
  var order = [];
  data.orders.forEach(function (o) {
    if (!byOrg[o.org]) {
      byOrg[o.org] = { name: o.org, boxes: 0, modes: [] };
      order.push(o.org);
    }
    byOrg[o.org].boxes += Number(o.boxes);
    if (o.mode && byOrg[o.org].modes.indexOf(o.mode) < 0) byOrg[o.org].modes.push(o.mode);
  });
  var partyRows = order
    .map(function (k) {
      return byOrg[k];
    })
    .sort(function (a, b) {
      return b.boxes - a.boxes;
    });

  var pos = createDeliveryTab_(ss, name, data, partyRows);
  var totalenRow = addTotalenRow_(ss, name, pos);
  addOverzichtColumns_(ss, name, pos, totalenRow, partyRows, data.parties);
  SpreadsheetApp.flush();
  return name;
}

/** Voegt organisaties die nog niet in Partijen (overzicht) staan onderaan toe. */
function ensureOverviewParties_(ss, orders, parties) {
  var sheet = ss.getSheetByName("Partijen");
  if (!sheet) throw new Error("Tabblad 'Partijen' ontbreekt in het overzicht.");
  var names = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().map(function (r) {
    return String(r[0]).trim();
  });
  var added = {};
  orders.forEach(function (o) {
    if (names.indexOf(o.org) >= 0 || added[o.org]) return;
    var p = parties.find(o.org);
    sheet.appendRow([o.org, p ? p.category : "Nog toe te wijzen", p && p.address ? p.address : "Toegevoegd door bestelronde"]);
    added[o.org] = true;
  });
}

function createDeliveryTab_(ss, name, data, partyRows) {
  var partijen = ss.getSheetByName("Partijen");
  var index = partijen ? partijen.getIndex() - 1 : ss.getNumSheets();
  var sh = ss.insertSheet(name, index);
  var price = Number(data.settings.get("Prijs per doos (excl. btw)")) || 16;
  var vals = [];
  var put = function (r, c, v) {
    sh.getRange(r, c).setValue(v);
  };
  var formula = function (r, c, f) {
    sh.getRange(r, c).setFormula(f);
  };

  put(1, 1, "Levering " + data.deliveryDate.getDate() + " " + MONTHS_LONG[data.deliveryDate.getMonth()] + " " + data.deliveryDate.getFullYear());
  var info = [
    ["Leverdatum", formatDate_(data.deliveryDate)],
    ["Factuur", "Nog niet ontvangen"],
    ["Ordernummer Lazy", ""],
    ["Referentie", data.ref],
    ["Afleveradres", data.settings.get("Afleveradres") || "Hotspot Hutspot, Brugwachter 8, 3034 KD Rotterdam"],
    ["Bron verdeling", "Bestelsheet, tabblad '" + data.roundName + "'"],
  ];
  sh.getRange(3, 1, info.length, 2).setValues(info).setNumberFormat("@");

  put(10, 1, "1. Bestelling, factuur en levering (in dozen)");
  sh.getRange(11, 1, 1, 7).setValues([["Smaak", "Besteld", "Gefactureerd", "Geleverd (verdeellijst)", "Prijs per doos", "Bedrag excl. btw", "Notitie"]]);
  var r = 12;
  data.lines.forEach(function (l, i) {
    vals = [l.flavor, l.boxes, l.boxes, l.boxes, price];
    sh.getRange(r, 1, 1, 5).setValues([vals]);
    formula(r, 6, "=C" + r + "*E" + r);
    if (i === 0) put(r, 7, "Voorlopig: gefactureerd en geleverd = besteld, prijs = standaardprijs. Bijwerken na de factuur.");
    r++;
  });
  var flavorFirst = 12;
  var flavorLast = r - 1;
  put(r, 1, "Transportkosten");
  put(r, 6, 0);
  var transportRow = r;
  r++;
  var totRow = r;
  setMixed_(sh.getRange(totRow, 1), [[
    "Totaal",
    "=SUM(B" + flavorFirst + ":B" + flavorLast + ")",
    "=SUM(C" + flavorFirst + ":C" + flavorLast + ")",
    "=SUM(D" + flavorFirst + ":D" + flavorLast + ")",
    "",
    "=SUM(F" + flavorFirst + ":F" + transportRow + ")",
    "Excl. btw (9% maaltijden, 21% transport)",
  ]]);

  var s2 = totRow + 3;
  put(s2, 1, "2. Verdeling over partijen");
  sh.getRange(s2 + 1, 1, 1, 5).setValues([["Partij", "Categorie", "Dozen", "Maaltijden", "Notitie"]]);
  var p0 = s2 + 2;
  partyRows.forEach(function (p, i) {
    var row = p0 + i;
    sh.getRange(row, 1, 1, 5).setValues([[p.name, "", p.boxes, "", p.modes.join(", ")]]);
    formula(row, 2, '=IFERROR(INDEX(Partijen!$B:$B,MATCH(A' + row + ',Partijen!$A:$A,0)),"Nog toe te wijzen")');
    formula(row, 4, "=C" + row + "*Partijen!$B$3");
  });
  var p1 = p0 + partyRows.length - 1;
  var pt = p1 + 1;
  setMixed_(sh.getRange(pt, 1), [["Totaal verdeeld", "", "=SUM(C" + p0 + ":C" + p1 + ")", "=SUM(D" + p0 + ":D" + p1 + ")"]]);

  var s3 = pt + 2;
  put(s3, 1, "3. Samenvatting");
  sh.getRange(s3 + 1, 3, 1, 2).setValues([["Dozen", "Maaltijden"]]);
  var cat = function (label) {
    return '=SUMIF($B$' + p0 + ":$B$" + p1 + ',"' + label + '",$C$' + p0 + ":$C$" + p1 + ")";
  };
  var summary = [
    ["Impact-partijen", "", cat("Impact"), "=C" + (s3 + 2) + "*Partijen!$B$3"],
    ["Zakelijke klanten", "", cat("Zakelijk"), "=C" + (s3 + 3) + "*Partijen!$B$3"],
    ["Nog toe te wijzen", "", cat("Nog toe te wijzen"), "=C" + (s3 + 4) + "*Partijen!$B$3"],
    ["Geleverd door Lazy (verdeellijst = kolom D tabel 1)", "", "=D" + totRow, "=C" + (s3 + 5) + "*Partijen!$B$3"],
    ["Controle: geleverd − verdeeld (moet 0 zijn)", "", "=C" + (s3 + 5) + "-C" + pt, ""],
    ["Verschil gefactureerd − geleverd (dozen)", "", "=C" + totRow + "-D" + totRow, ""],
  ];
  setMixed_(sh.getRange(s3 + 2, 1), summary);

  // Opmaak in de stijl van de bestaande leveringstabbladen.
  sh.getRange(1, 1).setFontSize(14).setFontWeight("bold");
  [10, s2, s3].forEach(function (row) {
    sh.getRange(row, 1).setFontWeight("bold").setFontSize(12);
  });
  [11, s2 + 1, s3 + 1].forEach(function (row) {
    sh.getRange(row, 1, 1, 7).setFontWeight("bold").setBackground(COLORS.header);
  });
  [totRow, pt].forEach(function (row) {
    sh.getRange(row, 1, 1, 7).setFontWeight("bold");
  });
  sh.getRange(flavorFirst, 5, totRow - flavorFirst + 1, 2).setNumberFormat("€ #,##0.00");
  sh.getRange(3, 1, info.length, 1).setFontWeight("bold");
  sh.setColumnWidth(1, 330);
  sh.setColumnWidths(2, 5, 120);
  sh.setColumnWidth(7, 420);

  return {
    flavorFirst: flavorFirst,
    flavorLast: flavorLast,
    totRow: totRow,
    partyFirst: p0,
    partyLast: p1,
    impactRow: s3 + 2,
    zakRow: s3 + 3,
    nogRow: s3 + 4,
  };
}

/** Voegt in Totalen een regel toe vóór 'Totaal' en werkt de totaalformules bij. */
function addTotalenRow_(ss, name, pos) {
  var sh = ss.getSheetByName("Totalen");
  if (!sh) throw new Error("Tabblad 'Totalen' ontbreekt in het overzicht.");
  var colA = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(function (r) {
    return String(r[0]).trim();
  });
  var headerRow = colA.indexOf("Levering") + 1;
  var totalRow = colA.indexOf("Totaal") + 1;
  if (!headerRow || !totalRow) throw new Error("Kan 'Levering' of 'Totaal' niet vinden in Totalen.");
  sh.insertRowBefore(totalRow);
  var r = totalRow;
  totalRow++;
  var t = quoteSheet_(name);
  var range = function (col, a, b) {
    return t + "!$" + col + "$" + a + ":$" + col + "$" + b;
  };
  setMixed_(sh.getRange(r, 1), [[
    name,
    "=SUMIF(Facturen!$F:$F,A" + r + ",Facturen!$G:$G)",
    "=SUMIF(" + range("C", pos.flavorFirst, pos.flavorLast) + ",0," + range("D", pos.flavorFirst, pos.flavorLast) + ")",
    "=" + t + "!D" + pos.totRow,
    "=D" + r + "*Partijen!$B$3",
    "=" + t + "!D" + pos.impactRow,
    "=" + t + "!D" + pos.zakRow,
    "=" + t + "!D" + pos.nogRow,
    "=SUMIF(Facturen!$F:$F,A" + r + ",Facturen!$H:$H)",
    "=SUMIF(Facturen!$F:$F,A" + r + ",Facturen!$I:$I)",
  ]]);
  sh.getRange(r - 1, 1, 1, 10).copyFormatToRange(sh, 1, 10, r, r);
  var totals = ["Totaal"];
  for (var c = 2; c <= 10; c++) {
    var L = columnLetter_(c);
    totals.push("=SUM(" + L + (headerRow + 1) + ":" + L + (totalRow - 1) + ")");
  }
  setMixed_(sh.getRange(totalRow, 1), [totals]);
  return r;
}

/** Voegt in Overzicht twee kolommen (Commercieel / Impact) toe voor de nieuwe levering. */
function addOverzichtColumns_(ss, name, pos, totalenRow, partyRows, parties) {
  var sh = ss.getSheetByName("Overzicht");
  if (!sh) throw new Error("Tabblad 'Overzicht' ontbreekt in het overzicht.");
  var lastRow = sh.getLastRow();
  var colA = function () {
    return sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(function (r) {
      return String(r[0]).trim();
    });
  };

  // 1. Nieuwe organisaties als regel toevoegen in het juiste blok.
  partyRows.forEach(function (p) {
    var names = colA();
    if (names.indexOf(p.name) >= 0) return;
    var party = parties.find(p.name);
    var zakelijk = party && party.category === "Zakelijk";
    var subRow = indexOfPrefix_(names, zakelijk ? "Subtotaal zakelijk" : "Subtotaal impact") + 1;
    if (!subRow) return;
    sh.insertRowBefore(subRow);
    var lastCol = sh.getLastColumn();
    var above = sh.getRange(subRow - 1, 2, 1, lastCol - 1).getFormulasR1C1();
    sh.getRange(subRow, 2, 1, lastCol - 1).setFormulasR1C1(above);
    sh.getRange(subRow, 1).setValue(p.name);
    sh.getRange(subRow - 1, 1, 1, lastCol).copyFormatToRange(sh, 1, lastCol, subRow, subRow);
    fixSubtotalRow_(sh, subRow + 1, lastCol);
  });

  // 2. Twee kolommen achteraan toevoegen.
  lastRow = sh.getLastRow();
  var lastCol = sh.getLastColumn();
  sh.insertColumnsAfter(lastCol, 2);
  var c1 = lastCol + 1;
  var c2 = lastCol + 2;
  sh.getRange(1, lastCol - 1, lastRow, 2).copyFormatToRange(sh, c1, c2, 1, lastRow);
  var names = colA();
  var headerRow = names.indexOf("Partij") + 1;
  sh.getRange(headerRow, c1).setNumberFormat("@").setValue(name);
  sh.getRange(headerRow + 1, c1, 1, 2).setValues([["Commercieel", "Impact"]]);

  var prev = sh.getRange(1, lastCol - 1, lastRow, 2).getFormulasR1C1();
  var t = quoteSheet_(name);
  var rng = function (col) {
    return t + "!$" + col + "$" + pos.partyFirst + ":$" + col + "$" + pos.partyLast;
  };
  var lastLetter = columnLetter_(c2);
  for (var r = headerRow + 2; r <= lastRow; r++) {
    var f1 = prev[r - 1][0];
    var f2 = prev[r - 1][1];
    if (!f1 && !f2) continue;
    if (f1.indexOf("SUMIFS(") >= 0) {
      var base = "=SUMIFS(" + rng("D") + "," + rng("A") + ",$A" + r + "," + rng("B") + ',"';
      sh.getRange(r, c1, 1, 2).setFormulas([[base + 'Zakelijk")', base + 'Impact")']]);
      var bf = sh.getRange(r, 2).getFormula();
      if (/^=SUM\(C\d+:[A-Z]+\d+\)$/.test(bf)) sh.getRange(r, 2).setFormula("=SUM(C" + r + ":" + lastLetter + r + ")");
    } else {
      // Subtotalen, totaal en controle: zelfde formule als de vorige levering, één kolom verder.
      var fixTotalen = function (f) {
        return f.replace(/Totalen!R\d+C(\d+)/g, function (m, col) {
          return "Totalen!R" + totalenRow + "C" + col;
        });
      };
      sh.getRange(r, c1, 1, 2).setFormulasR1C1([[fixTotalen(f1), fixTotalen(f2)]]);
    }
  }
}

function fixSubtotalRow_(sh, subRow, lastCol) {
  var names = sh.getRange(1, 1, subRow, 1).getValues().map(function (r) {
    return String(r[0]).trim();
  });
  // Blokkop = eerste regel boven het subtotaal zonder formule in kolom B.
  var first = subRow - 1;
  while (first > 1 && sh.getRange(first - 1, 2).getFormula().indexOf("=SUM(C") === 0) first--;
  if (!names[first - 1]) return;
  var formulas = [];
  for (var c = 2; c <= lastCol; c++) {
    var L = columnLetter_(c);
    formulas.push(sh.getRange(subRow, c).getFormula() ? "=SUM(" + L + first + ":" + L + (subRow - 1) + ")" : "");
  }
  sh.getRange(subRow, 2, 1, lastCol - 1).setFormulas([formulas]);
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

function dashboardBijwerken() {
  var settings = readSettings_(SpreadsheetApp.getActiveSpreadsheet());
  var link = settings.get("Overzicht-spreadsheet");
  if (!link) {
    SpreadsheetApp.getUi().alert("Vul eerst in Instellingen de link naar het overzicht in.");
    return;
  }
  var ss = openSpreadsheet_(link);
  buildDashboard_(ss);
  SpreadsheetApp.getActiveSpreadsheet().toast("Dashboard bijgewerkt: " + ss.getUrl(), "Klaar", 8);
}

function buildDashboard_(ss) {
  SpreadsheetApp.flush();
  var tot = ss.getSheetByName("Totalen");
  var values = tot.getDataRange().getValues();
  var colA = values.map(function (r) {
    return String(r[0]).trim();
  });
  var headerRow = colA.indexOf("Levering");
  var totalRow = colA.indexOf("Totaal");
  var rows = [];
  for (var i = headerRow + 1; i < totalRow; i++) {
    rows.push({ label: colA[i], impact: Number(values[i][5]) || 0, commercial: Number(values[i][6]) || 0, meals: Number(values[i][4]) || 0 });
  }
  var points = cumulativePoints_(rows);
  if (!points.length) return;
  var last = points[points.length - 1];
  var total = last.cumImpact + last.cumCommercial;

  var sh = ss.getSheetByName("Dashboard") || ss.insertSheet("Dashboard", 0);
  sh.getCharts().forEach(function (c) {
    sh.removeChart(c);
  });
  sh.clear();
  sh.setHiddenGridlines(true);

  sh.getRange("A1").setValue("Goodness for All · LAZY-maaltijden " + points[0].label + " t/m " + last.label).setFontColor("#5E6B63");
  sh.getRange("A2")
    .setValue("Van " + formatNumber_(points[0].cumImpact + points[0].cumCommercial) + " naar " + formatNumber_(total) + " geleverde maaltijden")
    .setFontSize(22)
    .setFontWeight("bold")
    .setFontColor("#1F2E28");
  sh.getRange("A3").setValue("Cumulatief aantal maaltijden per levering, 1 doos = 8 maaltijden. Bron: tabblad Totalen. Bijgewerkt " + formatDateTime_(new Date()) + ".").setFontColor("#5E6B63");

  var kpi = [
    ["Maaltijden geleverd", "Impact", "Commercieel", "Leveringen"],
    [total, last.cumImpact, last.cumCommercial, points.length],
    ["", pct_(last.cumImpact, total) + " van totaal", pct_(last.cumCommercial, total) + " van totaal", ""],
  ];
  sh.getRange(5, 1, 3, 4).setValues(kpi);
  sh.getRange(5, 1, 1, 4).setFontColor("#5E6B63");
  sh.getRange(6, 1, 1, 4).setFontSize(20).setFontWeight("bold").setNumberFormat("#,##0");
  sh.getRange(6, 1).setFontColor("#1F2E28");
  sh.getRange(6, 2).setFontColor("#2D4A3E");
  sh.getRange(6, 3).setFontColor("#B4531A");
  sh.getRange(7, 1, 1, 4).setFontColor("#5E6B63");

  var tableTop = 9;
  var table = [["Levering", "Impact (deze levering)", "Commercieel (deze levering)", "Impact cumulatief", "Commercieel cumulatief", "Totaal cumulatief"]];
  points.forEach(function (p) {
    table.push([p.label, p.impact, p.commercial, p.cumImpact, p.cumCommercial, p.cumImpact + p.cumCommercial]);
  });
  sh.getRange(tableTop, 1, table.length, 1).setNumberFormat("@");
  sh.getRange(tableTop, 1, table.length, 6).setValues(table);
  sh.getRange(tableTop, 1, 1, 6).setFontWeight("bold").setBackground(COLORS.header).setWrap(true);
  sh.getRange(tableTop + 1, 2, points.length, 5).setNumberFormat("#,##0");

  // Maaltijden per partij (uit tabblad Overzicht).
  var ov = ss.getSheetByName("Overzicht");
  var ovVals = ov.getDataRange().getValues();
  var ovForm = ov.getRange(1, 2, ovVals.length, 1).getFormulas();
  var perParty = [];
  var block = "";
  for (var r = 0; r < ovVals.length; r++) {
    var a = String(ovVals[r][0]).trim();
    if (a === "Impact-partijen") block = "Impact";
    if (a === "Zakelijke klanten") block = "Commercieel";
    if (a && ovForm[r][0].indexOf("=SUM(C") === 0 && Number(ovVals[r][1]) > 0) perParty.push([a, block, Number(ovVals[r][1])]);
  }
  perParty.sort(function (x, y) {
    return y[2] - x[2];
  });
  sh.getRange(tableTop, 8, 1, 3).setValues([["Partij", "Soort", "Maaltijden t/m nu"]]).setFontWeight("bold").setBackground(COLORS.header);
  if (perParty.length) {
    sh.getRange(tableTop + 1, 8, perParty.length, 3).setValues(perParty);
    sh.getRange(tableTop + 1, 10, perParty.length, 1).setNumberFormat("#,##0");
  }

  var end = tableTop + points.length;
  var chart = sh
    .newChart()
    .setChartType(Charts.ChartType.LINE)
    .addRange(sh.getRange(tableTop, 1, points.length + 1, 1))
    .addRange(sh.getRange(tableTop, 4, points.length + 1, 2))
    .setMergeStrategy(Charts.ChartMergeStrategy.MERGE_COLUMNS)
    .setNumHeaders(1)
    .setOption("title", "Cumulatief geleverde maaltijden")
    .setOption("colors", ["#2D4A3E", "#E8732A"])
    .setOption("lineWidth", 4)
    .setOption("pointSize", 8)
    .setOption("legend", { position: "top" })
    .setOption("width", 900)
    .setOption("height", 420)
    .setPosition(end + 3, 1, 0, 0)
    .build();
  sh.insertChart(chart);

  sh.setColumnWidth(1, 200);
  sh.setColumnWidths(2, 5, 150);
  sh.setColumnWidth(7, 30);
  sh.setColumnWidth(8, 300);
  sh.setColumnWidths(9, 2, 140);
}

/** Telt per levering op. Regels die geen levering zijn (bijv. 'Herverdeling') tellen mee bij de vorige levering. */
function cumulativePoints_(rows) {
  var points = [];
  var cumI = 0;
  var cumC = 0;
  rows.forEach(function (row) {
    var isDelivery = /^\d{1,2} [a-z]{3} \d{4}$/i.test(row.label);
    cumI += row.impact;
    cumC += row.commercial;
    if (isDelivery || !points.length) {
      points.push({ label: row.label, impact: row.impact, commercial: row.commercial, cumImpact: cumI, cumCommercial: cumC });
    } else {
      var p = points[points.length - 1];
      p.impact += row.impact;
      p.commercial += row.commercial;
      p.cumImpact = cumI;
      p.cumCommercial = cumC;
    }
  });
  return points;
}

// ─── Lezen van instellingen, partijen en rondes ───────────────────────────────

function readSettings_(ss) {
  var sheet = ss.getSheetByName("Instellingen");
  if (!sheet)
    throw new Error(
      "Tabblad 'Instellingen' ontbreekt in '" + ss.getName() + "'. Dit script hoort in de bestelsheet " +
        "('2 Nov Bestellingen buurthuizen'): open die en kies daar Extensies → Apps Script."
    );
  var values = sheet.getDataRange().getValues();
  var map = {};
  var rowOf = {};
  values.forEach(function (r, i) {
    var key = String(r[0]).trim();
    if (key) {
      map[key] = r[1];
      rowOf[key] = i + 1;
    }
  });
  return {
    get: function (key) {
      var v = map[key];
      if (v instanceof Date) return v;
      return v === undefined || v === null ? "" : String(v).trim();
    },
    list: function (key) {
      return String(map[key] || "")
        .split(/[,;\n]/)
        .map(function (s) {
          return s.trim();
        })
        .filter(String);
    },
    set: function (key, value) {
      var row = rowOf[key];
      if (!row) {
        sheet.appendRow([key, value]);
        row = sheet.getLastRow();
        rowOf[key] = row;
      }
      sheet.getRange(row, 2).setNumberFormat("@").setValue(value);
      map[key] = value;
    },
  };
}

function readParties_(ss) {
  var sheet = ss.getSheetByName("Partijen");
  if (!sheet) throw new Error("Tabblad 'Partijen' ontbreekt.");
  return buildPartyIndex_(sheet.getDataRange().getValues().slice(1));
}

/** rows: [naam, categorie, adres, vast ophalen/levering, andere schrijfwijzen] */
function buildPartyIndex_(rows) {
  var list = [];
  var index = {};
  rows.forEach(function (r) {
    var name = String(r[0] || "").trim();
    if (!name) return;
    var p = {
      name: name,
      category: String(r[1] || "").trim(),
      address: String(r[2] || "").trim(),
      fixedMode: String(r[3] || "").trim(),
    };
    list.push(p);
    index[normalize_(name)] = p;
    String(r[4] || "")
      .split(";")
      .map(function (s) {
        return normalize_(s);
      })
      .filter(String)
      .forEach(function (alias) {
        if (!index[alias]) index[alias] = p;
      });
  });
  return {
    find: function (name) {
      return index[normalize_(name)] || null;
    },
    names: function () {
      return list.map(function (p) {
        return p.name;
      });
    },
    all: list,
  };
}

function resolveMode_(party, formMode) {
  if (party && party.fixedMode) return party.fixedMode;
  return formMode || "";
}

function resolveAddress_(party, mode, current) {
  if (current) return current;
  if (mode === "Ophalen") return "Haalt op bij " + PICKUP_LOCATION;
  if (mode === "Blijft") return "Blijft bij " + PICKUP_LOCATION;
  return party && party.address ? party.address : "";
}

function getRoundSheet_(ss) {
  var active = ss.getActiveSheet();
  if (active.getName().indexOf(ROUND_PREFIX) === 0) return active;
  var rounds = ss.getSheets().filter(function (s) {
    return s.getName().indexOf(ROUND_PREFIX) === 0;
  });
  if (!rounds.length) {
    SpreadsheetApp.getUi().alert("Er is nog geen ronde-tabblad. Kies eerst stap 1.");
    return null;
  }
  var latest = rounds[rounds.length - 1];
  var ui = SpreadsheetApp.getUi();
  var ok = ui.alert("Welke ronde?", "Je staat niet in een ronde-tabblad. De laatste ronde '" + latest.getName() + "' gebruiken?", ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return null;
  latest.activate();
  return latest;
}

function readRound_(sheet) {
  var lastRow = Math.max(sheet.getLastRow(), HEADER_ROW);
  var lastCol = sheet.getLastColumn();
  var header = sheet.getRange(HEADER_ROW, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h).trim();
  });
  var flavors = [];
  for (var c = COL.FLAV - 1; c < header.length && header[c] && header[c] !== "Notitie"; c++) flavors.push(header[c]);
  var orders = [];
  var totalRows = [];
  var dataLast = HEADER_ROW;
  if (lastRow >= FIRST_DATA_ROW) {
    var values = sheet.getRange(FIRST_DATA_ROW, 1, lastRow - FIRST_DATA_ROW + 1, lastCol).getValues();
    var boxFormulas = sheet.getRange(FIRST_DATA_ROW, COL.BOX, lastRow - FIRST_DATA_ROW + 1, 1).getFormulas();
    values.forEach(function (v, i) {
      var row = FIRST_DATA_ROW + i;
      var isTotal = String(v[0]).trim() === "Totaal" || (!String(v[COL.ORG - 1]).trim() && boxFormulas[i][0].indexOf("=SUM(") === 0);
      if (isTotal) {
        totalRows.push(row);
        return;
      }
      var org = String(v[COL.ORG - 1]).trim();
      var boxes = v[COL.BOX - 1];
      if (!org && (boxes === "" || boxes === null)) return;
      var split = {};
      flavors.forEach(function (f, k) {
        split[f] = Number(v[COL.FLAV - 1 + k]) || 0;
      });
      orders.push({
        row: row,
        src: String(v[COL.SRC - 1]).trim() || "Handmatig",
        ts: v[COL.TS - 1],
        org: org,
        cat: String(v[COL.CAT - 1]).trim(),
        boxes: boxes === "" ? "" : Number(boxes),
        mode: String(v[COL.MODE - 1]).trim(),
        addr: String(v[COL.ADDR - 1]).trim(),
        chosen: String(v[COL.CHOSEN - 1]).trim(),
        comment: String(v[COL.COMMENT - 1]).trim(),
        split: split,
      });
      dataLast = row;
    });
  }
  return { orders: orders, flavors: flavors, totalRows: totalRows, lastRow: dataLast };
}

// ─── Verdelen en opmerkingen lezen (geen Google-functies: ook testbaar) ───────

function normalize_(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function flavorAliasList_(flavors) {
  var list = [];
  flavors.forEach(function (f) {
    var aliases = (FLAVOR_ALIASES[f] || []).concat([normalize_(f)]);
    aliases.forEach(function (a) {
      list.push({ alias: normalize_(a), flavor: f });
    });
  });
  DISCONTINUED_ALIASES.forEach(function (a) {
    list.push({ alias: a, flavor: null });
  });
  list.sort(function (x, y) {
    return y.alias.length - x.alias.length;
  });
  return list;
}

/** Zoekt smaken in een tekst. Geeft [{flavor|null, index}] terug, in volgorde van voorkomen. */
function findFlavorsInText_(text, flavors) {
  var norm = " " + normalize_(text) + " ";
  var taken = [];
  var found = [];
  flavorAliasList_(flavors).forEach(function (a) {
    var needle = " " + a.alias + " ";
    var from = 0;
    var at;
    while ((at = norm.indexOf(needle, from)) >= 0) {
      var start = at + 1;
      var end = start + a.alias.length;
      var overlap = taken.some(function (t) {
        return start < t[1] && end > t[0];
      });
      if (!overlap) {
        taken.push([start, end]);
        found.push({ flavor: a.flavor, index: start, alias: a.alias });
      }
      from = at + 1;
    }
  });
  found.sort(function (x, y) {
    return x.index - y.index;
  });
  return found;
}

function canonicalFlavor_(text, flavors) {
  var hits = findFlavorsInText_(text, flavors);
  return hits.length && hits[0].flavor ? hits[0].flavor : null;
}

/** "Mix" of een lijst smaken → {flavors, dropped, unknown}. Leeg of alles vervallen = mix. */
function parseChosenFlavors_(text, flavors, mixFlavors) {
  var raw = String(text || "").trim();
  if (!raw || normalize_(raw) === "mix") return { flavors: mixFlavors.slice(), dropped: [], unknown: [] };
  var chosen = [];
  var dropped = [];
  var unknown = [];
  raw.split(/[,;\n]/).forEach(function (part) {
    var p = part.trim();
    if (!p) return;
    var hits = findFlavorsInText_(p, flavors);
    if (!hits.length) {
      unknown.push(p);
      return;
    }
    var hit = hits[0];
    if (!hit.flavor) dropped.push(p);
    else if (chosen.indexOf(hit.flavor) < 0) chosen.push(hit.flavor);
  });
  if (!chosen.length) chosen = mixFlavors.slice();
  return { flavors: chosen, dropped: dropped, unknown: unknown };
}

/** Verdeelt n dozen zo gelijk mogelijk; de rest gaat naar de eerst gekozen smaken. */
function evenSplit_(n, list) {
  var out = {};
  if (!list.length) return out;
  var base = Math.floor(n / list.length);
  var rest = n - base * list.length;
  list.forEach(function (f, i) {
    out[f] = base + (i < rest ? 1 : 0);
  });
  return out;
}

/**
 * Leest een opmerking als "graag 4 dozen Tikka en per 2 dozen van andere smaken"
 * of "liefst 2 dozen van alle 4". Geeft {split, adjusted} of null als er geen
 * verdeling in staat.
 */
function parseComment_(comment, chosen, flavors, boxes) {
  if (!comment) return null;
  var clauses = String(comment).split(/[.;,!?\n]+|\s+en\s+|\s+maar\s+/i);
  var explicit = {};
  var explicitOrder = [];
  var excluded = [];
  var othersN = null;
  var eachN = null;

  clauses.forEach(function (clause) {
    var norm = normalize_(clause);
    if (!norm) return;
    var hits = findFlavorsInText_(clause, flavors).filter(function (h) {
      return h.flavor;
    });
    var nums = [];
    var re = /\b(\d{1,3})\b/g;
    var m;
    while ((m = re.exec(norm))) nums.push({ n: Number(m[1]), index: m.index, preferred: /^\s*(doos|dozen|doosje|doosjes|x)\b/.test(norm.slice(m.index + m[1].length)) });
    if (/\b(geen|zonder|niet)\b/.test(norm) && hits.length && !nums.length) {
      hits.forEach(function (h) {
        if (excluded.indexOf(h.flavor) < 0) excluded.push(h.flavor);
      });
      return;
    }
    if (hits.length && nums.length) {
      if (nums.length === hits.length) {
        hits.forEach(function (h, i) {
          setExplicit(h.flavor, nums[i].n);
        });
      } else {
        var n = pickNumber(nums);
        hits.forEach(function (h) {
          setExplicit(h.flavor, n);
        });
      }
      return;
    }
    if (nums.length && /\b(andere|anderen|overige|overig|rest)\b/.test(norm)) {
      othersN = pickNumber(nums);
      return;
    }
    if (nums.length && /\b(alle|elke|ieder|iedere|elk)\b|per soort|per smaak/.test(norm)) {
      eachN = pickNumber(nums);
    }
  });

  function setExplicit(f, n) {
    if (explicit[f] === undefined) explicitOrder.push(f);
    explicit[f] = n;
  }
  function pickNumber(nums) {
    var pref = nums.filter(function (x) {
      return x.preferred;
    });
    return (pref.length ? pref[0] : nums[0]).n;
  }

  if (!explicitOrder.length && othersN === null && eachN === null) {
    var affects = excluded.some(function (f) {
      return chosen.indexOf(f) >= 0;
    });
    if (!affects) return null;
  }

  var list = chosen.filter(function (f) {
    return excluded.indexOf(f) < 0;
  });
  explicitOrder.forEach(function (f) {
    if (list.indexOf(f) < 0) list.push(f);
  });
  if (!list.length) return null;

  var split = {};
  list.forEach(function (f) {
    split[f] = 0;
  });
  if (eachN !== null)
    list.forEach(function (f) {
      split[f] = eachN;
    });
  explicitOrder.forEach(function (f) {
    split[f] = explicit[f];
  });
  var others = list.filter(function (f) {
    return explicit[f] === undefined;
  });
  if (othersN !== null)
    others.forEach(function (f) {
      split[f] = othersN;
    });
  else if (eachN === null && others.length) {
    var left = boxes - sumSplit_(split);
    if (left > 0) {
      var even = evenSplit_(left, others);
      others.forEach(function (f) {
        split[f] = even[f];
      });
    }
  }

  // Laten optellen tot het aantal dozen.
  var diff = boxes - sumSplit_(split);
  var adjusted = diff !== 0;
  var pool = others.length ? others : list;
  var guard = 0;
  while (diff !== 0 && guard++ < 10000) {
    if (diff > 0) {
      var smallest = pool.slice().sort(function (a, b) {
        return split[a] - split[b] || list.indexOf(a) - list.indexOf(b);
      })[0];
      split[smallest]++;
      diff--;
    } else {
      var candidates = pool.filter(function (f) {
        return split[f] > 0;
      });
      if (!candidates.length) {
        pool = list;
        candidates = list.filter(function (f) {
          return split[f] > 0;
        });
      }
      if (!candidates.length) break;
      var largest = candidates.sort(function (a, b) {
        return split[b] - split[a] || list.indexOf(b) - list.indexOf(a);
      })[0];
      split[largest]--;
      diff++;
    }
  }
  Object.keys(split).forEach(function (f) {
    if (!split[f]) delete split[f];
  });
  return { split: split, adjusted: adjusted };
}

function mentionsFlavor_(comment, flavors) {
  return findFlavorsInText_(comment || "", flavors).length > 0;
}

function sumSplit_(split) {
  return Object.keys(split).reduce(function (s, k) {
    return s + (split[k] || 0);
  }, 0);
}

function sameSplit_(a, b) {
  var keys = Object.keys(a).concat(Object.keys(b));
  return keys.every(function (k) {
    return (a[k] || 0) === (b[k] || 0);
  });
}

function describeSplit_(split, flavors) {
  return flavors
    .filter(function (f) {
      return split[f];
    })
    .map(function (f) {
      return "  " + split[f] + " × " + f;
    })
    .join("\n");
}

// ─── Datums en kleine hulpjes ─────────────────────────────────────────────────

/** Leest Date, "2026-11-26 13:11:19", "26-11-2026", "26-11-2026 14:30" of "26/11/2026". */
function parseDateTime_(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  var s = String(v || "").trim();
  if (!s) return null;
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) return makeDate_(+m[1], +m[2], +m[3], m[4], m[5], m[6]);
  m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})(?:\s+(\d{1,2})[:.](\d{2})(?::(\d{2}))?)?$/);
  if (m) return makeDate_(+m[3], +m[2], +m[1], m[4], m[5], m[6]);
  return null;
}

function makeDate_(y, mo, d, h, mi, s) {
  var date = new Date(y, mo - 1, d, Number(h || 0), Number(mi || 0), Number(s || 0));
  if (date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

function pad_(n) {
  return (n < 10 ? "0" : "") + n;
}

function formatDate_(d) {
  return pad_(d.getDate()) + "-" + pad_(d.getMonth() + 1) + "-" + d.getFullYear();
}

function formatDateTime_(d) {
  return formatDate_(d) + " " + pad_(d.getHours()) + ":" + pad_(d.getMinutes()) + ":" + pad_(d.getSeconds());
}

/** "8 dec 2026", zoals de bestaande leveringstabbladen heten. */
function formatShortDate_(d) {
  return d.getDate() + " " + MONTHS_SHORT[d.getMonth()] + " " + d.getFullYear();
}

function formatRefDate_(d) {
  return String(d.getFullYear()).slice(2) + pad_(d.getMonth() + 1) + pad_(d.getDate());
}

function formatNumber_(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function pct_(part, total) {
  return total ? Math.round((part / total) * 100) + "%" : "0%";
}

function columnLetter_(col) {
  var s = "";
  while (col > 0) {
    var m = (col - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    col = Math.floor((col - 1) / 26);
  }
  return s;
}

/**
 * Schrijft een blok waarin formules (beginnend met "=") en gewone tekst/getallen
 * door elkaar staan. setFormulas() zou van tekst als "Totaal" een formule maken.
 * Tekst wordt als tekst opgeslagen, zodat bijv. "8 dec 2026" geen datum wordt.
 */
function setMixed_(topLeft, rows) {
  var sheet = topLeft.getSheet();
  var r0 = topLeft.getRow();
  var c0 = topLeft.getColumn();
  rows.forEach(function (row, i) {
    row.forEach(function (v, j) {
      if (v === "" || v === null || v === undefined) return;
      var cell = sheet.getRange(r0 + i, c0 + j);
      if (typeof v === "string" && v.charAt(0) === "=") cell.setFormula(v);
      else if (typeof v === "string") cell.setNumberFormat("@").setValue(v);
      else cell.setValue(v);
    });
  });
}

function quoteSheet_(name) {
  return "'" + String(name).replace(/'/g, "''") + "'";
}

function indexOfPrefix_(list, prefix) {
  var p = prefix.toLowerCase();
  for (var i = 0; i < list.length; i++) if (list[i].toLowerCase().indexOf(p) === 0) return i;
  return -1;
}

function uniqueSheetName_(ss, base) {
  var name = base;
  var i = 2;
  while (ss.getSheetByName(name)) name = base + " (" + i++ + ")";
  return name;
}

function openSpreadsheet_(link) {
  var s = String(link).trim();
  return s.indexOf("http") === 0 ? SpreadsheetApp.openByUrl(s) : SpreadsheetApp.openById(s);
}

function escapeHtml_(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Voor de tests in Node (in Apps Script bestaat `module` niet).
if (typeof module !== "undefined") {
  module.exports = {
    normalize_: normalize_,
    buildPartyIndex_: buildPartyIndex_,
    parseChosenFlavors_: parseChosenFlavors_,
    evenSplit_: evenSplit_,
    parseComment_: parseComment_,
    parseDateTime_: parseDateTime_,
    formatDateTime_: formatDateTime_,
    formatShortDate_: formatShortDate_,
    cumulativePoints_: cumulativePoints_,
    buildLazyEmail_: buildLazyEmail_,
    resolveMode_: resolveMode_,
    resolveAddress_: resolveAddress_,
    columnLetter_: columnLetter_,
    mentionsFlavor_: mentionsFlavor_,
    sameSplit_: sameSplit_,
  };
}
