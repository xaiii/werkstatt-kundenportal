/**
 * Berechnungen rund um den Kostenvoranschlag (KV).
 */
import type { KvPosition, Summen } from '../typen';

/** Rundet kaufmännisch auf ganze Cent. */
export function rundeCent(betrag: number): number {
  return Math.round((betrag + Number.EPSILON) * 100) / 100;
}

/** Gesamtpreis einer Position (Menge × Einzelpreis), netto. */
export function positionsSumme(p: KvPosition): number {
  return rundeCent(p.menge * p.einzelpreisNetto);
}

/** Netto, MwSt und Brutto für eine Liste von Positionen. */
export function berechneSummen(positionen: KvPosition[], mwstSatz = 19): Summen {
  const netto = rundeCent(positionen.reduce((s, p) => s + positionsSumme(p), 0));
  const mwst = rundeCent((netto * mwstSatz) / 100);
  return { netto, mwst, brutto: rundeCent(netto + mwst) };
}

/** Abweichung Endpreis ↔ KV in Prozent (positiv = teurer geworden). */
export function abweichungProzent(kvBrutto: number, endBrutto: number): number {
  if (kvBrutto === 0) return 0;
  return rundeCent(((endBrutto - kvBrutto) / kvBrutto) * 100);
}
