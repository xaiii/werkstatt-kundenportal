/**
 * SENDUNGSVERFOLGUNG für Privatkunden + KV-Freigabe.
 *
 * Zwei Wege zum Auftrag:
 *  1. Auftragsnummer + PLZ eingeben
 *  2. Persönlicher Link mit geheimem Token (#/verfolgung/<token>),
 *     z. B. über den QR-Code auf dem Annahmeschein.
 *
 * Angezeigt wird ausschließlich die Kundenansicht (KundenAuftrag) –
 * interne Daten kommen hier gar nicht erst an.
 */
import { app } from '../app';
import { datum, datumZeit, esc, euro } from '../logik/format';
import { kundenZeitleiste } from '../logik/status';
import type { KundenAuftrag } from '../typen';
import { $, formularWerte, meldung } from '../ui/dom';
import { fotoGalerie, fotoVergroesserung, hinweis, kvTabelle, notizListe, zeitleiste } from '../ui/komponenten';
import { DienstFehler } from '../logik/dienste';

export async function seiteVerfolgung(ziel: HTMLElement, teile: string[]): Promise<void> {
  const token = teile[1];
  if (!token) return suchformular(ziel);
  const auftrag = await app.dienste.kundenAuftragPerToken(token);
  if (!auftrag) {
    ziel.innerHTML = `<section class="bereich schmal">${hinweis('Dieser Link ist ungültig oder abgelaufen. Bitte suchen Sie mit Auftragsnummer und Postleitzahl.', 'warnung')}</section>`;
    const unten = document.createElement('div');
    ziel.append(unten);
    return suchformular(unten);
  }
  zeigeAuftrag(ziel, auftrag);
}

function suchformular(ziel: HTMLElement): void {
  ziel.innerHTML = `
  <section class="bereich schmal">
    <p class="vorzeile">Sendungsverfolgung</p>
    <h1>Wo ist meine Uhr?</h1>
    <p class="einleitung">Geben Sie Ihre Auftragsnummer (siehe Annahmeschein oder E-Mail) und Ihre Postleitzahl ein.
      Alternativ scannen Sie den QR-Code auf Ihrem Annahmeschein.</p>
    <form class="formular karte" id="such-form">
      <div class="raster">
        <label>Auftragsnummer<input name="nummer" required placeholder="W-2026-0001" autocomplete="off" autocapitalize="characters"></label>
        <label>Postleitzahl<input name="plz" required inputmode="numeric" maxlength="5" placeholder="47441"></label>
      </div>
      <p class="fehler" data-fehler role="alert" hidden></p>
      <button class="knopf" type="submit">Status anzeigen</button>
    </form>
    <p class="leise klein">Demo: Auftrag <code>W-2026-0018</code> mit PLZ <code>47443</code> (Rolex mit offenem Kostenvoranschlag)
      oder <code>W-2026-0023</code> / <code>47441</code> (Garantiefall).</p>
  </section>`;
  const form = $<HTMLFormElement>('#such-form', ziel);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const w = formularWerte(form);
    const a = await app.dienste.kundenAuftragPerNummerUndPlz(String(w.nummer), String(w.plz));
    if (!a) {
      const f = $('[data-fehler]', form);
      f.hidden = false;
      // Bewusst unspezifisch: Wir verraten nicht, ob es die Nummer gibt.
      f.textContent = 'Kein Auftrag zu dieser Kombination gefunden. Bitte prüfen Sie Auftragsnummer und Postleitzahl.';
      return;
    }
    location.hash = `#/verfolgung/${a.token}`;
  });
}

function zeigeAuftrag(ziel: HTMLElement, a: KundenAuftrag): void {
  const sd = app.sd;
  const schritte = kundenZeitleiste(sd, a.status, a.verlauf);
  const kvOffen = a.kv?.status === 'offen' && ['kv_erstellt', 'warten_freigabe'].includes(a.status);
  const uhrName = `${a.uhr.marke} ${a.uhr.modell}`.trim();

  ziel.innerHTML = `
  <section class="bereich schmal verfolgung" data-testid="verfolgung">
    <p class="vorzeile">Auftrag ${esc(a.nummer)}${a.kommissionsnummer ? ` · Kommission ${esc(a.kommissionsnummer)}` : ''}</p>
    <h1>${esc(uhrName)}</h1>
    ${a.uhr.referenz ? `<p class="leise">Referenz ${esc(a.uhr.referenz)}</p>` : ''}

    <div class="status-karte ${a.sonderstatus ? 'sonder' : ''}">
      <p class="status-name" data-testid="status-name">${esc(a.statusName)}</p>
      <p>${esc(a.statusText)}</p>
      <dl class="eckdaten">
        <div><dt>Eingegangen am</dt><dd>${datum(a.erstelltAm)}</dd></div>
        <div><dt>Voraussichtlich fertig</dt><dd>${['fertig', 'abgeschlossen'].includes(a.status) ? 'fertig ✓' : datum(a.voraussichtlichFertig)}</dd></div>
        ${a.garantieBis ? `<div><dt>Garantie bis</dt><dd>${datum(a.garantieBis)}</dd></div>` : ''}
        ${a.endbetragBrutto !== undefined ? `<div><dt>Endbetrag</dt><dd>${euro(a.endbetragBrutto)}</dd></div>` : ''}
      </dl>
    </div>

    ${kvOffen ? `<div class="hinweis hinweis-warnung"><strong>Ihre Freigabe wird benötigt:</strong> Bitte prüfen Sie unten den Kostenvoranschlag.</div>` : ''}

    <h2>Fortschritt</h2>
    ${zeitleiste(schritte)}

    ${a.kv ? `
      <h2 id="kv">Kostenvoranschlag <small class="leise">vom ${datum(a.kv.erstelltAm)}</small></h2>
      ${kvTabelle(a.kv.positionen, a.kv.summe, sd.firma.mwstSatz)}
      ${kvOffen ? kvFormular() : kvEntscheidung(a)}` : ''}

    <h2>Fotos</h2>
    <div data-fotos>${fotoGalerie(a.fotos)}</div>

    <h2>Nachrichten der Werkstatt</h2>
    ${notizListe(a.notizen, 'Noch keine Nachrichten.')}

    <details class="verlauf">
      <summary>Kompletter Verlauf (${a.verlauf.length} Einträge)</summary>
      <ul>${[...a.verlauf].reverse().map((v) => `<li><span>${datumZeit(v.zeit)}</span> ${esc(v.statusName)}</li>`).join('')}</ul>
    </details>

    <p class="leise klein">Fragen? Rufen Sie uns an unter ${esc(sd.firma.telefon)} oder schreiben Sie an
      <a href="mailto:${esc(sd.firma.email)}?subject=${encodeURIComponent('Auftrag ' + a.nummer)}">${esc(sd.firma.email)}</a>.</p>
  </section>`;

  fotoVergroesserung($('[data-fotos]', ziel), a.fotos);

  if (kvOffen) {
    const form = $<HTMLFormElement>('#kv-form', ziel);
    form.addEventListener('click', async (e) => {
      const knopf = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-entscheidung]');
      if (!knopf) return;
      e.preventDefault();
      const entscheidung = knopf.dataset.entscheidung as 'freigeben' | 'ablehnen';
      if (entscheidung === 'ablehnen' && !confirm('Möchten Sie den Kostenvoranschlag wirklich ablehnen? Ihre Uhr wird dann unrepariert zurückgegeben.')) return;
      try {
        const neu = await app.dienste.kvEntscheiden(a.token, entscheidung, String(new FormData(form).get('kommentar') ?? ''));
        meldung(entscheidung === 'freigeben' ? 'Vielen Dank! Ihre Freigabe ist bei uns eingegangen.' : 'Ihre Ablehnung wurde gespeichert.');
        zeigeAuftrag(ziel, neu);
        document.getElementById('kv')?.scrollIntoView();
      } catch (err) {
        meldung(err instanceof DienstFehler ? err.message : 'Fehler beim Speichern.', 'fehler');
      }
    });
  }
}

function kvFormular(): string {
  return `
    <form class="formular karte kv-entscheidung" id="kv-form">
      <label>Anmerkung an die Werkstatt (optional)
        <textarea name="kommentar" rows="3" placeholder="z. B. Bitte nur leicht polieren."></textarea></label>
      <div class="knopfleiste">
        <button class="knopf" data-entscheidung="freigeben">Kostenvoranschlag freigeben</button>
        <button class="knopf warnung" data-entscheidung="ablehnen">Ablehnen – Uhr unrepariert zurück</button>
      </div>
      <p class="leise klein">Mit der Freigabe beauftragen Sie uns verbindlich mit den aufgeführten Arbeiten.</p>
    </form>`;
}

function kvEntscheidung(a: KundenAuftrag): string {
  const e = a.kv?.entscheidung;
  if (!e) return '<p class="leise">Der Kostenvoranschlag wird gerade erstellt bzw. ist noch nicht zur Freigabe bereit.</p>';
  const ok = a.kv!.status === 'freigegeben';
  return hinweis(
    `<strong>${ok ? 'Freigegeben' : 'Abgelehnt'}</strong> am ${datum(e.datum)} (${esc(e.art)})${e.kommentar ? `<br>Ihre Anmerkung: „${esc(e.kommentar)}“` : ''}`,
    ok ? 'erfolg' : 'warnung',
  );
}

