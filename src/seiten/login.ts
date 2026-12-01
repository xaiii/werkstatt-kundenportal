/**
 * DEMO-ANMELDUNG für Geschäftskunden und Werkstatt.
 */
import { esc } from '../logik/format';
import { $, formularWerte } from '../ui/dom';
import { DEMO_ZUGAENGE, anmelden } from '../ui/sitzung';

export function seiteLogin(ziel: HTMLElement, _teile: string[], abfrage: URLSearchParams): void {
  const weiter = abfrage.get('ziel') ?? '';
  const vorschlag = weiter.startsWith('werkstatt') ? 'knut' : weiter.startsWith('portal') ? 'feinart' : '';
  ziel.innerHTML = `
  <section class="bereich schmal">
    <p class="vorzeile">${weiter.startsWith('werkstatt') ? 'Werkstatt' : 'Geschäftskunden'}</p>
    <h1>Anmelden</h1>
    <form class="formular karte" id="login-form">
      <label>Benutzername<input name="benutzer" value="${esc(vorschlag)}" autocomplete="username" required></label>
      <label>Passwort<input name="passwort" type="password" autocomplete="current-password" required></label>
      <p class="fehler" data-fehler role="alert" hidden>Benutzername oder Passwort ist falsch.</p>
      <button class="knopf" type="submit">Anmelden</button>
    </form>
    <div class="hinweis hinweis-info">
      <strong>Demo-Zugänge</strong> (Passwort jeweils <code>demo</code>):
      <ul>${DEMO_ZUGAENGE.map((z) => `<li><code>${esc(z.benutzer)}</code> – ${esc(z.beschreibung)}</li>`).join('')}</ul>
    </div>
  </section>`;
  const form = $<HTMLFormElement>('#login-form', ziel);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const w = formularWerte(form);
    const s = anmelden(String(w.benutzer), String(w.passwort));
    if (!s) {
      $('[data-fehler]', form).hidden = false;
      return;
    }
    const passend = s.rolle === 'werkstatt' ? 'werkstatt' : 'portal';
    location.hash = '#/' + (weiter.startsWith(passend) ? weiter : passend);
  });
}

/** Leitet zur Anmeldung um, wenn die Rolle nicht passt. Gibt true zurück, wenn umgeleitet wurde. */
export function zurAnmeldung(rolle: 'werkstatt' | 'geschaeftskunde', aktuell: string, istRolle: string | undefined): boolean {
  if (istRolle === rolle) return false;
  location.hash = `#/login?ziel=${encodeURIComponent(aktuell)}`;
  return true;
}
