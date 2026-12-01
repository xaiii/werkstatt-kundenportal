/**
 * ONLINE-ANFRAGE / Kostenvoranschlag anfragen.
 * Erzeugt einen Auftrag mit Status "Angekündigt" und zeigt dem Kunden
 * direkt seine Auftragsnummer und den persönlichen Verfolgungs-Link.
 */
import { app } from '../app';
import { esc, heuteIso } from '../logik/format';
import type { Kunde } from '../typen';
import { $, bildVerkleinern, formularWerte, meldung, optionen, verfolgungsLink } from '../ui/dom';
import { qrDatenUrl } from '../ui/qr';

export function seiteAnfrage(ziel: HTMLElement): void {
  const sd = app.sd;
  ziel.innerHTML = `
  <section class="bereich schmal">
    <p class="vorzeile">Unverbindlich &amp; kostenlos</p>
    <h1>Kostenvoranschlag anfragen</h1>
    <p class="einleitung">Beschreiben Sie kurz Ihre Uhr und das Problem. Sie erhalten sofort eine Auftragsnummer,
      mit der Sie den Fortschritt jederzeit online verfolgen können.</p>

    <form class="formular" id="anfrage-form" novalidate>
      <fieldset>
        <legend>Ihre Uhr</legend>
        <div class="raster">
          <label>Uhrentyp<select name="uhrentyp">${optionen(sd.uhrentypen, 'Armbanduhr')}</select></label>
          <label>Marke *<input name="marke" list="marken" required placeholder="z. B. Omega" autocomplete="off"></label>
          <datalist id="marken">${sd.marken.map((m) => `<option value="${esc(m)}">`).join('')}</datalist>
          <label>Modell<input name="modell" placeholder="z. B. Speedmaster"></label>
          <label>Antrieb<select name="antrieb">${optionen(sd.antriebe, undefined, 'Bitte wählen / weiß nicht')}</select></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Was ist das Problem?</legend>
        <div class="chips" role="group" aria-label="Problem auswählen">
          ${sd.befundTags.map((t, i) => `<label class="chip"><input type="checkbox" name="tags[]" value="${esc(t)}" id="tag-${i}"><span>${esc(t)}</span></label>`).join('')}
        </div>
        <label>Beschreibung<textarea name="beschreibung" rows="4" placeholder="z. B. Die Uhr geht seit einigen Wochen etwa eine Minute pro Tag nach."></textarea></label>
        <label>Fotos (optional, max. 4)
          <input type="file" name="fotos" accept="image/*" multiple data-fotos></label>
        <div class="foto-vorschau" data-vorschau></div>
      </fieldset>

      <fieldset>
        <legend>Ihre Kontaktdaten</legend>
        <div class="raster">
          <label>Name *<input name="name" required autocomplete="name"></label>
          <label>E-Mail *<input name="email" type="email" required autocomplete="email"></label>
          <label>Telefon<input name="telefon" type="tel" autocomplete="tel"></label>
          <label>Postleitzahl *<input name="plz" required inputmode="numeric" pattern="\\d{5}" maxlength="5" autocomplete="postal-code">
            <small>Wird zusammen mit der Auftragsnummer zur Verfolgung benötigt.</small></label>
          <label>Bevorzugter Kontaktweg<select name="kontaktweg">${optionen(sd.kontaktwege, 'E-Mail')}</select></label>
          <label>Wunschtermin für Abgabe<input name="wunschtermin" type="date" min="${heuteIso()}"></label>
        </div>
        <label class="haken"><input type="checkbox" name="einwilligung" required>
          <span>Ich bin einverstanden, dass meine Angaben zur Bearbeitung der Anfrage gespeichert werden (<a href="#/datenschutz">Datenschutz</a>). *</span></label>
      </fieldset>
      <p class="fehler" data-fehler role="alert" hidden></p>
      <button class="knopf gross" type="submit">Anfrage senden</button>
    </form>
    <div id="anfrage-erfolg"></div>
  </section>`;

  const form = $<HTMLFormElement>('#anfrage-form', ziel);
  const fotos: string[] = [];

  // Foto-Upload mit Vorschau
  $<HTMLInputElement>('[data-fotos]', form).addEventListener('change', async (e) => {
    const dateien = Array.from((e.target as HTMLInputElement).files ?? []).slice(0, 4 - fotos.length);
    for (const d of dateien) {
      try { fotos.push(await bildVerkleinern(d, 900)); } catch (err) { meldung((err as Error).message, 'fehler'); }
    }
    $('[data-vorschau]', form).innerHTML = fotos.map((src) => `<img src="${src}" alt="Vorschau">`).join('');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const w = formularWerte(form);
    const fehler = $('[data-fehler]', form);
    const fehlt: string[] = [];
    if (!String(w.marke ?? '').trim()) fehlt.push('Marke');
    if (!String(w.name ?? '').trim()) fehlt.push('Name');
    if (!/^\S+@\S+\.\S+$/.test(String(w.email ?? ''))) fehlt.push('gültige E-Mail');
    if (!/^\d{5}$/.test(String(w.plz ?? '').trim())) fehlt.push('5-stellige PLZ');
    if (!w.einwilligung) fehlt.push('Einwilligung zum Datenschutz');
    if (fehlt.length) {
      fehler.hidden = false;
      fehler.textContent = 'Bitte ergänzen: ' + fehlt.join(', ') + '.';
      return;
    }
    fehler.hidden = true;
    const erg = await app.dienste.anfrageAnlegen({
      name: String(w.name), email: String(w.email), telefon: String(w.telefon ?? ''), plz: String(w.plz),
      kontaktweg: String(w.kontaktweg) as Kunde['kontaktweg'], uhrentyp: String(w.uhrentyp), marke: String(w.marke),
      modell: String(w.modell ?? ''), antrieb: String(w.antrieb ?? ''), problemTags: (w.tags as string[]) ?? [],
      beschreibung: String(w.beschreibung ?? ''), wunschtermin: String(w.wunschtermin ?? ''), fotos,
    });
    const link = verfolgungsLink(erg.token);
    form.hidden = true;
    $('#anfrage-erfolg', ziel).innerHTML = `
      <div class="erfolg-box" data-testid="anfrage-erfolg">
        <h2>Vielen Dank für Ihre Anfrage!</h2>
        <p>Ihre Auftragsnummer lautet</p>
        <p class="auftragsnummer">${esc(erg.nummer)}</p>
        <p>Wir prüfen Ihre Anfrage und melden uns per ${esc(String(w.kontaktweg))}. Den Stand können Sie jederzeit
          mit Auftragsnummer und Postleitzahl oder über diesen persönlichen Link verfolgen:</p>
        <img class="qr" src="${await qrDatenUrl(link)}" alt="QR-Code zum Verfolgungs-Link">
        <p><a class="knopf" href="#/verfolgung/${esc(erg.token)}">Status jetzt ansehen</a></p>
        <p class="leise klein">Bitte bewahren Sie den Link vertraulich auf – er führt direkt zu Ihrem Auftrag.</p>
      </div>`;
    window.scrollTo(0, 0);
  });
}
