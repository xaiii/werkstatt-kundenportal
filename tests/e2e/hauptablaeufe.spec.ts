/**
 * END-TO-END-TESTS: Playwright bedient die fertige Webseite wie ein Mensch
 * und prüft alle Hauptabläufe. Nebenbei entstehen die Screenshots in
 * docs/screenshots (für README und Doku).
 *
 * Start: npm run test:e2e
 */
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';

const BILDER = 'docs/screenshots';
fs.mkdirSync(BILDER, { recursive: true });

async function foto(page: Page, name: string, ganzeSeite = false) {
  await page.waitForTimeout(150); // Animationen/Bilder abwarten
  await page.screenshot({ path: `${BILDER}/${name}.png`, fullPage: ganzeSeite });
}

async function anmelden(page: Page, benutzer: string, ziel: string) {
  await page.goto(`./#/login?ziel=${ziel}`);
  await page.getByLabel('Benutzername').fill(benutzer);
  await page.getByLabel('Passwort').fill('demo');
  await page.getByRole('button', { name: 'Anmelden' }).click();
}

test.use({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });

test.beforeEach(async ({ page }) => {
  // Bestätigungsdialoge (confirm/prompt) automatisch mit OK beantworten
  page.on('dialog', (d) => d.accept());
  const fehler: string[] = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  (page as Page & { fehler?: string[] }).fehler = fehler;
});

test.afterEach(async ({ page }) => {
  expect((page as Page & { fehler?: string[] }).fehler, 'JavaScript-Fehler auf der Seite').toEqual([]);
});

test('Startseite zeigt Leistungen mit Preisen aus den Stammdaten', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Zeit verdient Sorgfalt.' })).toBeVisible();
  const leistungen = page.locator('#leistungen');
  await expect(leistungen.getByText('Vollrevision / Service')).toBeVisible();
  await expect(leistungen.getByText('ab 380 €')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'So läuft eine Revision ab' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Vorher & Nachher' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Anfahrt' })).toBeVisible();
  await foto(page, '01-startseite', true);
  await page.getByRole('link', { name: 'Impressum' }).click();
  await expect(page.getByRole('heading', { name: 'Impressum' })).toBeVisible();
});

test('Online-Anfrage erzeugt Auftrag mit Status „Angemeldet“', async ({ page }) => {
  await page.goto('./#/anfrage');
  await page.getByLabel('Marke *').fill('Omega');
  await page.getByLabel('Modell').fill('Speedmaster Reduced');
  await page.getByLabel('Antrieb').selectOption('Automatik');
  await page.locator('.chip', { hasText: 'Gang nach' }).click();
  await page.locator('.chip', { hasText: 'Glas zerkratzt' }).click();
  await page.getByLabel('Beschreibung').fill('Geht ca. 40 Sekunden pro Tag nach.');
  // Testbild hochladen (1×1 Pixel PNG)
  await page.locator('[data-fotos]').setInputFiles({
    name: 'uhr.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
  });
  await expect(page.locator('[data-vorschau] img')).toHaveCount(1);
  await page.getByLabel('Name *').fill('Erika Musterfrau');
  await page.getByLabel('E-Mail *').fill('erika@example.de');
  await page.getByLabel('Postleitzahl *').fill('47441');
  await foto(page, '02-anfrage-formular');

  // Ohne Einwilligung → Fehlermeldung
  await page.getByRole('button', { name: 'Anfrage senden' }).click();
  await expect(page.getByText('Einwilligung zum Datenschutz')).toBeVisible();
  await page.getByText('Ich bin einverstanden').click();
  await page.getByRole('button', { name: 'Anfrage senden' }).click();

  const erfolg = page.getByTestId('anfrage-erfolg');
  await expect(erfolg).toContainText('W-2026-0026');
  await expect(erfolg.locator('img.qr')).toBeVisible();
  await foto(page, '03-anfrage-erfolg');
  await page.getByRole('link', { name: 'Status jetzt ansehen' }).click();
  await expect(page.getByTestId('status-name')).toHaveText('Angemeldet');
  await expect(page.getByText('Foto aus der Online-Anfrage')).toBeVisible();
});

test('Sendungsverfolgung per Nummer + PLZ und KV-Freigabe', async ({ page }) => {
  await page.goto('./#/verfolgung');
  await page.getByLabel('Auftragsnummer').fill('W-2026-0018');
  await page.getByLabel('Postleitzahl').fill('47441'); // falsche PLZ
  await page.getByRole('button', { name: 'Status anzeigen' }).click();
  await expect(page.getByText('Kein Auftrag zu dieser Kombination gefunden')).toBeVisible();

  await page.getByLabel('Postleitzahl').fill('47443');
  await page.getByRole('button', { name: 'Status anzeigen' }).click();
  await expect(page.getByRole('heading', { name: 'Rolex Submariner' })).toBeVisible();
  await expect(page.getByTestId('status-name')).toHaveText('Kostenvoranschlag');
  await expect(page.locator('.zeitleiste .schritt')).toHaveCount(7);
  await expect(page.locator('.zeitleiste .aktuell')).toContainText('Kostenvoranschlag');
  await expect(page.locator('.kv tfoot .gesamt')).toContainText('797,30');
  // Datenschutz: nur 3 von 4 Fotos, keine internen Notizen / Einkaufspreise / Lagerort
  await expect(page.locator('[data-fotos] figure')).toHaveCount(3);
  const text = await page.locator('main').innerText();
  expect(text).not.toContain('Kanten möglichst scharf');
  expect(text).not.toContain('98 € EK');
  expect(text).not.toContain('Tresor');
  expect(text).not.toContain('Tubus korrodiert');
  await foto(page, '04-verfolgung-zeitleiste', true);

  await page.getByLabel('Anmerkung an die Werkstatt').fill('Bitte nur leicht polieren, danke!');
  await page.locator('#kv-form').scrollIntoViewIfNeeded();
  await foto(page, '05-kv-freigabe');
  await page.getByRole('button', { name: 'Kostenvoranschlag freigeben' }).click();
  await expect(page.getByTestId('status-name')).toHaveText('In Arbeit');
  await expect(page.locator('.hinweis-erfolg')).toContainText('Freigegeben');
  await expect(page.locator('.hinweis-erfolg')).toContainText('Bitte nur leicht polieren');

  // Nach dem Neuladen bleibt die Freigabe erhalten (gespeichert)
  await page.reload();
  await expect(page.getByTestId('status-name')).toHaveText('In Arbeit');
});

test('KV ablehnen → Rücksendung unrepariert', async ({ page }) => {
  await page.goto('./#/verfolgung');
  await page.getByLabel('Auftragsnummer').fill('W-2026-0013');
  await page.getByLabel('Postleitzahl').fill('47798');
  await page.getByRole('button', { name: 'Status anzeigen' }).click();
  await page.getByRole('button', { name: /Ablehnen/ }).click();
  await expect(page.getByTestId('status-name')).toContainText('Rücksendung unrepariert');
});

test('Verfolgung auf dem Smartphone', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'de-DE' });
  const page = await ctx.newPage();
  await page.goto('./#/verfolgung');
  await page.getByLabel('Auftragsnummer').fill('W-2026-0020');
  await page.getByLabel('Postleitzahl').fill('47447');
  await page.getByRole('button', { name: 'Status anzeigen' }).click();
  await expect(page.getByTestId('status-name')).toHaveText('Qualitätsprüfung');
  await foto(page, '06-verfolgung-smartphone', true);
  // Menü auf dem Smartphone
  await page.getByRole('button', { name: 'Menü' }).click();
  await expect(page.getByRole('link', { name: 'Geschäftskunden' })).toBeVisible();
  await foto(page, '07-menue-smartphone');
  const breite = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(breite).toBeLessThanOrEqual(390);
  await ctx.close();
});

test('Ungültiger Link zeigt keinen Auftrag', async ({ page }) => {
  await page.goto('./#/verfolgung/gibtEsNichtGibtEsNicht');
  await expect(page.getByText('Dieser Link ist ungültig')).toBeVisible();
});

test('Geschäftskunden-Portal: Filter, Sammelfreigabe, CSV, Druck, Ankündigung', async ({ page }) => {
  await page.goto('./#/portal');
  await expect(page).toHaveURL(/login/); // ohne Anmeldung kein Zugriff
  await anmelden(page, 'feinart', 'portal');
  await expect(page.getByRole('heading', { name: 'Feinart MERS' })).toBeVisible();
  const tabelle = page.getByTestId('portal-tabelle');
  await expect(tabelle.locator('tbody tr')).toHaveCount(10);
  // Nur eigene Uhren: Privatkunden-Rolex darf nicht auftauchen
  await expect(page.locator('main')).not.toContainText('W-2026-0018');
  await foto(page, '08-portal-uebersicht', true);

  // Filter nach Lieferung
  await page.getByLabel('Lieferung').selectOption({ label: 'Sammellieferung November 2026' });
  await expect(tabelle.locator('tbody tr')).toHaveCount(4);
  await expect(tabelle.locator('tr.ueberfaellig')).toHaveCount(1);

  // CSV-Export
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'CSV-Export' }).click();
  const csv = fs.readFileSync(await (await download).path()!, 'utf8');
  expect(csv).toContain('Auftragsnummer;Kommissionsnummer');
  expect(csv).toContain('FM-2611-02');
  expect(csv.trim().split('\r\n')).toHaveLength(5);

  // Sammelfreigabe der zwei offenen KVs
  await page.getByLabel('Alle offenen KVs auswählen').check();
  await expect(page.getByRole('button', { name: 'Ausgewählte KVs freigeben (2)' })).toBeEnabled();
  await page.getByRole('button', { name: 'Ausgewählte KVs freigeben (2)' }).click();
  await expect(page.getByText('2 Kostenvoranschläge freigegeben.')).toBeVisible();
  await expect(page.locator('.kennzahl.betont')).toHaveCount(0);

  // Lieferschein & Rechnung als Druckansicht
  await page.getByTestId('lieferung-sl-2026-10').getByRole('link', { name: 'Rechnung' }).click();
  await expect(page.getByRole('heading', { name: /Rechnung/ })).toBeVisible();
  await expect(page.locator('.blatt')).toContainText('Rechnungsbetrag');
  await foto(page, '09-portal-rechnung', true);
  await page.getByRole('link', { name: '← Zurück' }).click();
  await page.getByTestId('lieferung-sl-2026-10').getByRole('link', { name: 'Lieferschein' }).click();
  await expect(page.locator('.blatt h1')).toHaveText('Lieferschein');
  await page.getByRole('link', { name: '← Zurück' }).click();

  // Neue Sammellieferung ankündigen
  await page.getByLabel('Bezeichnung').fill('Sammellieferung Januar 2027');
  const zeilen = page.locator('[data-zeilen] tr');
  await zeilen.nth(0).getByLabel('Kommissionsnummer').fill('FM-2701-01');
  await zeilen.nth(0).getByLabel('Marke').fill('Rolex');
  await zeilen.nth(0).getByLabel('Modell').fill('GMT-Master II');
  await zeilen.nth(1).getByLabel('Kommissionsnummer').fill('FM-2701-02');
  await zeilen.nth(1).getByLabel('Marke').fill('Omega');
  await zeilen.nth(1).getByLabel('Modell').fill('Constellation');
  await zeilen.nth(1).getByLabel('Problem').fill('steht');
  await page.getByRole('button', { name: '+ Weitere Uhr' }).click();
  await page.locator('[data-zeilen] tr').nth(2).getByLabel('Kommissionsnummer').fill('FM-2701-03');
  await page.locator('[data-zeilen] tr').nth(2).getByLabel('Marke').fill('Breitling');
  await page.locator('#ankuendigung').scrollIntoViewIfNeeded();
  await foto(page, '10-portal-ankuendigung');
  await page.getByRole('button', { name: /Lieferung ankündigen/ }).click();
  await expect(page.locator('[data-ankuendigung-ergebnis]')).toContainText('W-2026-0028');
  await expect(tabelle.locator('tbody tr')).toHaveCount(3);
  await page.getByTestId('etiketten-link').click();
  await expect(page.getByTestId('etiketten').locator('.etikett')).toHaveCount(3);
  await expect(page.getByTestId('etiketten').locator('img').first()).toBeVisible();
  await foto(page, '11-qr-etiketten');
});

test('Werkstatt: Suche, Status, KV, Foto, Notiz, Benachrichtigung, Anfragen', async ({ page }) => {
  await anmelden(page, 'knut', 'werkstatt');
  await expect(page.getByRole('heading', { name: 'Aufträge' })).toBeVisible();
  const tabelle = page.getByTestId('werkstatt-tabelle');
  await expect(tabelle.locator('tbody tr')).toHaveCount(25);
  await expect(tabelle.locator('tr.ueberfaellig')).toHaveCount(2);
  await foto(page, '12-werkstatt-liste');

  // Volltextsuche (Seriennummer)
  await page.getByLabel('Suche').fill('DEMO-0000-123');
  await expect(tabelle.locator('tbody tr')).toHaveCount(1);
  await page.getByLabel('Suche').fill('Kieninger');
  await expect(tabelle.locator('tbody tr')).toHaveCount(1);
  await tabelle.getByRole('link', { name: 'W-2026-0017' }).click();
  await expect(page.getByRole('heading', { name: /Kieninger/ })).toBeVisible();

  // KV aus dem Leistungskatalog erstellen
  await page.locator('[data-leistung]').selectOption({ label: 'Großuhr-Service (Standuhr, Wanduhr, Pendule)' });
  await page.getByRole('button', { name: '+ Freie Position' }).click();
  const letzte = page.locator('[data-kv-zeilen] tr').last();
  await letzte.getByLabel('Bezeichnung').fill('Gewichtsseil erneuern');
  await letzte.getByLabel('Art').selectOption('Ersatzteil');
  await letzte.getByLabel('Einzelpreis netto').fill('35,50');
  await expect(page.getByTestId('kv-brutto')).toHaveText(/649,15/); // (6 × 85 + 35,50) × 1,19
  await page.getByRole('button', { name: /KV erstellen/ }).click();
  const dialog = page.locator('dialog');
  await expect(dialog).toContainText('Benachrichtigung an den Kunden');
  await expect(dialog.locator('textarea')).toContainText('649,15');
  await expect(dialog.getByRole('link', { name: 'Per WhatsApp öffnen' })).toHaveAttribute('href', /^https:\/\/wa\.me\/492842/);
  await expect(dialog.getByRole('link', { name: 'Per E-Mail öffnen' })).toHaveAttribute('href', /^mailto:/);
  await foto(page, '13-benachrichtigung-vorschau');
  await dialog.getByLabel('Schließen').click();

  // Status ändern → Warten auf Freigabe
  await page.getByLabel('Neuer Status').selectOption('warten_freigabe');
  await page.getByRole('button', { name: 'Status speichern' }).click();
  await expect(page.locator('dialog')).toContainText('Warten auf Freigabe');
  await page.locator('dialog').getByLabel('Schließen').click();

  // Foto hochladen (kundensichtbar) und Notizen schreiben
  await page.locator('#foto-form').getByLabel('Kategorie').selectOption('Werk');
  await page.locator('#foto-form').getByLabel('Beschreibung').fill('Werk nach Ausbau');
  await page.locator('[data-foto-datei]').setInputFiles({
    name: 'werk.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
  });
  await expect(page.getByText('Werk nach Ausbau')).toBeVisible();
  await page.getByLabel('Neue Notiz').fill('Das Werk ist ausgebaut, die Reinigung beginnt nach Ihrer Freigabe.');
  await page.getByRole('button', { name: 'Für Kunden sichtbar speichern' }).click();
  await expect(page.getByText('Notiz für den Kunden gespeichert.')).toBeVisible();
  await page.getByLabel('Neue Notiz').fill('GEHEIM: Pendelfeder evtl. tauschen');
  await page.getByRole('button', { name: 'Nur intern speichern' }).click();
  await expect(page.getByText('Interne Notiz gespeichert.')).toBeVisible();
  await foto(page, '14-werkstatt-auftrag', true);

  // Kundenansicht prüfen: neue Notiz + Foto sichtbar, interne Notiz nicht
  const href = await page.getByRole('link', { name: 'Kundenansicht öffnen' }).getAttribute('href');
  await page.goto('./' + href);
  await expect(page.getByTestId('status-name')).toHaveText('Kostenvoranschlag');
  await expect(page.getByText('Das Werk ist ausgebaut')).toBeVisible();
  await expect(page.getByText('Werk nach Ausbau')).toBeVisible();
  await expect(page.locator('main')).not.toContainText('GEHEIM');
  await expect(page.locator('main')).not.toContainText('Gehäuse steht beim Kunden');

  // Annahmeschein mit QR-Code
  await page.goto('./#/werkstatt/auftrag/a-018');
  await page.getByRole('link', { name: 'Annahmeschein mit QR' }).click();
  await expect(page.locator('.blatt h1')).toHaveText('Annahmeschein W-2026-0018');
  await expect(page.locator('.qr-box img')).toBeVisible();
  await expect(page.locator('.blatt')).not.toContainText('Tresor');
  await foto(page, '15-annahmeschein', true);

  // Online-Anfragen annehmen
  await page.goto('./#/werkstatt');
  await page.getByRole('tab', { name: /Online-Anfragen \(2\)/ }).click();
  await foto(page, '16-werkstatt-anfragen');
  await page.getByTestId('anfrage-W-2026-0014').getByRole('button', { name: 'Annehmen' }).click();
  await expect(page.locator('dialog textarea')).toContainText('angenommen');
  await page.locator('dialog').getByLabel('Schließen').click();
  await expect(page.getByRole('tab', { name: /Online-Anfragen \(1\)/ })).toBeVisible();
});

test('Rollen sind getrennt: Geschäftskunde kommt nicht ins Werkstatt-Backend', async ({ page }) => {
  await anmelden(page, 'feinart', 'portal');
  await expect(page.getByRole('heading', { name: 'Feinart MERS' })).toBeVisible();
  await page.goto('./#/werkstatt');
  await expect(page).toHaveURL(/login\?ziel=werkstatt/);
  await page.goto('./#/druck/annahmeschein/a-018');
  await expect(page).toHaveURL(/login/);
});
