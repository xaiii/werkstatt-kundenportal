/**
 * ÖFFENTLICHE STARTSEITE der Werkstatt.
 * Leistungen und Preise kommen aus den Stammdaten (stammdaten.json).
 */
import { app } from '../app';
import { abPreis, esc } from '../logik/format';
import { bildQuelle } from '../ui/bilder';

export function seiteStart(ziel: HTMLElement): void {
  const { firma, leistungen, revisionsAblauf, galerie } = app.sd;
  const startLeistungen = leistungen.filter((l) => l.aufStartseite);
  const weitere = leistungen.filter((l) => !l.aufStartseite);

  ziel.innerHTML = `
  <section class="held">
    <div class="held-text">
      <p class="vorzeile">Meisterbetrieb in ${esc(firma.ort)}</p>
      <h1>Zeit verdient Sorgfalt.</h1>
      <p class="einleitung">${esc(firma.untertitel)}. Wir revidieren, reparieren und bereiten Ihre Uhr mit
        handwerklicher Präzision auf – von der Taschenuhr bis zum Chronographen, von der Standuhr bis zur Rolex.</p>
      <div class="knopfleiste">
        <a class="knopf" href="#/anfrage">Kostenvoranschlag anfragen</a>
        <a class="knopf zweit" href="#/verfolgung">Auftrag verfolgen</a>
      </div>
    </div>
    <div class="held-bild" aria-hidden="true">
      <img src="${bildQuelle('demo:held')}" alt="">
    </div>
  </section>

  <section class="bereich" id="leistungen">
    <h2>Leistungen &amp; Preise</h2>
    <p class="einleitung">Transparente Preisrahmen – den genauen Betrag nennen wir Ihnen nach der Befundung
      in einem verbindlichen Kostenvoranschlag, den Sie bequem online freigeben.</p>
    <div class="karten">
      ${startLeistungen
        .map(
          (l) => `<article class="karte leistung">
            <p class="kategorie">${esc(l.kategorie)}</p>
            <h3>${esc(l.name)}</h3>
            <p>${esc(l.beschreibung)}</p>
            <p class="preis">${abPreis(l.preisAb)}</p>
          </article>`,
        )
        .join('')}
    </div>
    <details class="weitere">
      <summary>Alle weiteren Leistungen anzeigen (${weitere.length})</summary>
      <ul class="preisliste">${weitere.map((l) => `<li><span>${esc(l.name)}</span><span>${abPreis(l.preisAb)}</span></li>`).join('')}</ul>
    </details>
    <p class="leise klein">Alle Preise inkl. ${firma.mwstSatz} % MwSt. Ersatzteile nach Aufwand. ${firma.garantieMonate} Monate Garantie auf unsere Arbeit.</p>
  </section>

  <section class="bereich hell">
    <h2>So läuft eine Revision ab</h2>
    <ol class="ablauf">
      ${revisionsAblauf.map((s, i) => `<li><span class="nr">${i + 1}</span><div><h3>${esc(s.titel)}</h3><p>${esc(s.text)}</p></div></li>`).join('')}
    </ol>
    <p class="mitte"><a class="knopf zweit" href="#/verfolgung">Jeden Schritt online mitverfolgen →</a></p>
  </section>

  <section class="bereich">
    <h2>Vorher &amp; Nachher</h2>
    <div class="galerie">
      ${galerie
        .map(
          (g) => `<figure class="vorher-nachher">
            <div class="paar">
              <img src="${bildQuelle(`demo:${g.motiv}-vorher`)}" alt="${esc(g.titel)} vorher" loading="lazy">
              <img src="${bildQuelle(`demo:${g.motiv}-nachher`)}" alt="${esc(g.titel)} nachher" loading="lazy">
            </div>
            <figcaption><strong>${esc(g.titel)}</strong><br>${esc(g.text)}</figcaption>
          </figure>`,
        )
        .join('')}
    </div>
  </section>

  <section class="bereich hell" id="kontakt">
    <div class="zweispaltig">
      <div>
        <h2>Kontakt</h2>
        <p><strong>${esc(firma.name)}</strong><br>${esc(firma.strasse)}<br>${esc(firma.plz)} ${esc(firma.ort)}</p>
        <p>Telefon: <a href="tel:${esc(firma.telefon.replace(/\s/g, ''))}">${esc(firma.telefon)}</a><br>
           E-Mail: <a href="mailto:${esc(firma.email)}">${esc(firma.email)}</a><br>
           WhatsApp: <a href="https://wa.me/${esc(firma.whatsapp)}" target="_blank" rel="noopener">Nachricht schreiben</a></p>
        <h3>Öffnungszeiten</h3>
        <ul class="schlicht">${firma.oeffnungszeiten.map((z) => `<li>${esc(z)}</li>`).join('')}</ul>
      </div>
      <div>
        <h2>Anfahrt</h2>
        <div class="karte-platzhalter" role="img" aria-label="Platzhalter für eine Karte">
          <svg viewBox="0 0 300 180" aria-hidden="true"><rect width="300" height="180" fill="#ece6dc"/>
            <path d="M0 120 L300 70" stroke="#fff" stroke-width="14"/><path d="M120 0 L170 180" stroke="#fff" stroke-width="10"/>
            <path d="M0 40 Q150 60 300 20" stroke="#fff" stroke-width="6" fill="none"/>
            <circle cx="148" cy="96" r="10" fill="#9a7b4f"/><circle cx="148" cy="96" r="4" fill="#fff"/></svg>
          <p>Kartenplatzhalter – hier kann später z. B. eine OpenStreetMap-Karte eingebunden werden.</p>
        </div>
        <p class="leise">Parkplätze direkt vor dem Haus. Bushaltestelle „Musterplatz“ in 2 Minuten Fußweg.</p>
      </div>
    </div>
  </section>`;
}
