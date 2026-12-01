# Uhrmacherwerkstatt Moers – Kundenportal (Prototyp C)

Eine Demo-Website, mit der Kunden und der Geschäftskunde **„Feinart MERS“** den Fortschritt ihrer Uhren selbst verfolgen können – plus eine schlanke Werkstatt-Seite, auf der Knut und David die Informationen pflegen. Ziel: weniger Anrufe („Ist meine Uhr fertig?“) und ein professioneller Auftritt. Die Seite ist zugleich die Grundlage für eine spätere Firmen-Website.

**Live-Demo:** https://xaiii.github.io/werkstatt-kundenportal/
**Code:** https://github.com/xaiii/werkstatt-kundenportal

> ⚠️ **Nur erfundene Demo-Daten.** Alle Namen, Telefonnummern, E-Mail-Adressen und Seriennummern sind ausgedacht. Das Repository ist **öffentlich**, weil GitHub Pages im kostenlosen Tarif nur für öffentliche Repositorys funktioniert. Echte Kundendaten gehören niemals in dieses Repository.

![Startseite](docs/screenshots/01-startseite.png)

---

## Inhalt

1. [Was kann das Programm?](#was-kann-das-programm)
2. [Demo ausprobieren (Zugangsdaten)](#demo-ausprobieren)
3. [Auf dem eigenen PC starten (Windows 11)](#auf-dem-eigenen-pc-starten-windows-11)
4. [Projektstruktur erklärt](#projektstruktur-erklärt)
5. [Stammdaten ändern (Leistungen, Preise, Tags …)](#stammdaten-ändern)
6. [Tests](#tests)
7. [Veröffentlichung auf GitHub Pages](#veröffentlichung-auf-github-pages)
8. [Echtes Backend anschließen (Supabase)](#echtes-backend-anschließen-supabase)
9. [Annahmen](#annahmen)
10. [Nächste Ausbauschritte](#nächste-ausbauschritte)

---

## Was kann das Programm?

| Bereich | Adresse | Was passiert dort? |
|---|---|---|
| **Öffentliche Startseite** | `#/` | Leistungen mit Preisrahmen „ab … €“ (aus den Stammdaten), Ablauf einer Revision in 6 Schritten, Vorher/Nachher-Galerie, Kontakt, Öffnungszeiten, Anfahrt-Platzhalter, Impressum/Datenschutz-Platzhalter. |
| **Online-Anfrage** | `#/anfrage` | Formular mit Uhrentyp, Marke (Auswahl + Freitext), Modell, Antrieb, Problem-Tags aus dem Befundkatalog, Foto-Upload, Wunschtermin. Erzeugt sofort einen Auftrag mit Status **„Angekündigt“**, eine Auftragsnummer (z. B. `W-2026-0026`), einen persönlichen Link und einen QR-Code. |
| **Sendungsverfolgung** | `#/verfolgung` | Auftragsnummer + PLZ eingeben **oder** persönlichen Link/QR-Code öffnen. Zeigt eine Zeitleiste mit 7 kundenfreundlichen Schritten (die 14 internen Status werden zusammengefasst), kundensichtbare Fotos, voraussichtlichen Fertigstellungstermin, Nachrichten der Werkstatt und den Verlauf. |
| **KV online freigeben/ablehnen** | in der Verfolgung | Kunde sieht alle Positionen mit Netto/MwSt./Brutto, klickt „Freigeben“ oder „Ablehnen – Uhr unrepariert zurück“, optional mit Kommentar. Status und Verlauf werden sofort aktualisiert. |
| **Geschäftskunden-Portal** | `#/portal` | Alle Uhren von Feinart MERS mit Kommissionsnummer, Sammellieferung, Status, Deadline, KV-Betrag. Filter nach Lieferung, Suche, Fortschritt je Sammellieferung, **Sammelfreigabe** mehrerer KVs, **Lieferschein** und **Rechnung** als Druckansicht, **CSV-Export** (für Excel), **Ankündigung einer neuen Sammellieferung** mit automatischen Auftragsnummern und druckbaren **QR-Etiketten**. |
| **Werkstatt-Backend** | `#/werkstatt` | Auftragsliste mit Volltextsuche (Kunde, Marke, Referenz, Seriennummer, Kommission, Auftragsnummer), Statusfilter, Überfällige hervorgehoben. Im Auftrag: Status ändern, Fotos hochladen und als „kundensichtbar“ markieren, KV erstellen (Leistungen aus dem Katalog, Ersatzteile übernehmen), Notizen für Kunden oder nur intern, Termine/Zuständigkeit/Lagerort, Annahmeschein mit QR-Code. Online-Anfragen annehmen oder ablehnen. |
| **Benachrichtigungs-Vorschau** | im Backend | Bei Statuswechseln (z. B. Eingegangen, KV erstellt, Fertig, Abgeholt) erscheint automatisch eine fertig formulierte Nachricht – kopieren oder per `mailto:` / `wa.me` im eigenen E-Mail-Programm bzw. WhatsApp öffnen. Es wird nichts automatisch versendet. |
| **Datenschutz** | überall | Kunden sehen nur ihre eigenen Aufträge. Interne Notizen, Einkaufspreise, Lagerorte, Kistennummern und nicht freigegebene Fotos werden im Kundenbereich **nie** angezeigt (siehe `src/logik/kundenansicht.ts`, durch Tests abgesichert). |

### Screenshots

| | |
|---|---|
| ![Verfolgung](docs/screenshots/04-verfolgung-zeitleiste.png) Sendungsverfolgung mit Zeitleiste | ![KV-Freigabe](docs/screenshots/05-kv-freigabe.png) Kostenvoranschlag freigeben |
| ![Portal](docs/screenshots/08-portal-uebersicht.png) Geschäftskunden-Portal | ![Etiketten](docs/screenshots/11-qr-etiketten.png) QR-Etiketten einer Sammellieferung |
| ![Werkstatt](docs/screenshots/12-werkstatt-liste.png) Werkstatt: Auftragsliste | ![Benachrichtigung](docs/screenshots/13-benachrichtigung-vorschau.png) Benachrichtigungs-Vorschau |
| ![Smartphone](docs/screenshots/06-verfolgung-smartphone.png) Verfolgung auf dem Smartphone | ![Annahmeschein](docs/screenshots/15-annahmeschein.png) Annahmeschein mit QR-Code |

Alle Screenshots liegen in [`docs/screenshots`](docs/screenshots) und werden von den automatischen Tests erzeugt.

---

## Demo ausprobieren

| Wer | Benutzer | Passwort | Wohin |
|---|---|---|---|
| Geschäftskunde Feinart MERS | `feinart` | `demo` | „Geschäftskunden“ |
| Knut (Uhrmachermeister) | `knut` | `demo` | „Werkstatt“ |
| David (Aufbereitung) | `david` | `demo` | „Werkstatt“ |

**Sendungsverfolgung für Privatkunden** (Menü „Auftrag verfolgen“):

| Auftrag | PLZ | Was man sieht |
|---|---|---|
| `W-2026-0018` | `47443` | Rolex Submariner – Kostenvoranschlag wartet auf Freigabe |
| `W-2026-0020` | `47447` | Longines aus den 1960ern – in der Qualitätsprüfung (überfällig) |
| `W-2026-0023` | `47441` | Sinn 556 – Garantiefall |
| `W-2026-0017` | `47506` | Kieninger Standuhr (Großuhr) – in der Befundung |

**Alle Änderungen** werden nur in Ihrem Browser gespeichert. Mit **„Demo zurücksetzen“** ganz unten auf jeder Seite ist alles wieder wie am Anfang. Die Datumsangaben der Demo „wandern mit“: Egal wann Sie die Demo öffnen, die Aufträge liegen immer rund um das heutige Datum.

---

## Auf dem eigenen PC starten (Windows 11)

### Einmalig: Werkzeuge installieren

1. **Node.js** (die Laufzeitumgebung für JavaScript) von https://nodejs.org herunterladen – die Version mit „LTS“ wählen – und mit den Standardeinstellungen installieren.
2. **Git** von https://git-scm.com/download/win installieren (Standardeinstellungen sind in Ordnung).
3. Empfohlen: **Visual Studio Code** von https://code.visualstudio.com als Editor.

### Projekt herunterladen und starten

Öffnen Sie die **Eingabeaufforderung** oder **PowerShell** (Startmenü → „PowerShell“ tippen) und geben Sie nacheinander ein:

```powershell
cd $HOME\Documents
git clone https://github.com/xaiii/werkstatt-kundenportal.git
cd werkstatt-kundenportal
npm install
npm run dev
```

Danach erscheint eine Adresse wie `http://localhost:5173/`. Diese im Browser öffnen – fertig. Änderungen am Code sind sofort im Browser sichtbar. Beenden mit `Strg + C`.

### Weitere Befehle

| Befehl | Was er macht |
|---|---|
| `npm run dev` | Entwicklungsserver mit automatischem Neuladen |
| `npm test` | Unit-Tests (Geschäftslogik, Datenschutz, Berechnungen) |
| `npm run test:e2e` | Browser-Tests aller Hauptabläufe + Screenshots (vorher einmalig `npx playwright install chromium`) |
| `npm run build` | Fertige Website in den Ordner `dist/` bauen |
| `npm run preview` | Den Inhalt von `dist/` lokal ansehen |
| `npm run typecheck` | TypeScript auf Fehler prüfen |

---

## Projektstruktur erklärt

```
werkstatt-kundenportal/
├─ index.html                  Die einzige HTML-Seite (Gerüst mit Kopf, Inhalt, Fuß)
├─ src/
│  ├─ main.ts                  Einstiegspunkt: Menü, Fußzeile und "Router" (welche Seite bei welcher Adresse)
│  ├─ app.ts                   Bündelt Datenquelle, Stammdaten und Geschäftslogik
│  ├─ typen.ts                 Beschreibung aller Datensätze (Auftrag, Kunde, KV …)
│  ├─ styles.css               Das gesamte Design (Farben ganz oben als Variablen)
│  ├─ data/
│  │  ├─ stammdaten.json       ★ Leistungen, Preise, Status, Tags, Marken, Nachrichtenvorlagen …
│  │  ├─ demo-daten.json       25 erfundene Aufträge, 12 Kunden, 3 Sammellieferungen
│  │  ├─ repository.ts         Die Daten-SCHNITTSTELLE (was die App von einer Datenquelle braucht)
│  │  ├─ demo-repository.ts    Demo-Umsetzung: speichert im Browser (localStorage)
│  │  └─ index.ts              Wählt die Datenquelle aus (hier später Supabase einhängen)
│  ├─ logik/                   Reine Logik ohne Oberfläche – gut testbar
│  │  ├─ dienste.ts            Alle Aktionen: Anfrage anlegen, KV freigeben, Status ändern …
│  │  ├─ kundenansicht.ts      ★ Datenschutz-Filter: macht aus einem Auftrag die Kundenansicht
│  │  ├─ status.ts             Status, Kunden-Zeitleiste, "überfällig", Fortschritt in %
│  │  ├─ kosten.ts             Netto / 19 % MwSt. / Brutto, Rundung
│  │  ├─ nachrichten.ts        E-Mail-/WhatsApp-Texte aus Vorlagen, mailto:/wa.me-Links
│  │  ├─ format.ts             Datum TT.MM.JJJJ, Beträge 1.234,50 €, Schutz vor HTML-Einschleusung
│  │  ├─ csv.ts                CSV-Export für Excel
│  │  └─ ids.ts                Auftragsnummern (W-2026-0001) und geheime Links
│  ├─ seiten/                  Eine Datei pro Bereich der Website
│  │  ├─ start.ts, anfrage.ts, verfolgung.ts, portal.ts, werkstatt.ts, druck.ts, login.ts, rechtliches.ts
│  └─ ui/                      Wiederverwendbare Bausteine (Zeitleiste, Fotogalerie, Dialoge, QR-Codes, Platzhalterbilder)
├─ tests/
│  ├─ unit/                    Vitest: Logik-Tests (u. a. Datenschutz)
│  └─ e2e/                     Playwright: klickt die Website wie ein Mensch durch, erzeugt Screenshots
├─ docs/screenshots/           Screenshots aus den Tests
└─ .github/workflows/pages.yml Automatische Tests + Veröffentlichung auf GitHub Pages
```

**Wie hängt das zusammen?** Eine Seite (z. B. `seiten/verfolgung.ts`) ruft eine Aktion in `logik/dienste.ts` auf. Die Dienste prüfen die Regeln und speichern über die Schnittstelle `data/repository.ts`. Im Demo-Modus landet alles im Browser-Speicher. Die Seiten selbst wissen nicht, wo die Daten liegen – deshalb lässt sich später ein echtes Backend anschließen, ohne die Oberfläche anzufassen.

**Warum kein React/Vue?** Absichtlich: Der Code kommt mit HTML, CSS und TypeScript-Grundlagen aus. Jede Seite erzeugt ihr HTML als Text (Template-Strings) und hängt danach die Klick-Funktionen an. Alles, was Benutzer eingeben, läuft vorher durch `esc()` – so kann niemand fremden Code in die Seite schmuggeln.

---

## Stammdaten ändern

Alle Listen aus dem Fachkatalog stehen in **`src/data/stammdaten.json`** – nichts davon ist im Programmcode fest eingebaut. Nach dem Speichern der Datei zeigt `npm run dev` die Änderung sofort an.

**Eine Leistung bzw. einen Preis ändern:**

```json
{ "id": "vollrevision", "name": "Vollrevision / Service", "preisAb": 380, "standardMinuten": 300,
  "kategorie": "Uhrwerk", "aufStartseite": true, "beschreibung": "Komplette Zerlegung, …" }
```

- `preisAb` → erscheint als „ab 380 €“ auf der Startseite (Bruttopreis).
- `standardMinuten` → wird beim KV-Erstellen in Arbeitsstunden × Stundensatz umgerechnet (0 = Pauschale).
- `aufStartseite: true` → als große Karte auf der Startseite, sonst in der aufklappbaren Liste.
- Die `id` bitte nicht mehr ändern, wenn schon Aufträge damit existieren.

**Weitere Beispiele:**

| Was | Wo in `stammdaten.json` |
|---|---|
| Stundensatz, MwSt., Garantiedauer, Adresse, Öffnungszeiten | `firma` |
| Problem-Tags (Eingangsbefund) | `befundTags` |
| Marken, Uhrentypen, Antriebe, Materialien, Glas, Band, Komplikationen | gleichnamige Listen |
| Status mit Farben und Kundentexten | `status` (Reihenfolge über `nr`) |
| Die 7 Schritte der Kunden-Zeitleiste | `kundenPhasen` (jeder Status verweist mit `kundenPhase` darauf) |
| Texte der E-Mail-/WhatsApp-Nachrichten | `nachrichtenVorlagen` – Platzhalter: `{anrede}`, `{auftragsnummer}`, `{uhr}`, `{link}`, `{betrag}`, `{fertig}`, `{garantie}`, `{statusText}` |
| Mitarbeiter (Zuständig) | `mitarbeiter` – einfach `"Anna"` ergänzen |
| Ablauf einer Revision, Galerie | `revisionsAblauf`, `galerie` |

Tipp: Wer im Browser schon mit der Demo gearbeitet hat, sieht geänderte **Demo-Aufträge** (`demo-daten.json`) erst nach „Demo zurücksetzen“. Stammdaten wirken sofort.

---

## Tests

- **40 Unit-Tests** (`npm test`) prüfen u. a.: Beträge/Datumsformat, KV-Berechnung (Netto/MwSt./Brutto), Zeitleiste, überfällige Aufträge, Demo-Daten (25 Aufträge, 3 Sammellieferungen, Großuhr, Garantiefall, genau 2 überfällige), alle Hauptabläufe und den **Datenschutz** (kein Auftrag gibt interne Notizen, Einkaufspreise, Lagerorte oder interne Fotos an Kunden heraus; falsche PLZ oder fremde Aufträge werden abgewiesen).
- **9 Browser-Tests** (`npm run test:e2e`) klicken jeden Hauptablauf durch: Startseite, Online-Anfrage mit Foto, Verfolgung + KV-Freigabe/-Ablehnung, Smartphone-Ansicht, Geschäftskunden-Portal (Filter, Sammelfreigabe, CSV, Rechnung, Lieferschein, Ankündigung, QR-Etiketten), Werkstatt (Suche, KV, Status, Foto, Notizen, Benachrichtigung, Annahmeschein, Anfragen) und die Trennung der Rollen. Dabei entstehen die Screenshots.

Die GitHub Action führt bei jedem Push die Unit-Tests aus und veröffentlicht nur, wenn alle grün sind.

---

## Veröffentlichung auf GitHub Pages

Die Datei `.github/workflows/pages.yml` läuft bei jedem Push auf `main`: Tests → Build → Inhalt von `dist/` in den Branch `gh-pages`. GitHub Pages zeigt diesen Branch unter https://xaiii.github.io/werkstatt-kundenportal/ an.

Falls die Seite einmal nicht erscheint: Im Repository auf **Settings → Pages** gehen und bei „Build and deployment“ **Source: Deploy from a branch**, Branch **`gh-pages`**, Ordner **`/ (root)`** wählen.

Die Seite nutzt Adressen mit `#` (z. B. `…/#/verfolgung`). Dadurch funktionieren alle Unterseiten und QR-Links auf GitHub Pages ohne Server-Konfiguration.

---

## Echtes Backend anschließen (Supabase)

Der Demo-Modus speichert alles im Browser – jeder Besucher hat also seine eigenen Daten. Für den echten Betrieb braucht es eine gemeinsame Datenbank. Empfehlung: **Supabase** (Postgres-Datenbank + Anmeldung + Dateispeicher, kostenloser Einstiegstarif, Server in der EU wählbar).

### 1. Tabellen anlegen (SQL-Editor in Supabase)

```sql
create table kunden (
  id uuid primary key default gen_random_uuid(),
  typ text not null, name text not null, firma text, telefon text, email text,
  strasse text, plz text not null, ort text, kontaktweg text, freigabe_limit numeric,
  notiz_intern text,                       -- nie an Kunden ausliefern!
  auth_user_id uuid references auth.users  -- verknüpft Geschäftskunden mit ihrem Login
);
create table sammellieferungen (
  id uuid primary key default gen_random_uuid(),
  kunde_id uuid references kunden not null, bezeichnung text, angekuendigt_am date, bemerkung text
);
create table auftraege (
  id uuid primary key default gen_random_uuid(),
  nummer text unique not null, token text unique not null,
  kunde_id uuid references kunden not null, sammellieferung_id uuid references sammellieferungen,
  status text not null, daten jsonb not null,   -- Uhr, Befund, KV, Fotos, Notizen … wie in typen.ts
  intern jsonb not null default '{}'::jsonb,     -- notizenIntern, ersatzteile, lagerort, kiste
  erstellt_am timestamptz default now()
);
create sequence auftragsnummer_seq;
```

Interne Felder liegen bewusst in einer **eigenen Spalte `intern`**, damit sie sich leicht vom Kundenbereich fernhalten lassen.

### 2. Datenschutz in der Datenbank erzwingen (Row Level Security)

Im Browser kann man jeden Code verändern – der Datenschutz-Filter aus `kundenansicht.ts` muss daher beim echten Backend **auf dem Server** passieren:

- **Werkstatt** (Rolle `werkstatt` im Login): darf alles lesen und schreiben.
- **Geschäftskunden**: Row-Level-Security-Regel `kunde_id in (select id from kunden where auth_user_id = auth.uid())`, Zugriff nur über eine **View** ohne die Spalte `intern`.
- **Privatkunden** (ohne Login): keine direkte Tabellenfreigabe. Stattdessen zwei **Datenbankfunktionen** (`security definer`), die genau einen Auftrag als Kundenansicht zurückgeben: `kunden_auftrag_per_token(token)` und `kunden_auftrag_per_nummer(nummer, plz)`. Ebenso `kv_entscheiden(token, entscheidung, kommentar)`.
- **Fotos** in Supabase Storage: kundensichtbare Fotos über kurzlebige signierte Links ausliefern.

### 3. Code anpassen

1. `npm install @supabase/supabase-js`
2. Neue Datei `src/data/supabase-repository.ts` anlegen, die das Interface `Repository` aus `src/data/repository.ts` umsetzt (jede Methode = eine Supabase-Abfrage, z. B. `listeAuftraege` → `supabase.from('auftraege').select('*')`).
3. In `src/data/index.ts` umschalten:
   ```ts
   export const repo: Repository = import.meta.env.VITE_SUPABASE_URL
     ? new SupabaseRepository(createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY))
     : new DemoRepository(browserSpeicher());
   ```
4. Eine Datei `.env.local` mit `VITE_SUPABASE_URL=…` und `VITE_SUPABASE_ANON_KEY=…` anlegen (der „anon key“ ist öffentlich und darf im Browser stehen – die Sicherheit kommt aus Schritt 2). Für GitHub Pages die beiden Werte als Repository-Variablen hinterlegen und im Workflow beim Build setzen.
5. Für die Kundenseiten die Methoden in `logik/dienste.ts` (`kundenAuftragPerToken`, `kundenAuftragPerNummerUndPlz`, `kvEntscheiden`) auf die Datenbankfunktionen aus Schritt 2 umstellen.
6. Die Demo-Anmeldung `src/ui/sitzung.ts` durch **Supabase Auth** ersetzen (z. B. Anmeldung per E-Mail-Link).

Optional später: echter Versand von E-Mails (Supabase Edge Function + E-Mail-Dienst) statt der Vorschau.

---

## Annahmen

Da ohne Rückfragen gearbeitet wurde, wurden folgende Annahmen getroffen:

- **Technik:** Vite + TypeScript ohne UI-Framework – leichter zu lernen, schnell, läuft statisch auf GitHub Pages. Adressen mit `#` (Hash-Routing), damit Unterseiten und QR-Links auf GitHub Pages funktionieren.
- **Demo-Speicher:** `localStorage` des Browsers (statt IndexedDB), weil einfacher und ausreichend. Hochgeladene Fotos werden auf max. 1000 px verkleinert, damit der Speicher (ca. 5 MB) reicht.
- **Demo-Anmeldung** mit festen Zugangsdaten im Code – ausdrücklich **keine** echte Sicherheit.
- **Kunden-Zeitleiste:** Die 14 internen Status werden zu 7 Schritten zusammengefasst: Angemeldet → Eingang & Befund → Kostenvoranschlag → In Arbeit → Qualitätsprüfung → Fertig → Übergeben. Sonderstatus (Pausiert, Garantiefall, Storniert, Abgelehnt) werden mit eigenem Namen angezeigt.
- **Online-Anfrage** legt sofort einen Auftrag mit Status „Angekündigt“ und Auftragsnummer an (Kennzeichen „Online-Anfrage, noch nicht angenommen“). Die Werkstatt nimmt die Anfrage an oder lehnt sie ab (dann Status „Storniert“ mit Begründung für den Kunden).
- **KV-Freigabe online** setzt den Status auf „Freigegeben“, Ablehnung auf „Abgelehnt – Rücksendung unrepariert“. Ein Kommentar des Kunden erscheint als Nachricht im Auftrag. Über einen KV kann nur einmal entschieden werden; die Werkstatt kann ihn neu erstellen.
- **Verfolgung per Nummer + PLZ:** Es wird die PLZ des Kunden verwendet (bei Geschäftskunden die Firmen-PLZ). Fehlermeldungen verraten nicht, ob eine Nummer existiert.
- **Geheime Links:** 20 zufällige Zeichen. Wer den Link hat, sieht den Auftrag (wie bei Paketdiensten) – deshalb nur kundentaugliche Daten.
- **Rechnung im Portal** ist eine Sammelrechnung (Entwurf) über alle fertigen Uhren einer Lieferung; Betrag = Endbetrag, falls vorhanden, sonst KV-Betrag. Abweichungen KV ↔ Endpreis werden angezeigt.
- **Freigabe-Limit** des Geschäftskunden (150 €) wird angezeigt, aber noch nicht automatisch angewendet.
- **Garantie-Enddatum** wird beim Status „Abgeholt / Versendet“ automatisch berechnet (heute + 24 Monate, einstellbar).
- **Datumseingaben** nutzen das Datumsfeld des Browsers; die Anzeige (TT.MM.JJJJ) richtet sich nach der Spracheinstellung des Betriebssystems.
- **Bilder:** Für Demo-Fotos und Galerie werden selbst gezeichnete SVG-Uhren verwendet, keine echten Fotos.
- **Impressum/Datenschutz** sind Platzhalter und müssen vor einem echten Einsatz rechtlich geprüft ersetzt werden.
- **Öffentliches Repository**, weil GitHub Pages im kostenlosen Tarif es verlangt – unbedenklich, da nur erfundene Daten enthalten sind.

---

## Nächste Ausbauschritte

1. **Echtes Backend** mit Supabase anschließen (siehe oben), Login für Geschäftskunden und Werkstatt.
2. **E-Mail-/WhatsApp-Versand** automatisieren (z. B. Edge Function + E-Mail-Dienst; WhatsApp Business API).
3. **Freigabe-Limit** automatisch anwenden („bis 150 € ohne Rückfrage“).
4. **Vollständige Annahme im Backend:** neuen Auftrag direkt am Tresen anlegen (Lieferumfang-Checkliste, Eingangsfotos per Handy-Kamera), Kunden verwalten.
5. **Messwerte** (Zeitwaage, Amplitude, Dichtigkeitsprüfung) und **Endkontrolle-Checkliste** erfassen und auf Wunsch dem Kunden als Prüfprotokoll zeigen.
6. **Ersatzteil-Verwaltung** mit Bestellstatus und Lieferanten.
7. **Echte Fotos** in der Galerie, Karte (OpenStreetMap) bei der Anfahrt, eigene Domain.
8. **Rechnungen** mit fortlaufenden Rechnungsnummern und PDF-Erzeugung; Anbindung an die Buchhaltung.
9. Eigene **Firmen-Website**: Startseite ausbauen (Über uns, Team, Bewertungen, FAQ).
