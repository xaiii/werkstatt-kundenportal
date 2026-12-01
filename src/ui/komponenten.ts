/**
 * Wiederverwendbare Bausteine (Komponenten) für mehrere Seiten.
 * Jede Funktion liefert ein Stück HTML als Text zurück.
 */
import type { Auftrag, Foto, Kunde, KvPosition, Notiz, Stammdaten, Summen } from '../typen';
import { datum, datumZeit, esc, euro } from '../logik/format';
import { positionsSumme } from '../logik/kosten';
import { findeStatus, type ZeitleistenSchritt } from '../logik/status';
import { erzeugeNachricht } from '../logik/nachrichten';
import { bildQuelle } from './bilder';
import { dialog, kopieren, meldung, verfolgungsLink } from './dom';

/** Farbiges Status-Etikett (intern mit allen 14 Status). */
export function statusBadge(sd: Stammdaten, statusId: string, text?: string): string {
  const s = findeStatus(sd, statusId);
  return `<span class="badge" style="--farbe:${s.farbe}">${esc(text ?? s.name)}</span>`;
}

/** Fortschritts-Zeitleiste für Kunden. */
export function zeitleiste(schritte: ZeitleistenSchritt[]): string {
  return `<ol class="zeitleiste">${schritte
    .map(
      (s) => `<li class="schritt ${s.zustand}" ${s.zustand === 'aktuell' ? 'aria-current="step"' : ''}>
        <span class="punkt" aria-hidden="true">${s.zustand === 'erledigt' ? '✓' : ''}</span>
        <div><strong>${esc(s.name)}</strong>
        <small>${s.erreichtAm ? datum(s.erreichtAm) : s.zustand === 'offen' ? '' : esc(s.beschreibung)}</small></div>
      </li>`,
    )
    .join('')}</ol>`;
}

/** Bildergalerie; Klick öffnet das Bild groß. */
export function fotoGalerie(fotos: Foto[], optionenHtml?: (f: Foto) => string): string {
  if (fotos.length === 0) return '<p class="leise">Noch keine Fotos vorhanden.</p>';
  return `<div class="fotos">${fotos
    .map(
      (f) => `<figure class="foto">
        <button class="foto-knopf" data-gross="${esc(f.id)}" aria-label="Foto vergrößern">
          <img src="${esc(bildQuelle(f.src))}" alt="${esc(f.beschreibung ?? f.kategorie)}" loading="lazy"></button>
        <figcaption><span class="kategorie">${esc(f.kategorie)}</span> · ${datum(f.zeit)}
          ${f.beschreibung ? `<br>${esc(f.beschreibung)}` : ''}${optionenHtml ? optionenHtml(f) : ''}</figcaption>
      </figure>`,
    )
    .join('')}</div>`;
}

/** Klick auf ein Foto → großes Bild im Dialog. */
export function fotoVergroesserung(wurzel: HTMLElement, fotos: Foto[]): void {
  wurzel.addEventListener('click', (e) => {
    const knopf = (e.target as HTMLElement).closest<HTMLElement>('[data-gross]');
    if (!knopf) return;
    const f = fotos.find((x) => x.id === knopf.dataset.gross);
    if (f) dialog(`${f.kategorie} · ${datum(f.zeit)}`, `<img class="foto-gross" src="${esc(bildQuelle(f.src))}" alt="${esc(f.beschreibung ?? '')}"><p>${esc(f.beschreibung ?? '')}</p>`);
  });
}

/** Tabelle der KV-Positionen mit Netto/MwSt/Brutto. */
export function kvTabelle(positionen: KvPosition[], summe: Summen, mwstSatz: number): string {
  return `<div class="tabelle-rahmen"><table class="tabelle kv">
    <thead><tr><th>Position</th><th class="zahl">Menge</th><th class="zahl">Einzelpreis</th><th class="zahl">Gesamt</th></tr></thead>
    <tbody>${positionen
      .map(
        (p) => `<tr><td>${esc(p.bezeichnung)}<br><small class="leise">${esc(p.art)}</small></td>
          <td class="zahl">${p.art === 'Arbeit' ? `${String(p.menge).replace('.', ',')} Std.` : String(p.menge).replace('.', ',')}</td>
          <td class="zahl">${euro(p.einzelpreisNetto)}</td><td class="zahl">${euro(positionsSumme(p))}</td></tr>`,
      )
      .join('')}</tbody>
    <tfoot>
      <tr><td colspan="3">Summe netto</td><td class="zahl">${euro(summe.netto)}</td></tr>
      <tr><td colspan="3">zzgl. ${mwstSatz} % MwSt.</td><td class="zahl">${euro(summe.mwst)}</td></tr>
      <tr class="gesamt"><td colspan="3">Gesamtbetrag</td><td class="zahl">${euro(summe.brutto)}</td></tr>
    </tfoot></table></div>`;
}

export function notizListe(notizen: Notiz[], leerText = 'Keine Notizen.'): string {
  if (notizen.length === 0) return `<p class="leise">${esc(leerText)}</p>`;
  return `<ul class="notizen">${[...notizen]
    .reverse()
    .map((n) => `<li><p>${esc(n.text)}</p><small>${esc(n.autor)} · ${datumZeit(n.zeit)}</small></li>`)
    .join('')}</ul>`;
}

/**
 * BENACHRICHTIGUNGS-VORSCHAU: zeigt die fertig formulierte Nachricht
 * mit Knöpfen zum Kopieren, für E-Mail (mailto:) und WhatsApp (wa.me).
 */
export function nachrichtenVorschau(sd: Stammdaten, auftrag: Auftrag, kunde: Kunde, vorlagenId: string): void {
  const n = erzeugeNachricht(sd, auftrag, kunde, vorlagenId, verfolgungsLink(auftrag.token));
  const d = dialog('Benachrichtigung an den Kunden', `
    <p class="leise">Statuswechsel: <strong>${esc(findeStatus(sd, auftrag.status).name)}</strong>.
      Bevorzugter Kontaktweg des Kunden: <strong>${esc(kunde.kontaktweg)}</strong>. Es wird nichts automatisch versendet.</p>
    <label>An<input readonly value="${esc(kunde.name)} – ${esc(kunde.email)} / ${esc(kunde.telefon)}"></label>
    <label>Betreff<input readonly value="${esc(n.betreff)}"></label>
    <label>Nachricht<textarea readonly rows="11" data-text>${esc(n.text)}</textarea></label>
    <div class="knopfleiste">
      <button class="knopf" data-kopieren>Text kopieren</button>
      <a class="knopf zweit" href="${esc(n.mailtoLink)}">Per E-Mail öffnen</a>
      <a class="knopf zweit" href="${esc(n.whatsappLink)}" target="_blank" rel="noopener">Per WhatsApp öffnen</a>
    </div>`);
  d.querySelector('[data-kopieren]')!.addEventListener('click', async () => {
    meldung((await kopieren(n.betreff + '\n\n' + n.text)) ? 'Nachricht kopiert.' : 'Kopieren nicht möglich.', 'ok');
  });
}

/** Leerer Zustand / Hinweis-Box. */
export function hinweis(text: string, art: 'info' | 'warnung' | 'erfolg' = 'info'): string {
  return `<div class="hinweis hinweis-${art}">${text}</div>`;
}
