/**
 * Impressum und Datenschutz – PLATZHALTER.
 * Vor dem echten Betrieb unbedingt durch rechtlich geprüfte Texte ersetzen!
 */
import { app } from '../app';
import { esc } from '../logik/format';

export function seiteImpressum(ziel: HTMLElement): void {
  const f = app.sd.firma;
  ziel.innerHTML = `
  <section class="bereich schmal text">
    <h1>Impressum</h1>
    <div class="hinweis hinweis-warnung">Platzhalter – vor Veröffentlichung durch vollständige Angaben ersetzen.</div>
    <p><strong>${esc(f.name)}</strong><br>Inhaber: ${esc(f.inhaber)}<br>${esc(f.strasse)}<br>${esc(f.plz)} ${esc(f.ort)}</p>
    <p>Telefon: ${esc(f.telefon)}<br>E-Mail: ${esc(f.email)}</p>
    <p>Handwerkskammer: [Name der Kammer]<br>Berufsbezeichnung: Uhrmachermeister (verliehen in Deutschland)<br>
      USt-IdNr.: [DE000000000]</p>
    <p>Verantwortlich für den Inhalt: [Name, Anschrift]</p>
  </section>`;
}

export function seiteDatenschutz(ziel: HTMLElement): void {
  ziel.innerHTML = `
  <section class="bereich schmal text">
    <h1>Datenschutzerklärung</h1>
    <div class="hinweis hinweis-warnung">Platzhalter – vor Veröffentlichung durch eine rechtlich geprüfte Datenschutzerklärung ersetzen.</div>
    <h2>Demo-Hinweis</h2>
    <p>Diese Demo speichert alle Eingaben ausschließlich lokal in Ihrem Browser (localStorage). Es werden keine Daten an
      einen Server übertragen. Über „Demo zurücksetzen“ im Seitenfuß werden alle Eingaben gelöscht.</p>
    <h2>Welche Daten verarbeiten wir?</h2>
    <p>Name, Kontaktdaten, Postleitzahl sowie Angaben und Fotos zu Ihrer Uhr – ausschließlich zur Bearbeitung Ihres Auftrags.</p>
    <h2>Ihr Auftragsstatus</h2>
    <p>Den Status Ihres Auftrags sehen nur Sie: über Auftragsnummer und Postleitzahl oder Ihren persönlichen Link.
      Interne Werkstattnotizen, Einkaufspreise und Lagerorte werden im Kundenbereich nie angezeigt.</p>
    <h2>Ihre Rechte</h2>
    <p>Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO).</p>
  </section>`;
}
