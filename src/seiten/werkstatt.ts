/**
 * WERKSTATT-BACKEND (Demo-Login "knut" oder "david")
 *
 * Schlicht, aber funktional: Auftragsliste mit Volltextsuche, Status ändern,
 * Fotos hochladen (kundensichtbar ja/nein), KV erstellen, Notizen schreiben,
 * Online-Anfragen annehmen. Bei wichtigen Statuswechseln erscheint die
 * Benachrichtigungs-Vorschau (E-Mail / WhatsApp).
 */
import { app } from '../app';
import { datum, datumZeit, esc, euro, heuteIso, zahlAusText } from '../logik/format';
import { berechneSummen, positionsSumme, rundeCent } from '../logik/kosten';
import { findeStatus, istUeberfaellig, statusListe } from '../logik/status';
import { BENACHRICHTIGUNGS_STATUS } from '../logik/nachrichten';
import type { Auftrag, Kunde, KvPosition, KvPositionsArt } from '../typen';
import { $, $$, bildVerkleinern, formularWerte, meldung, optionen } from '../ui/dom';
import { fotoGalerie, fotoVergroesserung, hinweis, nachrichtenVorschau, notizListe, statusBadge } from '../ui/komponenten';
import { sitzung } from '../ui/sitzung';
import { zurAnmeldung } from './login';
import { neuLaden } from '../ui/navigation';

// Filter-Einstellungen bleiben beim Hin- und Herspringen erhalten.
const filter = { suche: '', status: '', nurUeberfaellig: false, ansicht: 'auftraege' as 'auftraege' | 'anfragen' };

function angemeldeteWerkstatt(aktuell: string): string | undefined {
  const s = sitzung();
  if (zurAnmeldung('werkstatt', aktuell, s?.rolle)) return undefined;
  return s?.name;
}

// =====================================================================
// AUFTRAGSLISTE
// =====================================================================

export async function seiteWerkstatt(ziel: HTMLElement): Promise<void> {
  const person = angemeldeteWerkstatt('werkstatt');
  if (!person) return;
  const sd = app.sd;
  const [auftraege, kunden] = await Promise.all([app.repo.listeAuftraege(), app.repo.listeKunden()]);
  const kundeVon = (a: Auftrag) => kunden.find((k) => k.id === a.kundeId);
  const heute = heuteIso();
  const anfragen = auftraege.filter((a) => a.quelle === 'Online-Anfrage' && a.anfrageAngenommen === false && a.status === 'angekuendigt');
  const ueberfaellig = auftraege.filter((a) => istUeberfaellig(a, heute));

  ziel.innerHTML = `
  <section class="bereich breit werkstatt">
    <div class="titelzeile">
      <div><p class="vorzeile">Werkstatt · angemeldet als ${esc(person)}</p><h1>Aufträge</h1></div>
    </div>
    <div class="kennzahlen">
      <div class="kennzahl"><span>${auftraege.filter((a) => !['abgeschlossen', 'storniert', 'abgelehnt'].includes(a.status)).length}</span><small>offene Aufträge</small></div>
      <div class="kennzahl ${ueberfaellig.length ? 'betont' : ''}"><span>${ueberfaellig.length}</span><small>überfällig</small></div>
      <div class="kennzahl"><span>${auftraege.filter((a) => a.status === 'warten_freigabe').length}</span><small>warten auf Freigabe</small></div>
      <div class="kennzahl ${anfragen.length ? 'betont' : ''}"><span>${anfragen.length}</span><small>neue Anfragen</small></div>
    </div>
    <div class="reiter" role="tablist">
      <button role="tab" aria-selected="${filter.ansicht === 'auftraege'}" data-ansicht="auftraege">Alle Aufträge</button>
      <button role="tab" aria-selected="${filter.ansicht === 'anfragen'}" data-ansicht="anfragen">Online-Anfragen (${anfragen.length})</button>
    </div>
    <div data-inhalt></div>
  </section>`;

  const inhalt = $('[data-inhalt]', ziel);

  const listeZeichnen = () => {
    const q = filter.suche.toLowerCase().trim();
    const liste = auftraege
      .filter((a) => !filter.status || a.status === filter.status)
      .filter((a) => !filter.nurUeberfaellig || istUeberfaellig(a, heute))
      .filter((a) => {
        if (!q) return true;
        const k = kundeVon(a);
        // VOLLTEXTSUCHE über Kunde, Marke, Referenz, Seriennummer, Kommission, Auftragsnummer
        return [a.nummer, a.kommissionsnummer, a.uhr.marke, a.uhr.modell, a.uhr.referenz, a.uhr.seriennummer, k?.name, k?.firma]
          .join(' ').toLowerCase().includes(q);
      })
      .sort((x, y) => Number(istUeberfaellig(y, heute)) - Number(istUeberfaellig(x, heute)) || findeStatus(sd, x.status).nr - findeStatus(sd, y.status).nr);
    $('[data-liste]', inhalt).innerHTML = liste.length === 0 ? hinweis('Keine Aufträge gefunden.') : `
      <div class="tabelle-rahmen"><table class="tabelle auftraege" data-testid="werkstatt-tabelle">
        <thead><tr><th>Auftrag</th><th>Kunde</th><th>Uhr</th><th>Status</th><th>Priorität</th><th>Deadline</th><th>Zuständig</th><th>Lagerort</th></tr></thead>
        <tbody>${liste.map((a) => {
          const k = kundeVon(a);
          const ueber = istUeberfaellig(a, heute);
          return `<tr class="${ueber ? 'ueberfaellig' : ''} klickbar" data-href="#/werkstatt/auftrag/${esc(a.id)}">
            <td data-label="Auftrag" class="nowrap"><a href="#/werkstatt/auftrag/${esc(a.id)}"><strong>${esc(a.nummer)}</strong></a>${a.kommissionsnummer ? `<br><small>${esc(a.kommissionsnummer)}</small>` : ''}</td>
            <td data-label="Kunde">${esc(k?.firma ?? k?.name ?? '–')}<br><small class="leise">${esc(k?.typ ?? '')}</small></td>
            <td data-label="Uhr">${esc(a.uhr.marke)} ${esc(a.uhr.modell)}</td>
            <td data-label="Status">${statusBadge(sd, a.status)}</td>
            <td data-label="Priorität">${a.prioritaet !== 'Normal' ? `<span class="markierung">${esc(a.prioritaet)}</span>` : 'Normal'}</td>
            <td data-label="Deadline">${datum(a.deadline)}${ueber ? ' <span class="markierung">überfällig</span>' : ''}</td>
            <td data-label="Zuständig">${esc(a.zustaendig ?? '–')}</td>
            <td data-label="Lagerort">${esc(a.lagerort ?? '–')}${a.kiste ? ` ${esc(a.kiste)}` : ''}</td>
          </tr>`;
        }).join('')}</tbody></table></div>`;
  };

  const ansichtZeichnen = () => {
    $$('[data-ansicht]', ziel).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.ansicht === filter.ansicht)));
    if (filter.ansicht === 'anfragen') {
      inhalt.innerHTML = anfragen.length === 0 ? hinweis('Keine offenen Online-Anfragen.') : `<div class="karten">${anfragen.map((a) => anfrageKarte(a, kundeVon(a))).join('')}</div>`;
      return;
    }
    inhalt.innerHTML = `
      <div class="werkzeugleiste">
        <label>Suche<input type="search" data-suche value="${esc(filter.suche)}" placeholder="Kunde, Marke, Referenz, Serien-Nr., Kommission, Auftrag …"></label>
        <label>Status<select data-status>${optionen(statusListe(sd).map((s) => s.id), filter.status, 'Alle Status')}</select></label>
        <label class="haken"><input type="checkbox" data-ueberfaellig ${filter.nurUeberfaellig ? 'checked' : ''}><span>nur überfällige</span></label>
      </div>
      <div data-liste></div>`;
    // Status-Auswahl mit lesbaren Namen statt IDs
    $$<HTMLOptionElement>('[data-status] option', inhalt).forEach((o) => { if (o.value) o.textContent = findeStatus(sd, o.value).name; });
    listeZeichnen();
    $<HTMLInputElement>('[data-suche]', inhalt).addEventListener('input', (e) => { filter.suche = (e.target as HTMLInputElement).value; listeZeichnen(); });
    $<HTMLSelectElement>('[data-status]', inhalt).addEventListener('change', (e) => { filter.status = (e.target as HTMLSelectElement).value; listeZeichnen(); });
    $<HTMLInputElement>('[data-ueberfaellig]', inhalt).addEventListener('change', (e) => { filter.nurUeberfaellig = (e.target as HTMLInputElement).checked; listeZeichnen(); });
  };
  ansichtZeichnen();

  ziel.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    const reiter = t.closest<HTMLElement>('[data-ansicht]');
    if (reiter) { filter.ansicht = reiter.dataset.ansicht as typeof filter.ansicht; ansichtZeichnen(); return; }
    const zeile = t.closest<HTMLElement>('tr[data-href]');
    if (zeile && !t.closest('a')) { location.hash = zeile.dataset.href!; return; }
    const annehmen = t.closest<HTMLElement>('[data-annehmen]');
    if (annehmen) {
      const a = await app.dienste.anfrageAnnehmen(annehmen.dataset.annehmen!, person);
      meldung(`Anfrage ${a.nummer} angenommen.`);
      const k = (await app.repo.holeKunde(a.kundeId))!;
      nachrichtenVorschau(app.sd, a, k, 'angenommen');
      document.querySelector('dialog')?.addEventListener('close', () => neuLaden());
      return;
    }
    const ablehnen = t.closest<HTMLElement>('[data-ablehnen]');
    if (ablehnen) {
      const grund = prompt('Grund für die Ablehnung (wird dem Kunden angezeigt):', 'Leider können wir diese Reparatur nicht übernehmen.');
      if (grund === null) return;
      await app.dienste.anfrageAblehnen(ablehnen.dataset.ablehnen!, person, grund);
      meldung('Anfrage abgelehnt.');
      neuLaden();
    }
  });
}

function anfrageKarte(a: Auftrag, k: Kunde | undefined): string {
  return `<article class="karte anfrage" data-testid="anfrage-${esc(a.nummer)}">
    <p class="vorzeile">${esc(a.nummer)} · eingegangen ${datumZeit(a.erstelltAm)}</p>
    <h3>${esc(a.uhr.marke)} ${esc(a.uhr.modell)}</h3>
    <p>${esc(a.uhr.typ)}${a.uhr.antrieb ? ` · ${esc(a.uhr.antrieb)}` : ''}</p>
    <p><strong>Problem:</strong> ${esc(a.befundTags.join(', ') || '–')}${a.befundNotiz ? `<br>${esc(a.befundNotiz)}` : ''}</p>
    <p><strong>Kunde:</strong> ${esc(k?.name)} · ${esc(k?.plz)}<br>${esc(k?.email)} · ${esc(k?.telefon)} (bevorzugt: ${esc(k?.kontaktweg)})</p>
    ${a.wunschtermin ? `<p><strong>Wunschtermin:</strong> ${datum(a.wunschtermin)}</p>` : ''}
    ${a.fotos.length ? fotoGalerie(a.fotos) : ''}
    <div class="knopfleiste">
      <button class="knopf" data-annehmen="${esc(a.id)}">Annehmen</button>
      <button class="knopf zweit" data-ablehnen="${esc(a.id)}">Ablehnen</button>
      <a class="knopf zweit" href="#/werkstatt/auftrag/${esc(a.id)}">Details</a>
    </div>
  </article>`;
}

// =====================================================================
// AUFTRAGSDETAIL
// =====================================================================

export async function seiteWerkstattAuftrag(ziel: HTMLElement, teile: string[]): Promise<void> {
  const person = angemeldeteWerkstatt(`werkstatt/auftrag/${teile[2] ?? ''}`);
  if (!person) return;
  const sd = app.sd;
  const a = await app.repo.holeAuftrag(teile[2] ?? '');
  if (!a) {
    ziel.innerHTML = `<section class="bereich schmal">${hinweis('Auftrag nicht gefunden.', 'warnung')}<p><a href="#/werkstatt">Zur Liste</a></p></section>`;
    return;
  }
  const kunde = (await app.repo.holeKunde(a.kundeId))!;
  const lieferung = a.sammellieferungId ? (await app.repo.listeSammellieferungen()).find((l) => l.id === a.sammellieferungId) : undefined;
  const ueber = istUeberfaellig(a, heuteIso());
  const kvSumme = a.kv ? berechneSummen(a.kv.positionen, sd.firma.mwstSatz) : undefined;

  ziel.innerHTML = `
  <section class="bereich breit werkstatt-detail">
    <p><a href="#/werkstatt">← Alle Aufträge</a></p>
    <div class="titelzeile">
      <div>
        <p class="vorzeile">${esc(a.nummer)}${a.kommissionsnummer ? ` · Kommission ${esc(a.kommissionsnummer)}` : ''}${lieferung ? ` · ${esc(lieferung.bezeichnung)}` : ''}</p>
        <h1>${esc(a.uhr.marke)} ${esc(a.uhr.modell)}</h1>
        <p>${statusBadge(sd, a.status)} ${ueber ? '<span class="markierung">überfällig</span>' : ''} ${a.prioritaet !== 'Normal' ? `<span class="markierung">${esc(a.prioritaet)}</span>` : ''} ${a.garantiefall ? '<span class="markierung">Garantiefall</span>' : ''}</p>
      </div>
      <div class="knopfleiste">
        <a class="knopf zweit" href="#/verfolgung/${esc(a.token)}" target="_blank" rel="noopener">Kundenansicht öffnen</a>
        <a class="knopf zweit" href="#/druck/annahmeschein/${esc(a.id)}">Annahmeschein mit QR</a>
        <button class="knopf zweit" data-nachricht>Benachrichtigung</button>
      </div>
    </div>

    <div class="detail-raster">
      <div class="spalte">
        <div class="karte">
          <h2>Status ändern</h2>
          <form id="status-form" class="formular">
            <label>Neuer Status<select name="status">${statusListe(sd).map((s) => `<option value="${esc(s.id)}" ${s.id === a.status ? 'selected' : ''}>${s.sonder ? '◆ ' : `${s.nr}. `}${esc(s.name)}</option>`).join('')}</select></label>
            <label>Kommentar (intern, optional)<input name="kommentar"></label>
            <button class="knopf" type="submit">Status speichern</button>
          </form>
        </div>

        <div class="karte">
          <h2>Kostenvoranschlag ${a.kv ? `<small class="leise">${esc(a.kv.status)}${a.kv.entscheidung ? ` · ${esc(a.kv.entscheidung.art)} am ${datum(a.kv.entscheidung.datum)}` : ''}</small>` : ''}</h2>
          ${a.kv?.entscheidung?.kommentar ? hinweis(`Kommentar des Kunden: „${esc(a.kv.entscheidung.kommentar)}“`) : ''}
          <form id="kv-form" class="formular">
            <div class="tabelle-rahmen"><table class="tabelle eingabe kv-editor">
              <thead><tr><th>Art</th><th>Bezeichnung</th><th>Menge / Std.</th><th>Einzelpreis netto</th><th class="zahl">Gesamt</th><th></th></tr></thead>
              <tbody data-kv-zeilen></tbody>
              <tfoot data-kv-summen></tfoot>
            </table></div>
            <div class="knopfleiste">
              <label class="inline">Leistung hinzufügen
                <select data-leistung><option value="">– aus Katalog wählen –</option>${sd.leistungen.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('')}</select></label>
              <button type="button" class="knopf zweit" data-kv-plus>+ Freie Position</button>
              ${a.ersatzteile.length ? '<button type="button" class="knopf zweit" data-teile-uebernehmen>Ersatzteile übernehmen</button>' : ''}
            </div>
            <button class="knopf" type="submit">${a.kv ? 'KV aktualisieren' : 'KV erstellen'} &amp; Kunden benachrichtigen</button>
          </form>
          ${a.endbetragBrutto !== undefined && kvSumme ? `<p>Endbetrag: <strong>${euro(a.endbetragBrutto)}</strong> (Abweichung zum KV: ${euro(rundeCent(a.endbetragBrutto - kvSumme.brutto))}) · Rechnung ${esc(a.rechnungsnummer ?? '–')} · ${esc(a.zahlungsstatus ?? '')}</p>` : ''}
        </div>

        <div class="karte">
          <h2>Fotos</h2>
          <form id="foto-form" class="formular inline-formular">
            <label>Kategorie<select name="kategorie">${optionen(sd.fotoKategorien)}</select></label>
            <label>Beschreibung<input name="beschreibung"></label>
            <label class="haken"><input type="checkbox" name="kundensichtbar" checked><span>für Kunde sichtbar</span></label>
            <label class="datei-knopf knopf zweit">Foto hochladen<input type="file" accept="image/*" name="datei" data-foto-datei hidden></label>
          </form>
          <div data-fotos>${fotoGalerie(a.fotos, (f) => `<label class="haken klein"><input type="checkbox" data-sichtbar="${esc(f.id)}" ${f.kundensichtbar ? 'checked' : ''}><span>kundensichtbar</span></label>`)}</div>
        </div>
      </div>

      <div class="spalte">
        <div class="karte">
          <h2>Termine &amp; Organisation</h2>
          <form id="felder-form" class="formular">
            <div class="raster">
              <label>Voraussichtlich fertig<input type="date" name="voraussichtlichFertig" value="${esc(a.voraussichtlichFertig ?? '')}"></label>
              <label>Deadline<input type="date" name="deadline" value="${esc(a.deadline ?? '')}"></label>
              <label>Zuständig<select name="zustaendig">${optionen(sd.mitarbeiter, a.zustaendig, '–')}</select></label>
              <label>Priorität<select name="prioritaet">${optionen(sd.prioritaeten, a.prioritaet)}</select></label>
              <label>Lagerort<select name="lagerort">${optionen(sd.lagerorte, a.lagerort, '–')}</select></label>
              <label>Kiste<input name="kiste" value="${esc(a.kiste ?? '')}" placeholder="K-00"></label>
            </div>
            <button class="knopf zweit" type="submit">Speichern</button>
          </form>
        </div>

        <div class="karte">
          <h2>Kunde</h2>
          <p><strong>${esc(kunde.firma ?? kunde.name)}</strong>${kunde.firma ? `<br>${esc(kunde.name)}` : ''}<br>
            ${esc(kunde.typ)} · bevorzugt: ${esc(kunde.kontaktweg)}<br>
            <a href="mailto:${esc(kunde.email)}">${esc(kunde.email)}</a> · ${esc(kunde.telefon)}<br>${esc(kunde.plz)} ${esc(kunde.ort ?? '')}</p>
          ${kunde.notizIntern ? `<p class="intern">Intern: ${esc(kunde.notizIntern)}</p>` : ''}
        </div>

        <div class="karte">
          <h2>Notizen</h2>
          <form id="notiz-form" class="formular">
            <label>Neue Notiz<textarea name="text" rows="3"></textarea></label>
            <div class="knopfleiste">
              <button class="knopf" name="art" value="kunde">Für Kunden sichtbar speichern</button>
              <button class="knopf zweit" name="art" value="intern">Nur intern speichern</button>
            </div>
          </form>
          <h3>Für Kunden sichtbar</h3>${notizListe(a.notizenKunde)}
          <h3 class="intern-titel">Intern</h3><div class="intern">${notizListe(a.notizenIntern)}</div>
        </div>

        <div class="karte">
          <h2>Uhr &amp; Befund</h2>
          <dl class="liste">
            <dt>Typ / Antrieb</dt><dd>${esc(a.uhr.typ)} · ${esc(a.uhr.antrieb ?? '–')}</dd>
            <dt>Referenz / Serien-Nr.</dt><dd>${esc(a.uhr.referenz ?? '–')} / ${esc(a.uhr.seriennummer ?? '–')}</dd>
            <dt>Kaliber</dt><dd>${esc(a.uhr.kaliber ?? '–')}</dd>
            <dt>Material / Glas / Band</dt><dd>${esc(a.uhr.material ?? '–')} / ${esc(a.uhr.glas ?? '–')} / ${esc(a.uhr.band ?? '–')}</dd>
            <dt>Komplikationen</dt><dd>${esc(a.uhr.komplikationen?.join(', ') || '–')}</dd>
            <dt>Befund</dt><dd>${esc(a.befundTags.join(', ') || '–')}${a.befundNotiz ? `<br><em>${esc(a.befundNotiz)}</em>` : ''}</dd>
            <dt>Lieferumfang</dt><dd>${esc(a.lieferumfang.join(', ') || '–')}</dd>
            <dt>Wert</dt><dd>${a.uhr.wert ? euro(a.uhr.wert) : '–'}</dd>
          </dl>
        </div>

        ${a.ersatzteile.length ? `<div class="karte intern">
          <h2>Ersatzteile (intern)</h2>
          <div class="tabelle-rahmen"><table class="tabelle"><thead><tr><th>Teil</th><th>Status</th><th class="zahl">EK</th><th class="zahl">VK</th></tr></thead>
          <tbody>${a.ersatzteile.map((t) => `<tr><td>${esc(t.bezeichnung)}<br><small>${esc(t.teilenummer ?? '')} · ${esc(t.lieferant ?? '')}</small></td><td>${esc(t.status)}${t.bestelltAm ? `<br><small>bestellt ${datum(t.bestelltAm)}</small>` : ''}</td><td class="zahl">${euro(t.einkaufspreis)}</td><td class="zahl">${euro(t.verkaufspreis)}</td></tr>`).join('')}</tbody></table></div>
        </div>` : ''}

        <div class="karte">
          <h2>Verlauf</h2>
          <ul class="verlauf-liste">${[...a.verlauf].reverse().map((v) => `<li>${statusBadge(sd, v.status)}<br><small>${datumZeit(v.zeit)} · ${esc(v.person)}${v.kommentar ? ` · „${esc(v.kommentar)}“` : ''}</small></li>`).join('')}</ul>
        </div>
      </div>
    </div>
  </section>`;

  // ---------- Status ändern ----------
  $<HTMLFormElement>('#status-form', ziel).addEventListener('submit', async (e) => {
    e.preventDefault();
    const w = formularWerte(e.target as HTMLFormElement);
    const neu = await app.dienste.statusAendern(a.id, String(w.status), person, String(w.kommentar ?? '') || undefined);
    meldung(`Status: ${findeStatus(sd, neu.status).name}`);
    neuLaden();
    if (BENACHRICHTIGUNGS_STATUS.includes(neu.status)) setTimeout(() => nachrichtenVorschau(sd, neu, kunde, neu.status), 60);
  });

  $('[data-nachricht]', ziel).addEventListener('click', () => nachrichtenVorschau(sd, a, kunde, a.status));

  // ---------- Termine & Organisation ----------
  $<HTMLFormElement>('#felder-form', ziel).addEventListener('submit', async (e) => {
    e.preventDefault();
    const w = formularWerte(e.target as HTMLFormElement) as Record<string, string>;
    await app.dienste.felderAendern(a.id, {
      voraussichtlichFertig: w.voraussichtlichFertig || undefined, deadline: w.deadline || undefined,
      zustaendig: w.zustaendig || undefined, lagerort: w.lagerort || undefined, kiste: w.kiste || undefined,
      prioritaet: w.prioritaet as Auftrag['prioritaet'],
    });
    meldung('Gespeichert.');
    neuLaden();
  });

  // ---------- Notizen ----------
  $<HTMLFormElement>('#notiz-form', ziel).addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const art = ((e as SubmitEvent).submitter as HTMLButtonElement | null)?.value === 'intern' ? 'intern' : 'kunde';
    try {
      await app.dienste.notizHinzufuegen(a.id, art, String(new FormData(form).get('text') ?? ''), person);
      meldung(art === 'kunde' ? 'Notiz für den Kunden gespeichert.' : 'Interne Notiz gespeichert.');
      neuLaden();
    } catch (err) { meldung((err as Error).message, 'fehler'); }
  });

  // ---------- Fotos ----------
  fotoVergroesserung($('[data-fotos]', ziel), a.fotos);
  $<HTMLInputElement>('[data-foto-datei]', ziel).addEventListener('change', async (e) => {
    const datei = (e.target as HTMLInputElement).files?.[0];
    if (!datei) return;
    const w = formularWerte($<HTMLFormElement>('#foto-form', ziel));
    try {
      const src = await bildVerkleinern(datei);
      await app.dienste.fotoHinzufuegen(a.id, { kategorie: String(w.kategorie), beschreibung: String(w.beschreibung ?? '') || undefined, kundensichtbar: !!w.kundensichtbar, src });
      meldung('Foto gespeichert.');
      neuLaden();
    } catch (err) { meldung((err as Error).message, 'fehler'); }
  });
  $('[data-fotos]', ziel).addEventListener('change', async (e) => {
    const c = (e.target as HTMLElement).closest<HTMLInputElement>('[data-sichtbar]');
    if (!c) return;
    await app.dienste.fotoSichtbarkeit(a.id, c.dataset.sichtbar!, c.checked);
    meldung(c.checked ? 'Foto ist jetzt für den Kunden sichtbar.' : 'Foto ist jetzt nur intern sichtbar.');
  });

  // ---------- KV-Editor ----------
  kvEditor(ziel, a, kunde, person);
}

function kvEditor(ziel: HTMLElement, a: Auftrag, kunde: Kunde, person: string): void {
  const sd = app.sd;
  const zeilen = $('[data-kv-zeilen]', ziel);
  const summen = $('[data-kv-summen]', ziel);
  const ARTEN: KvPositionsArt[] = ['Arbeit', 'Ersatzteil', 'Pauschale'];

  const zahl = (n: number) => String(n).replace('.', ',');
  const zeileHtml = (p: KvPosition) => `<tr>
    <td><select name="art" aria-label="Art">${optionen(ARTEN, p.art)}</select></td>
    <td><input name="bezeichnung" value="${esc(p.bezeichnung)}" aria-label="Bezeichnung"></td>
    <td><input name="menge" value="${zahl(p.menge)}" inputmode="decimal" aria-label="Menge"></td>
    <td><input name="preis" value="${zahl(p.einzelpreisNetto)}" inputmode="decimal" aria-label="Einzelpreis netto"></td>
    <td class="zahl" data-gesamt></td>
    <td><button type="button" class="knopf-icon" data-kv-weg aria-label="Position entfernen">✕</button></td></tr>`;

  const lesen = (): KvPosition[] =>
    $$('tr', zeilen).map((tr) => ({
      art: $<HTMLSelectElement>('[name=art]', tr).value as KvPositionsArt,
      bezeichnung: $<HTMLInputElement>('[name=bezeichnung]', tr).value.trim(),
      menge: zahlAusText($<HTMLInputElement>('[name=menge]', tr).value),
      einzelpreisNetto: zahlAusText($<HTMLInputElement>('[name=preis]', tr).value),
    }));

  const rechnen = () => {
    const pos = lesen();
    $$('tr', zeilen).forEach((tr, i) => ($('[data-gesamt]', tr).textContent = euro(positionsSumme(pos[i]))));
    const s = berechneSummen(pos, sd.firma.mwstSatz);
    summen.innerHTML = `<tr><td colspan="4">Netto</td><td class="zahl">${euro(s.netto)}</td><td></td></tr>
      <tr><td colspan="4">MwSt. ${sd.firma.mwstSatz} %</td><td class="zahl">${euro(s.mwst)}</td><td></td></tr>
      <tr class="gesamt"><td colspan="4">Brutto</td><td class="zahl" data-testid="kv-brutto">${euro(s.brutto)}</td><td></td></tr>`;
  };
  const hinzufuegen = (p: KvPosition) => { zeilen.insertAdjacentHTML('beforeend', zeileHtml(p)); rechnen(); };

  (a.kv?.positionen ?? []).forEach((p) => zeilen.insertAdjacentHTML('beforeend', zeileHtml(p)));
  rechnen();

  zeilen.addEventListener('input', rechnen);
  zeilen.addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).closest('[data-kv-weg]');
    if (k) { k.closest('tr')!.remove(); rechnen(); }
  });
  $('[data-kv-plus]', ziel).addEventListener('click', () => hinzufuegen({ art: 'Pauschale', bezeichnung: '', menge: 1, einzelpreisNetto: 0 }));
  $<HTMLSelectElement>('[data-leistung]', ziel).addEventListener('change', (e) => {
    const sel = e.target as HTMLSelectElement;
    const l = sd.leistungen.find((x) => x.id === sel.value);
    if (!l) return;
    // Leistungen mit Standardzeit → Arbeitslohn (Std. × Stundensatz), sonst Pauschale.
    if (l.standardMinuten > 0) hinzufuegen({ art: 'Arbeit', bezeichnung: l.name, menge: rundeCent(l.standardMinuten / 60), einzelpreisNetto: sd.firma.stundensatz });
    else hinzufuegen({ art: 'Pauschale', bezeichnung: l.name, menge: 1, einzelpreisNetto: rundeCent(l.preisAb / (1 + sd.firma.mwstSatz / 100)) });
    sel.value = '';
  });
  ziel.querySelector('[data-teile-uebernehmen]')?.addEventListener('click', () => {
    // Verkaufspreise übernehmen – der Einkaufspreis bleibt intern!
    a.ersatzteile.forEach((t) => hinzufuegen({ art: 'Ersatzteil', bezeichnung: t.bezeichnung, menge: t.menge, einzelpreisNetto: t.verkaufspreis }));
  });

  $<HTMLFormElement>('#kv-form', ziel).addEventListener('submit', async (e) => {
    e.preventDefault();
    const pos = lesen().filter((p) => p.bezeichnung && p.menge > 0);
    try {
      const neu = await app.dienste.kvSpeichern(a.id, pos, person);
      meldung('Kostenvoranschlag gespeichert.');
      neuLaden();
      setTimeout(() => nachrichtenVorschau(sd, neu, kunde, 'kv_erstellt'), 60);
    } catch (err) { meldung((err as Error).message, 'fehler'); }
  });
}
