/**
 * Formatierungs-Hilfen für deutsche Schreibweisen.
 * Datum immer TT.MM.JJJJ, Beträge immer "1.234,50 €".
 */

const euroFormat = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });

/** 1234.5 → "1.234,50 €" */
export function euro(betrag: number | undefined | null): string {
  if (betrag === undefined || betrag === null || Number.isNaN(betrag)) return '–';
  return euroFormat.format(betrag);
}

/** "ab 380 €" für die Preisrahmen auf der Startseite (ohne Nachkommastellen, wenn glatt). */
export function abPreis(betrag: number): string {
  const text = Number.isInteger(betrag)
    ? new Intl.NumberFormat('de-DE').format(betrag) + ' €'
    : euro(betrag);
  return 'ab ' + text;
}

/** Wandelt "2026-12-01" oder einen ISO-Zeitstempel in "01.12.2026" um. */
export function datum(iso: string | undefined | null): string {
  if (!iso) return '–';
  const [jahr, monat, tag] = iso.slice(0, 10).split('-');
  if (!jahr || !monat || !tag) return '–';
  return `${tag}.${monat}.${jahr}`;
}

/** ISO-Zeitstempel → "01.12.2026, 14:05 Uhr" (in deutscher Ortszeit). */
export function datumZeit(iso: string | undefined | null): string {
  if (!iso) return '–';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '–';
  const zeit = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
  const tag = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' });
  return `${tag}, ${zeit} Uhr`;
}

/** Heutiges Datum als "JJJJ-MM-TT" (lokale Zeit). */
export function heuteIso(jetzt: Date = new Date()): string {
  const j = jetzt.getFullYear();
  const m = String(jetzt.getMonth() + 1).padStart(2, '0');
  const t = String(jetzt.getDate()).padStart(2, '0');
  return `${j}-${m}-${t}`;
}

/** Addiert Tage zu einem "JJJJ-MM-TT"-Datum. */
export function plusTage(isoDatum: string, tage: number): string {
  const d = new Date(isoDatum.slice(0, 10) + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + tage);
  return d.toISOString().slice(0, 10);
}

/** Addiert Monate (für das Garantie-Enddatum). */
export function plusMonate(isoDatum: string, monate: number): string {
  const d = new Date(isoDatum.slice(0, 10) + 'T12:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + monate);
  return d.toISOString().slice(0, 10);
}

/** Tage zwischen zwei Daten (b - a). */
export function tageZwischen(a: string, b: string): number {
  const da = Date.parse(a.slice(0, 10) + 'T12:00:00Z');
  const db = Date.parse(b.slice(0, 10) + 'T12:00:00Z');
  return Math.round((db - da) / 86_400_000);
}

/**
 * Schützt Text vor HTML-Einschleusung (XSS), bevor er in die Seite eingefügt wird.
 * WICHTIG: Alles, was ein Benutzer eintippen kann, muss hier durch!
 */
export function esc(text: unknown): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Deutsche Dezimalzahl ("12,5") in eine Zahl umwandeln. */
export function zahlAusText(text: string): number {
  const bereinigt = text.trim().replace(/\./g, '').replace(',', '.');
  const n = Number(bereinigt);
  return Number.isFinite(n) ? n : 0;
}
