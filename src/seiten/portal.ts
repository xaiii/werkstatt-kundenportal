/**
 * GESCHÄFTSKUNDEN-PORTAL (Demo-Login "feinart")
 *
 * - Tabelle aller eigenen Uhren mit Kommissionsnummer, Lieferung, Status, Deadline, KV
 * - Filter nach Sammellieferung + Suche
 * - Fortschritt je Sammellieferung
 * - Sammelfreigabe mehrerer Kostenvoranschläge
 * - Lieferschein / Rechnung als Druckansicht, CSV-Export
 * - Ankündigung einer neuen Sammellieferung inkl. QR-Etiketten
 *
 * Auch hier: nur KundenAuftrag-Objekte, also keine internen Daten.
 */
import { app } from '../app';
import { datum, esc, euro, heuteIso } from '../logik/format';
import { fortschrittProzent, istUeberfaellig } from '../logik/status';
import { csvBetrag, erzeugeCsv } from '../logik/csv';
import type { KundenAuftrag, Sammellieferung } from '../typen';
import { $, $$, formularWerte, herunterladen, meldung } from '../ui/dom';
import { hinweis, statusBadge } from '../ui/komponenten';
import { sitzung } from '../ui/sitzung';
import { zurAnmeldung } from './login';
import { neuLaden } from '../ui/navigation';

/** Merkt sich den gewählten Filter, solange die Seite offen ist. */
let lieferungsFilter = '';
let suchtext = '';

export async function seitePortal(ziel: HTMLElement): Promise<void> {
  const s = sitzung();
  if (zurAnmeldung('geschaeftskunde', 'portal', s?.rolle)) return;
  if (s?.rolle !== 'geschaeftskunde') return;

  const kunde = await app.repo.holeKunde(s.kundeId);
  const alle = await app.dienste.geschaeftskundenAuftraege(s.kundeId);
  const lieferungen = await app.dienste.sammellieferungen(s.kundeId);
  const heute = heuteIso();

  const offeneKv = alle.filter((a) => a.kv?.status === 'offen' && ['kv_erstellt', 'warten_freigabe'].includes(a.status));
  const kennzahlen = [
    { titel: 'In Bearbeitung', wert: alle.filter((a) => !['abgeschlossen', 'storniert', 'angekuendigt'].includes(a.status)).length },
    { titel: 'Freigabe nötig', wert: offeneKv.length, betont: offeneKv.length > 0 },
    { titel: 'Fertig / abholbereit', wert: alle.filter((a) => a.status === 'fertig').length },
    { titel: 'Angekündigt', wert: alle.filter((a) => a.status === 'angekuendigt').length },
  ];

  ziel.innerHTML = `
  <section class="bereich breit portal">
    <div class="titelzeile">
      <div><p class="vorzeile">Geschäftskunden-Portal</p>
        <h1>${esc(kunde?.firma ?? s.name)}</h1>
        <p class="leise">Ansprechpartner: ${esc(kunde?.name)} · Freigabe-Limit ohne Rückfrage: ${kunde?.freigabeLimit ? euro(kunde.freigabeLimit) : '–'}</p></div>
      <a class="knopf" href="#ankuendigung" data-zu-ankuendigung>+ Neue Sammellieferung ankündigen</a>
    </div>

    <div class="kennzahlen">${kennzahlen
      .map((k) => `<div class="kennzahl ${k.betont ? 'betont' : ''}"><span>${k.wert}</span><small>${esc(k.titel)}</small></div>`)
      .join('')}</div>

    <h2>Sammellieferungen</h2>
    <div class="lieferungen">${lieferungen.map((l) => lieferungsKarte(l, alle.filter((a) => a.sammellieferungId === l.id))).join('')}</div>

    <h2>Alle Uhren</h2>
    <div class="werkzeugleiste">
      <label>Lieferung<select data-filter>
        <option value="">Alle Lieferungen</option>
        ${lieferungen.map((l) => `<option value="${esc(l.id)}" ${l.id === lieferungsFilter ? 'selected' : ''}>${esc(l.bezeichnung)}</option>`).join('')}
      </select></label>
      <label>Suche<input type="search" data-suche placeholder="Kommission, Marke, Modell …" value="${esc(suchtext)}"></label>
      <div class="knopfleiste">
        <button class="knopf" data-sammelfreigabe disabled>Ausgewählte KVs freigeben</button>
        <button class="knopf zweit" data-csv>CSV-Export</button>
      </div>
    </div>
    <div data-tabelle></div>

    <h2 id="ankuendigung">Neue Sammellieferung ankündigen</h2>
    <form class="formular karte" id="ankuendigung-form">
      <div class="raster">
        <label>Bezeichnung<input name="bezeichnung" placeholder="z. B. Sammellieferung Januar 2027"></label>
        <label>Bemerkung<input name="bemerkung" placeholder="z. B. Abholung per Kurier am Freitag"></label>
      </div>
      <div class="tabelle-rahmen"><table class="tabelle eingabe">
        <thead><tr><th>Kommissions-Nr.</th><th>Marke</th><th>Modell</th><th>Referenz</th><th>Problem / Auftrag</th><th></th></tr></thead>
        <tbody data-zeilen></tbody>
      </table></div>
      <datalist id="portal-marken">${app.sd.marken.map((m) => `<option value="${esc(m)}">`).join('')}</datalist>
      <div class="knopfleiste">
        <button type="button" class="knopf zweit" data-zeile-plus>+ Weitere Uhr</button>
        <button type="submit" class="knopf">Lieferung ankündigen &amp; Etiketten erzeugen</button>
      </div>
    </form>
    <div data-ankuendigung-ergebnis></div>
  </section>`;

  // ---------- Tabelle mit Filter ----------
  const tabelleZeichnen = () => {
    const q = suchtext.toLowerCase();
    const liste = alle.filter(
      (a) =>
        (!lieferungsFilter || a.sammellieferungId === lieferungsFilter) &&
        (!q || [a.nummer, a.kommissionsnummer, a.uhr.marke, a.uhr.modell, a.uhr.referenz].join(' ').toLowerCase().includes(q)),
    );
    $('[data-tabelle]', ziel).innerHTML = liste.length === 0 ? hinweis('Keine Uhren gefunden.') : auftragsTabelle(liste, lieferungen, heute);
    auswahlAktualisieren();
  };
  const auswahlAktualisieren = () => {
    const n = $$<HTMLInputElement>('[data-auswahl]:checked', ziel).length;
    const knopf = $<HTMLButtonElement>('[data-sammelfreigabe]', ziel);
    knopf.disabled = n === 0;
    knopf.textContent = n ? `Ausgewählte KVs freigeben (${n})` : 'Ausgewählte KVs freigeben';
  };
  tabelleZeichnen();

  $<HTMLSelectElement>('[data-filter]', ziel).addEventListener('change', (e) => {
    lieferungsFilter = (e.target as HTMLSelectElement).value;
    tabelleZeichnen();
  });
  $<HTMLInputElement>('[data-suche]', ziel).addEventListener('input', (e) => {
    suchtext = (e.target as HTMLInputElement).value;
    tabelleZeichnen();
  });
  ziel.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.matches('[data-alle-auswaehlen]')) $$<HTMLInputElement>('[data-auswahl]', ziel).forEach((c) => (c.checked = t.checked));
    if (t.matches('[data-auswahl], [data-alle-auswaehlen]')) auswahlAktualisieren();
  });
  ziel.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const filterKnopf = t.closest<HTMLElement>('[data-lieferung-filtern]');
    if (filterKnopf) {
      lieferungsFilter = filterKnopf.dataset.lieferungFiltern!;
      $<HTMLSelectElement>('[data-filter]', ziel).value = lieferungsFilter;
      tabelleZeichnen();
      $('[data-tabelle]', ziel).scrollIntoView({ behavior: 'smooth' });
    }
    if (t.closest('[data-zu-ankuendigung]')) {
      e.preventDefault();
      document.getElementById('ankuendigung')?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  // ---------- Sammelfreigabe ----------
  $('[data-sammelfreigabe]', ziel).addEventListener('click', async () => {
    const tokens = $$<HTMLInputElement>('[data-auswahl]:checked', ziel).map((c) => c.value);
    const summe = alle.filter((a) => tokens.includes(a.token)).reduce((s2, a) => s2 + (a.kv?.summe.brutto ?? 0), 0);
    if (!confirm(`${tokens.length} Kostenvoranschläge über insgesamt ${euro(summe)} verbindlich freigeben?`)) return;
    try {
      const n = await app.dienste.sammelFreigabe(s.kundeId, tokens);
      meldung(`${n} Kostenvoranschläge freigegeben.`);
      neuLaden();
    } catch (err) {
      meldung((err as Error).message, 'fehler');
    }
  });

  // ---------- CSV-Export ----------
  $('[data-csv]', ziel).addEventListener('click', () => {
    const liste = alle.filter((a) => !lieferungsFilter || a.sammellieferungId === lieferungsFilter);
    const csv = erzeugeCsv(
      ['Auftragsnummer', 'Kommissionsnummer', 'Sammellieferung', 'Marke', 'Modell', 'Referenz', 'Status', 'Deadline', 'Voraussichtlich fertig', 'KV brutto (EUR)', 'KV-Status', 'Endbetrag (EUR)', 'Rechnungsnummer'],
      liste.map((a) => [
        a.nummer, a.kommissionsnummer, lieferungen.find((l) => l.id === a.sammellieferungId)?.bezeichnung, a.uhr.marke, a.uhr.modell, a.uhr.referenz,
        a.statusName, datum(a.deadline), datum(a.voraussichtlichFertig), csvBetrag(a.kv?.summe.brutto), a.kv?.status, csvBetrag(a.endbetragBrutto), a.rechnungsnummer,
      ]),
    );
    herunterladen(`auftraege-${heute}.csv`, csv);
  });

  // ---------- Ankündigung einer Sammellieferung ----------
  const zeilen = $('[data-zeilen]', ziel);
  const zeileHinzufuegen = () => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input name="komm[]" aria-label="Kommissionsnummer" placeholder="FM-…"></td>
      <td><input name="marke[]" aria-label="Marke" list="portal-marken"></td>
      <td><input name="modell[]" aria-label="Modell"></td>
      <td><input name="referenz[]" aria-label="Referenz"></td>
      <td><input name="problem[]" aria-label="Problem" placeholder="z. B. Revision, steht"></td>
      <td><button type="button" class="knopf-icon" data-zeile-weg aria-label="Zeile entfernen">✕</button></td>`;
    zeilen.append(tr);
  };
  zeileHinzufuegen();
  zeileHinzufuegen();
  $('[data-zeile-plus]', ziel).addEventListener('click', zeileHinzufuegen);
  zeilen.addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).closest('[data-zeile-weg]');
    if (k && zeilen.children.length > 1) k.closest('tr')!.remove();
  });

  const form = $<HTMLFormElement>('#ankuendigung-form', ziel);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const w = formularWerte(form);
    const liste = (w.komm as string[] ?? []).map((komm, i) => ({
      kommissionsnummer: komm,
      marke: (w.marke as string[])[i],
      modell: (w.modell as string[])[i],
      referenz: (w.referenz as string[])[i],
      problem: (w.problem as string[])[i],
    }));
    try {
      const erg = await app.dienste.sammellieferungAnkuendigen(s.kundeId, String(w.bezeichnung ?? ''), liste, String(w.bemerkung ?? ''));
      lieferungsFilter = erg.lieferung.id;
      meldung(`${erg.auftraege.length} Uhren angekündigt.`);
      neuLaden();
      // Nach dem Neuzeichnen Ergebnis anzeigen
      setTimeout(() => {
        const box = document.querySelector('[data-ankuendigung-ergebnis]');
        if (box) {
          box.innerHTML = hinweis(
            `<strong>${esc(erg.lieferung.bezeichnung)}</strong> wurde angekündigt. Auftragsnummern:
             ${erg.auftraege.map((a) => `<code>${esc(a.nummer)}</code> (${esc(a.kommissionsnummer ?? '–')})`).join(', ')}.
             <br><a class="knopf" href="#/druck/etiketten/${esc(erg.lieferung.id)}" data-testid="etiketten-link">QR-Etiketten drucken</a>`,
            'erfolg',
          );
          box.scrollIntoView();
        }
      }, 50);
    } catch (err) {
      meldung((err as Error).message, 'fehler');
    }
  });
}

function lieferungsKarte(l: Sammellieferung, auftraege: KundenAuftrag[]): string {
  const sd = app.sd;
  const prozent = auftraege.length ? Math.round(auftraege.reduce((s, a) => s + fortschrittProzent(sd, a.status), 0) / auftraege.length) : 0;
  const fertig = auftraege.filter((a) => ['fertig', 'abgeschlossen'].includes(a.status)).length;
  const kvSumme = auftraege.reduce((s, a) => s + (a.kv?.summe.brutto ?? 0), 0);
  return `<article class="karte lieferung" data-testid="lieferung-${esc(l.id)}">
    <h3>${esc(l.bezeichnung)}</h3>
    <p class="leise">angekündigt am ${datum(l.angekuendigtAm)}${l.bemerkung ? ` · ${esc(l.bemerkung)}` : ''}</p>
    <div class="fortschritt" role="progressbar" aria-valuenow="${prozent}" aria-valuemin="0" aria-valuemax="100" aria-label="Fortschritt">
      <span style="width:${prozent}%"></span></div>
    <p><strong>${prozent} %</strong> · ${fertig} von ${auftraege.length} Uhren fertig · KV-Summe ${euro(kvSumme)}</p>
    <div class="knopfleiste klein">
      <button class="knopf zweit" data-lieferung-filtern="${esc(l.id)}">Uhren anzeigen</button>
      <a class="knopf zweit" href="#/druck/lieferschein/${esc(l.id)}">Lieferschein</a>
      <a class="knopf zweit" href="#/druck/lieferschein/${esc(l.id)}?art=rechnung">Rechnung</a>
      <a class="knopf zweit" href="#/druck/etiketten/${esc(l.id)}">QR-Etiketten</a>
    </div>
  </article>`;
}

function auftragsTabelle(liste: KundenAuftrag[], lieferungen: Sammellieferung[], heute: string): string {
  const sd = app.sd;
  return `<div class="tabelle-rahmen"><table class="tabelle auftraege" data-testid="portal-tabelle">
    <thead><tr>
      <th><input type="checkbox" data-alle-auswaehlen aria-label="Alle offenen KVs auswählen"></th>
      <th>Kommission</th><th>Auftrag</th><th>Uhr</th><th>Lieferung</th><th>Status</th><th>Deadline</th><th class="zahl">KV-Betrag</th><th></th>
    </tr></thead>
    <tbody>${liste
      .map((a) => {
        const offen = a.kv?.status === 'offen' && ['kv_erstellt', 'warten_freigabe'].includes(a.status);
        const ueber = istUeberfaellig({ status: a.status, deadline: a.deadline }, heute);
        return `<tr class="${ueber ? 'ueberfaellig' : ''}">
          <td>${offen ? `<input type="checkbox" data-auswahl value="${esc(a.token)}" aria-label="KV ${esc(a.nummer)} auswählen">` : ''}</td>
          <td data-label="Kommission" class="nowrap"><strong>${esc(a.kommissionsnummer ?? '–')}</strong></td>
          <td data-label="Auftrag" class="nowrap">${esc(a.nummer)}</td>
          <td data-label="Uhr">${esc(a.uhr.marke)} ${esc(a.uhr.modell)}${a.uhr.referenz ? `<br><small class="leise">${esc(a.uhr.referenz)}</small>` : ''}</td>
          <td data-label="Lieferung">${esc(lieferungen.find((l) => l.id === a.sammellieferungId)?.bezeichnung ?? '–')}</td>
          <td data-label="Status">${statusBadge(sd, a.status, a.statusName)}</td>
          <td data-label="Deadline">${datum(a.deadline)}${ueber ? ' <span class="markierung">überfällig</span>' : ''}</td>
          <td data-label="KV-Betrag" class="zahl">${a.kv ? `${euro(a.kv.summe.brutto)}<br><small class="leise">${a.kv.status === 'offen' ? 'Freigabe offen' : esc(a.kv.status)}</small>` : '–'}</td>
          <td><a href="#/verfolgung/${esc(a.token)}">Details</a></td>
        </tr>`;
      })
      .join('')}</tbody></table></div>`;
}
