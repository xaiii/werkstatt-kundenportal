/**
 * Erzeugung von IDs, Auftragsnummern und geheimen Tokens.
 */

/** Zufällige ID für interne Datensätze. */
export function neueId(praefix = 'id'): string {
  return `${praefix}-${zufall(10)}`;
}

/**
 * Geheimer Token für den Verfolgungs-Link. 20 Zeichen aus 54 möglichen
 * (ohne verwechselbare Zeichen) → praktisch nicht zu erraten.
 */
export function neuerToken(): string {
  return zufall(20);
}

const ZEICHEN = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function zufall(laenge: number): string {
  const bytes = new Uint8Array(laenge);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ZEICHEN[b % ZEICHEN.length]).join('');
}

/** Auftragsnummer im Format W-2026-0001. */
export function formatiereAuftragsnummer(jahr: number, laufendeNummer: number): string {
  return `W-${jahr}-${String(laufendeNummer).padStart(4, '0')}`;
}
