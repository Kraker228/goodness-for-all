# Bestelronde Lazy: bestellingen ophalen, verdelen en bestellen

`Bestelronde.gs` voegt in de bestelsheet ("2 Nov Bestellingen buurthuizen") een
menu **🍲 Goodness for All** toe. Elke bestelronde bestaat uit drie klikken:

| Stap | Wat er gebeurt | Resultaat |
| --- | --- | --- |
| **1. Bestellingen ophalen** | Je kiest vanaf welk moment (standaard: na de vorige ronde). Alle formulierbestellingen daarna komen in een nieuw tabblad `Ronde <datum>`, met lege regels eronder. | Tabblad waarin je je eigen bestellingen toevoegt: organisatie, dozen, ophalen/levering, smaken (of `Mix`) en eventueel een adres. |
| **2. Smaken verdelen** | Per besteller worden de dozen zo gelijk mogelijk over de gekozen smaken verdeeld. `Mix` gaat over de mix-smaken uit Instellingen. Staat er in de opmerking een eigen verdeling ("4 Tikka en 2 van de andere"), dan krijg je een checkvraag. | **Document 1**: de verdeling per besteller en per smaak, met een controlekolom en totalen. Je kunt de aantallen nog met de hand aanpassen. |
| **3. Lazy-mail + overzicht** | Het script controleert of elke regel en het totaal klopt en vraagt om de gewenste leverdatum en -tijd. | **Document 2**: de tekst voor de mail aan Lazy, in een venster met een knop **Kopieer tekst**. Je plakt hem in je eigen e-mail. De tekst staat ook onderaan het ronde-tabblad.<br>**Verdeellijst voor Hotspot Hutspot**: een los bestand (Excel en Google Sheets) met per partij ophalen/levering, adres, contact en per smaak een kolom met het aantal dozen. Met totalen, een controle tegen de bestelling en een afvinkkolom.<br>**Document 3**: een nieuw leveringstabblad in het overzicht, plus een regel in Totalen, kolommen in Overzicht en een bijgewerkt Dashboard. |

Daarna onthoudt het script het tijdstip van de laatste verwerkte bestelling.
Volgende keer worden alleen bestellingen ná dat moment opgehaald.

## Een levering aanvullen of wijzigen (na stap 3)

Komt er na het versturen nog een bestelling bij, of wil je een bestelling
aanpassen? Dan werk je dezelfde levering bij. Er komt geen nieuwe levering bij.

1. Ga naar het tabblad van die ronde, bijvoorbeeld `Ronde 02-12-2026`.
2. Kies **1. Bestellingen ophalen** en klik op **Ja** (toevoegen aan deze
   ronde). Nieuwe formulierbestellingen komen geel gemarkeerd boven de
   totaalregel.
3. Pas zelf je handmatige bestellingen aan:
   - **Ander aantal dozen**: pas het aantal aan. De smaken worden in stap 2
     opnieuw verdeeld.
   - **Andere smaken**: pas de smaken aan en **wis de smaakgetallen** van die
     regel.
   - **Nieuwe handmatige bestelling**: vul een lege regel in.
4. Kies **2. Smaken verdelen** en klik op **Ja**. Alleen nieuwe en gewijzigde
   regels worden verdeeld; je eerdere verdeling blijft staan.
5. Kies **3. Lazy-mail + overzicht** en klik op **Ja** (deze levering
   bijwerken). Er wordt niet opnieuw om datum en tijd gevraagd. Het script:
   - werkt het bestaande leveringstabblad, de regel in Totalen, de kolommen in
     Overzicht en het Dashboard bij;
   - laat factuur, ordernummer, prijzen en transportkosten staan die je al had
     ingevuld;
   - maakt een **wijzigingstekst voor Lazy** met het verschil per smaak
     (+/−) en de nieuwe totale bestelling, met dezelfde referentie.
   - maakt een nieuwe verdeellijst voor Hotspot Hutspot met de bijgewerkte aantallen.

Is er per smaak niets veranderd, dan meldt het script dat er niets naar Lazy
hoeft.

## Eenmalig installeren

### A. Het overzicht omzetten naar Google Sheets

1. Upload `Goodness_for_All_Lazy_leveringen_overzicht.xlsx` naar Google Drive.
2. Open het, en kies **Bestand → Opslaan als Google Spreadsheets**.
3. Kopieer de link van de nieuwe Google Sheet.
4. Plak die link in de bestelsheet, tabblad **Instellingen**, bij
   **Overzicht-spreadsheet**.

### B. Het script toevoegen

1. Open de bestelsheet, en kies **Extensies → Apps Script**.
2. Er staat al een bestand `Code.gs` (dat ontvangt de bestellingen van de
   website). **Laat dat staan.**
3. Klik links op **+** naast "Bestanden", kies **Script** en noem het
   `Bestelronde`.
4. Plak de volledige inhoud van `Bestelronde.gs` uit deze map erin en sla op
   (Ctrl+S).
5. Klik links op het tandwiel (**Projectinstellingen**) en zet de **tijdzone** op
   `(GMT+01:00) Amsterdam`.
6. Ga terug naar de sheet en ververs de pagina. Bovenin verschijnt
   **🍲 Goodness for All**.
7. De eerste keer dat je een stap kiest, vraagt Google om toestemming
   (spreadsheets lezen en schrijven). Klik dit door. Mogelijk moet je eerst op "Geavanceerd" en dan op
   "Ga naar ... (onveilig)" klikken. Dat hoort zo bij een eigen script.

Je hoeft niets opnieuw te implementeren. De Web App voor het formulier blijft
gewoon werken.

### C. Instellingen controleren

In het tabblad **Instellingen**:

- **Afleveradres**: staat vast (Hotspot Hutspot, Brugwachter 8, 3034 KD
  Rotterdam) en komt automatisch in de tekst voor Lazy.
- **Mix-smaken**: de 4 smaken voor "Mix".
- **Smaken die Lazy levert**: deze bepalen de kolommen en de mail. Haal hier een
  smaak weg als Lazy hem niet meer levert.
- **Laatst verwerkt tot**: wordt automatisch bijgewerkt. Je kunt het ook zelf
  aanpassen.

In het tabblad **Partijen** staan alle organisaties met:

- categorie (Impact of Zakelijk);
- adres;
- een vaste keuze voor ophalen of levering, bijvoorbeeld Hartjes: altijd ophalen;
- andere schrijfwijzen, bijvoorbeeld "Adam" en "Deloitte".

Een nieuwe organisatie voeg je hier toe vóór stap 2.

## Betekenis van ophalen en levering

Lazy levert alles bij **Hotspot Hutspot** (Brugwachter 8).

- **Ophalen**: de organisatie haalt de bestelling bij Hotspot Hutspot op.
- **Levering**: Hotspot Hutspot brengt de bestelling naar het adres van de
  organisatie.
- **Blijft**: de dozen blijven bij Hotspot Hutspot zelf.
- **Reinout brengt**: Reinout bezorgt zelf, bijvoorbeeld bij ABB.

## Het dashboard delen

Het tabblad **Dashboard** in het overzicht toont hetzelfde als de slide:

- cumulatieve maaltijden impact tegenover commercieel;
- het totaal en de percentages;
- de maaltijden per partij.

Het wordt bijgewerkt bij stap 3, of via **Dashboard bijwerken**.

Zo kunnen bestuursleden het zien:

- **Delen met leesrechten**: Delen → link "iedereen met de link kan bekijken";
- **of als PDF**: Bestand → Downloaden → PDF, en kies daar "Huidig blad"
  (Dashboard).

## Testen

De rekenlogica (verdelen, opmerkingen lezen, datums, dashboardcijfers) heeft
tests die zonder Google draaien:

```bash
node docs/apps-script/bestelronde.test.js
```
