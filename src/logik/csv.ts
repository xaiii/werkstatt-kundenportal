/**
 * CSV-Export (für Excel). Trennzeichen Semikolon, wie in deutschem Excel üblich.
 * Ein BOM (﻿) am Anfang sorgt dafür, dass Excel Umlaute richtig anzeigt.
 */
export function csvZelle(wert: unknown): string {
  const text = String(wert ?? '');
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function erzeugeCsv(kopfzeile: string[], zeilen: unknown[][]): string {
  const alle = [kopfzeile, ...zeilen].map((z) => z.map(csvZelle).join(';'));
  return '﻿' + alle.join('\r\n') + '\r\n';
}

/** Zahl im deutschen Format für CSV ("1234,50"). */
export function csvBetrag(betrag: number | undefined): string {
  return betrag === undefined ? '' : betrag.toFixed(2).replace('.', ',');
}
