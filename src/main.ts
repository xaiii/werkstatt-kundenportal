/**
 * EINSTIEGSPUNKT der Anwendung.
 *
 * Die Seite ist eine "Single Page App": Es gibt nur eine index.html.
 * Welche Seite angezeigt wird, steht in der Adresse hinter dem #,
 * z. B. …/#/verfolgung oder …/#/werkstatt/auftrag/a-001.
 * Das funktioniert auf GitHub Pages ohne jede Server-Konfiguration.
 */
import './styles.css';
import { app } from './app';
import { esc } from './logik/format';
import { abmelden, sitzung } from './ui/sitzung';
import { meldung } from './ui/dom';
import { setzeNeuZeichnen } from './ui/navigation';
import { seiteStart } from './seiten/start';
import { seiteAnfrage } from './seiten/anfrage';
import { seiteVerfolgung } from './seiten/verfolgung';
import { seiteLogin } from './seiten/login';
import { seitePortal } from './seiten/portal';
import { seiteWerkstatt, seiteWerkstattAuftrag } from './seiten/werkstatt';
import { seiteImpressum, seiteDatenschutz } from './seiten/rechtliches';
import { seiteAnnahmeschein, seiteEtiketten, seiteLieferschein } from './seiten/druck';

/** Eine Seite bekommt den Inhaltsbereich und die Teile der Adresse. */
export type Seite = (ziel: HTMLElement, teile: string[], abfrage: URLSearchParams) => Promise<void> | void;

/** ROUTEN: erster Teil der Adresse → Seite. */
const routen: Record<string, Seite> = {
  '': seiteStart,
  leistungen: seiteStart,
  anfrage: seiteAnfrage,
  verfolgung: seiteVerfolgung,
  login: seiteLogin,
  portal: seitePortal,
  werkstatt: (z, t) => (t[1] === 'auftrag' ? seiteWerkstattAuftrag(z, t) : seiteWerkstatt(z)),
  druck: (z, t, q) => (t[1] === 'annahmeschein' ? seiteAnnahmeschein(z, t) : t[1] === 'etiketten' ? seiteEtiketten(z, t) : seiteLieferschein(z, t, q)),
  impressum: seiteImpressum,
  datenschutz: seiteDatenschutz,
};

function kopfZeichnen(aktiv: string): void {
  const s = sitzung();
  const link = (href: string, text: string, key: string) =>
    `<a href="#/${href}" class="${aktiv === key ? 'aktiv' : ''}" ${aktiv === key ? 'aria-current="page"' : ''}>${text}</a>`;
  document.getElementById('kopf')!.innerHTML = `
    <div class="kopf-innen">
      <a class="logo" href="#/" aria-label="${esc(app.sd.firma.name)} – Startseite">
        <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20V9M20 20l7 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        <span><strong>Uhrmacherwerkstatt</strong> Moers</span>
      </a>
      <button class="menue-knopf" aria-expanded="false" aria-controls="hauptmenue">Menü</button>
      <nav id="hauptmenue" aria-label="Hauptmenü">
        ${link('leistungen', 'Leistungen', 'leistungen')}
        ${link('anfrage', 'Anfrage', 'anfrage')}
        ${link('verfolgung', 'Auftrag verfolgen', 'verfolgung')}
        ${link('portal', 'Geschäftskunden', 'portal')}
        ${link('werkstatt', 'Werkstatt', 'werkstatt')}
        ${s ? `<button class="link-knopf" data-abmelden>Abmelden (${esc(s.name)})</button>` : ''}
      </nav>
    </div>`;
  const knopf = document.querySelector<HTMLButtonElement>('.menue-knopf')!;
  knopf.onclick = () => {
    const offen = document.body.classList.toggle('menue-offen');
    knopf.setAttribute('aria-expanded', String(offen));
  };
  document.querySelector('[data-abmelden]')?.addEventListener('click', () => {
    abmelden();
    meldung('Sie wurden abgemeldet.');
    location.hash = '#/';
  });
}

function fussZeichnen(): void {
  const f = app.sd.firma;
  document.getElementById('fuss')!.innerHTML = `
    <div class="fuss-innen">
      <div><strong>${esc(f.name)}</strong><br>${esc(f.strasse)}<br>${esc(f.plz)} ${esc(f.ort)}</div>
      <div>Telefon ${esc(f.telefon)}<br><a href="mailto:${esc(f.email)}">${esc(f.email)}</a></div>
      <div><a href="#/impressum">Impressum</a> · <a href="#/datenschutz">Datenschutz</a><br>
        <button class="link-knopf" data-reset title="Alle Änderungen verwerfen und Demo-Daten neu laden">Demo zurücksetzen</button></div>
    </div>
    <p class="demo-hinweis">Demo-Prototyp mit erfundenen Daten – keine echte Werkstatt, keine echten Kundendaten.</p>`;
  document.querySelector('[data-reset]')!.addEventListener('click', async () => {
    if (!confirm('Alle Änderungen der Demo verwerfen?')) return;
    await app.repo.zuruecksetzen();
    meldung('Demo-Daten wurden zurückgesetzt.');
    zeigen();
  });
}

/** Liest die Adresse und zeigt die passende Seite. */
async function zeigen(): Promise<void> {
  const roh = location.hash.replace(/^#\/?/, '');
  const [pfad, query = ''] = roh.split('?');
  const teile = pfad.split('/').filter(Boolean).map(decodeURIComponent);
  const seite = routen[teile[0] ?? ''];
  // Jede Seite bekommt einen FRISCHEN Container. So bleiben keine alten
  // Ereignis-Listener (Klick-Handler) von der vorherigen Ansicht hängen.
  const ziel = document.createElement('div');
  document.getElementById('inhalt')!.replaceChildren(ziel);
  document.body.classList.remove('menue-offen', 'druckmodus');
  kopfZeichnen(teile[0] ?? '');
  if (!seite) {
    ziel.innerHTML = `<section class="bereich schmal"><h1>Seite nicht gefunden</h1><p><a href="#/">Zur Startseite</a></p></section>`;
    return;
  }
  ziel.innerHTML = '<p class="laden">Wird geladen …</p>';
  try {
    await seite(ziel, teile, new URLSearchParams(query));
  } catch (e) {
    console.error(e);
    ziel.innerHTML = `<section class="bereich schmal"><h1>Es ist ein Fehler aufgetreten</h1><p>${esc((e as Error).message)}</p></section>`;
  }
  // Sprungziel innerhalb der Startseite (z. B. #/leistungen)
  if (teile[0] === 'leistungen') document.getElementById('leistungen')?.scrollIntoView();
  else if (!query.includes('nichtScrollen')) window.scrollTo(0, 0);
}


setzeNeuZeichnen(() => void zeigen());
window.addEventListener('hashchange', () => void zeigen());
fussZeichnen();
void zeigen();
