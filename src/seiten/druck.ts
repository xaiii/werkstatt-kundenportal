/**
 * DRUCKANSICHTEN: Lieferschein, Rechnung, QR-Etiketten, Annahmeschein.
 * Über den Knopf "Drucken" (oder Strg+P) entsteht ein sauberes Blatt –
 * Kopf, Menü und Fuß der Webseite werden per CSS (@media print) ausgeblendet.
 * Im Druckdialog kann man auch "Als PDF speichern" wählen.
 */
import { app } from '../app';
import { datum, datumZeit, esc, euro, heuteIso } from '../logik/format';
import { berechneSummen, rundeCent } from '../logik/kosten';
import { findeStatus } from '../logik/status';
import type { Kunde, KundenAuftrag, Sammellieferung } from '../typen';
import { $, verfolgungsLink } from '../ui/dom';
import { hinweis } from '../ui/komponenten';
import { qrDatenUrl } from '../ui/qr';
import { sitzung } from '../ui/sitzung';

/** Prüft die Anmeldung und lädt die Sammellieferung samt Aufträgen. */
async function ladeLieferung(ziel: HTMLElement, slId: string): Promise<{ l: Sammellieferung; kunde: Kunde; auftraege: KundenAuftrag[] } | undefined> {
  const s = sitzung();
  const alle = await app.repo.listeSammellieferungen();
  const l = alle.find((x) => x.id === slId);
  // Geschäftskunden dürfen nur eigene Lieferungen sehen, die Werkstatt alle.
  const erlaubt = l && (s?.rolle === 'werkstatt' || (s?.rolle === 'geschaeftskunde' && s.kundeId === l.kundeId));
  if (!l || !erlaubt) {
    ziel.innerHTML = `<section class="bereich schmal">${hinweis('Kein Zugriff. Bitte <a href="#/login?ziel=portal">anmelden</a>.', 'warnung')}</section>`;
    return undefined;
  }
  const kunde = (await app.repo.holeKunde(l.kundeId))!;
  const auftraege = (await app.dienste.geschaeftskundenAuftraege(l.kundeId)).filter((a) => a.sammellieferungId === slId).sort((a, b) => a.nummer.localeCompare(b.nummer));
  return { l, kunde, auftraege };
}

function druckRahmen(ziel: HTMLElement, inhalt: string, zurueck: string): void {
  document.body.classList.add('druckmodus');
  ziel.innerHTML = `
    <div class="druck-werkzeug nicht-drucken">
      <a class="knopf zweit" href="${zurueck}">← Zurück</a>
      <button class="knopf" data-drucken>Drucken / als PDF speichern</button>
    </div>
    <article class="blatt">${inhalt}</article>`;
  $('[data-drucken]', ziel).addEventListener('click', () => window.print());
}

function briefkopf(): string {
  const f = app.sd.firma;
  return `<header class="briefkopf">
    <div><strong class="firmenname">${esc(f.name)}</strong><br><small>${esc(f.untertitel)}</small></div>
    <div class="rechts"><small>${esc(f.strasse)} · ${esc(f.plz)} ${esc(f.ort)}<br>Tel. ${esc(f.telefon)} · ${esc(f.email)}</small></div>
  </header>`;
}

function anschrift(k: Kunde): string {
  return `<p class="anschrift">${k.firma ? `${esc(k.firma)}<br>` : ''}${esc(k.name)}<br>${esc(k.strasse ?? '')}<br>${esc(k.plz)} ${esc(k.ort ?? '')}</p>`;
}

/** Lieferschein ODER Rechnung (?art=rechnung) für eine Sammellieferung. */
export async function seiteLieferschein(ziel: HTMLElement, teile: string[], abfrage: URLSearchParams): Promise<void> {
  const daten = await ladeLieferung(ziel, teile[2] ?? '');
  if (!daten) return;
  const { l, kunde, auftraege } = daten;
  const istRechnung = abfrage.get('art') === 'rechnung';
  const zurueck = sitzung()?.rolle === 'werkstatt' ? '#/werkstatt' : '#/portal';

  if (!istRechnung) {
    druckRahmen(ziel, `
      ${briefkopf()}${anschrift(kunde)}
      <h1>Lieferschein</h1>
      <p>${esc(l.bezeichnung)} · Datum: ${datum(heuteIso())}</p>
      <table class="tabelle druck">
        <thead><tr><th>Pos.</th><th>Kommission</th><th>Auftrag</th><th>Uhr</th><th>Status</th><th>Erledigt</th></tr></thead>
        <tbody>${auftraege
          .map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.kommissionsnummer ?? '–')}</td><td>${esc(a.nummer)}</td>
            <td>${esc(a.uhr.marke)} ${esc(a.uhr.modell)}${a.uhr.referenz ? ` (${esc(a.uhr.referenz)})` : ''}</td>
            <td>${esc(a.statusName)}</td><td>${['fertig', 'abgeschlossen'].includes(a.status) ? '☑' : '☐'}</td></tr>`)
          .join('')}</tbody>
      </table>
      <p class="leise">Anzahl Uhren: ${auftraege.length}, davon fertig: ${auftraege.filter((a) => ['fertig', 'abgeschlossen'].includes(a.status)).length}</p>
      <div class="unterschriften"><div>Übergeben (Werkstatt)</div><div>Erhalten (${esc(kunde.firma ?? kunde.name)})</div></div>`, zurueck);
    return;
  }

  // Rechnung: abgerechnet werden fertige/abgeschlossene Aufträge.
  const abrechenbar = auftraege.filter((a) => ['fertig', 'abgeschlossen'].includes(a.status) && a.kv);
  const zeilen = abrechenbar.map((a) => {
    const brutto = a.endbetragBrutto ?? a.kv!.summe.brutto;
    return { a, brutto, netto: rundeCent(brutto / (1 + app.sd.firma.mwstSatz / 100)), abweichung: a.endbetragBrutto !== undefined ? rundeCent(a.endbetragBrutto - a.kv!.summe.brutto) : 0 };
  });
  const summeBrutto = rundeCent(zeilen.reduce((s, z) => s + z.brutto, 0));
  const summeNetto = rundeCent(summeBrutto / (1 + app.sd.firma.mwstSatz / 100));
  druckRahmen(ziel, `
    ${briefkopf()}${anschrift(kunde)}
    <h1>Rechnung <small class="leise">(Entwurf)</small></h1>
    <p>Sammelrechnung zu: ${esc(l.bezeichnung)} · Rechnungsdatum: ${datum(heuteIso())}</p>
    ${zeilen.length === 0 ? hinweis('In dieser Lieferung sind noch keine Uhren fertig – es gibt noch nichts abzurechnen.') : `
    <table class="tabelle druck">
      <thead><tr><th>Kommission</th><th>Auftrag</th><th>Uhr</th><th class="zahl">KV</th><th class="zahl">Abweichung</th><th class="zahl">Betrag brutto</th></tr></thead>
      <tbody>${zeilen
        .map((z) => `<tr><td>${esc(z.a.kommissionsnummer ?? '–')}</td><td>${esc(z.a.nummer)}${z.a.rechnungsnummer ? `<br><small>${esc(z.a.rechnungsnummer)}</small>` : ''}</td>
          <td>${esc(z.a.uhr.marke)} ${esc(z.a.uhr.modell)}<br><small>${esc(z.a.leistungen.join(', '))}</small></td>
          <td class="zahl">${euro(z.a.kv!.summe.brutto)}</td><td class="zahl">${z.abweichung ? euro(z.abweichung) : '–'}</td><td class="zahl">${euro(z.brutto)}</td></tr>`)
        .join('')}</tbody>
      <tfoot>
        <tr><td colspan="5">Summe netto</td><td class="zahl">${euro(summeNetto)}</td></tr>
        <tr><td colspan="5">zzgl. ${app.sd.firma.mwstSatz} % MwSt.</td><td class="zahl">${euro(rundeCent(summeBrutto - summeNetto))}</td></tr>
        <tr class="gesamt"><td colspan="5">Rechnungsbetrag</td><td class="zahl">${euro(summeBrutto)}</td></tr>
      </tfoot>
    </table>
    <p>Zahlbar innerhalb von 14 Tagen ohne Abzug. Garantie auf unsere Arbeit: ${app.sd.firma.garantieMonate} Monate.</p>`}`, zurueck);
}

/** QR-Etiketten für alle Uhren einer Sammellieferung (z. B. für Kisten/Beutel). */
export async function seiteEtiketten(ziel: HTMLElement, teile: string[]): Promise<void> {
  const daten = await ladeLieferung(ziel, teile[2] ?? '');
  if (!daten) return;
  const { l, kunde, auftraege } = daten;
  const etiketten = await Promise.all(
    auftraege.map(async (a) => `<div class="etikett">
      <img src="${await qrDatenUrl(verfolgungsLink(a.token), 160)}" alt="QR-Code ${esc(a.nummer)}">
      <div><strong>${esc(a.nummer)}</strong><br>Komm. ${esc(a.kommissionsnummer ?? '–')}<br>
        <small>${esc(a.uhr.marke)} ${esc(a.uhr.modell)}<br>${esc(kunde.firma ?? kunde.name)}</small></div>
    </div>`),
  );
  druckRahmen(ziel, `
    <h1 class="nicht-drucken-titel">QR-Etiketten · ${esc(l.bezeichnung)}</h1>
    <p class="leise nicht-drucken">Bitte je ein Etikett an die Uhr bzw. den Versandbeutel kleben. Der QR-Code führt direkt zum Auftrag.</p>
    <div class="etiketten" data-testid="etiketten">${etiketten.join('')}</div>`, sitzung()?.rolle === 'werkstatt' ? '#/werkstatt' : '#/portal');
}

/** Annahmeschein für den Kunden – mit QR-Code zur Sendungsverfolgung. */
export async function seiteAnnahmeschein(ziel: HTMLElement, teile: string[]): Promise<void> {
  if (sitzung()?.rolle !== 'werkstatt') {
    location.hash = '#/login?ziel=werkstatt';
    return;
  }
  const a = await app.repo.holeAuftrag(teile[2] ?? '');
  if (!a) {
    ziel.innerHTML = `<section class="bereich schmal">${hinweis('Auftrag nicht gefunden.', 'warnung')}</section>`;
    return;
  }
  const kunde = (await app.repo.holeKunde(a.kundeId))!;
  const link = verfolgungsLink(a.token);
  const kv = a.kv ? berechneSummen(a.kv.positionen, app.sd.firma.mwstSatz) : undefined;
  const eingang = a.verlauf.find((v) => v.status === 'eingegangen')?.zeit ?? a.erstelltAm;
  // Hinweis: Auf dem Annahmeschein stehen NUR kundentaugliche Angaben.
  druckRahmen(ziel, `
    ${briefkopf()}
    <div class="annahme-kopf">
      <div>${anschrift(kunde)}</div>
      <div class="qr-box"><img src="${await qrDatenUrl(link, 180)}" alt="QR-Code zur Sendungsverfolgung">
        <small>Status online verfolgen:<br>Scannen oder Auftragsnummer + PLZ auf unserer Website eingeben.</small></div>
    </div>
    <h1>Annahmeschein ${esc(a.nummer)}</h1>
    <p>Angenommen am ${datumZeit(eingang)}${a.kommissionsnummer ? ` · Kommission ${esc(a.kommissionsnummer)}` : ''}</p>
    <table class="tabelle druck schmal">
      <tbody>
        <tr><th>Uhr</th><td>${esc(a.uhr.typ)} · ${esc(a.uhr.marke)} ${esc(a.uhr.modell)}</td></tr>
        <tr><th>Referenz / Kaliber</th><td>${esc(a.uhr.referenz ?? '–')} / ${esc(a.uhr.kaliber ?? '–')}</td></tr>
        <tr><th>Gehäuse / Glas / Band</th><td>${esc(a.uhr.material ?? '–')} / ${esc(a.uhr.glas ?? '–')} / ${esc(a.uhr.band ?? '–')}</td></tr>
        <tr><th>Eingangsbefund</th><td>${esc(a.befundTags.join(', ') || '–')}${a.befundNotiz ? `<br>${esc(a.befundNotiz)}` : ''}</td></tr>
        <tr><th>Lieferumfang</th><td>${esc(a.lieferumfang.join(', ') || '–')}</td></tr>
        <tr><th>Gewünschte Leistungen</th><td>${esc(a.leistungen.map((id) => app.sd.leistungen.find((x) => x.id === id)?.name ?? id).join(', ') || '–')}</td></tr>
        <tr><th>Voraussichtlich fertig</th><td>${datum(a.voraussichtlichFertig)}</td></tr>
        ${kv ? `<tr><th>Kostenvoranschlag</th><td>${euro(kv.brutto)} inkl. MwSt.</td></tr>` : ''}
        <tr><th>Aktueller Status</th><td>${esc(findeStatus(app.sd, a.status).name)}</td></tr>
      </tbody>
    </table>
    <p class="klein">Die Uhr wurde bei Annahme fotografisch dokumentiert. Bitte bewahren Sie diesen Schein auf und bringen Sie ihn zur Abholung mit.
      Nicht abgeholte Uhren werden nach 6 Monaten kostenpflichtig eingelagert.</p>
    <div class="unterschriften"><div>Unterschrift Kunde</div><div>Unterschrift Werkstatt</div></div>`, `#/werkstatt/auftrag/${a.id}`);
}
