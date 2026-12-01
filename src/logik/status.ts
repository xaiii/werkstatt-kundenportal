/**
 * Alles rund um Auftragsstatus und die vereinfachte Kunden-Zeitleiste.
 *
 * Intern gibt es 14 Status + Sonderstatus. Kunden sehen davon nur 7
 * verständliche "Phasen" (siehe stammdaten.json → kundenPhasen).
 */
import type { Stammdaten, StatusDefinition } from '../typen';
import { heuteIso } from './format';

export function statusListe(sd: Stammdaten): StatusDefinition[] {
  return sd.status as StatusDefinition[];
}

export function findeStatus(sd: Stammdaten, id: string): StatusDefinition {
  const s = statusListe(sd).find((x) => x.id === id);
  if (!s) throw new Error(`Unbekannter Status: ${id}`);
  return s;
}

/** Status, die als "abgeschlossen" gelten (nicht mehr überfällig werden können). */
export const ENDSTATUS = ['fertig', 'abgeschlossen', 'abgelehnt', 'storniert'];

export function istOffen(statusId: string): boolean {
  return !ENDSTATUS.includes(statusId);
}

/** Ist ein Auftrag überfällig? (Deadline überschritten und noch nicht fertig) */
export function istUeberfaellig(a: { status: string; deadline?: string }, heute = heuteIso()): boolean {
  return !!a.deadline && istOffen(a.status) && a.deadline < heute;
}

export type PhasenZustand = 'erledigt' | 'aktuell' | 'offen';

export interface ZeitleistenSchritt {
  id: string;
  name: string;
  beschreibung: string;
  zustand: PhasenZustand;
  /** Zeitpunkt, an dem die Phase erreicht wurde (falls bekannt). */
  erreichtAm?: string;
}

/**
 * Baut die Kunden-Zeitleiste: für jede Kundenphase, ob sie erledigt,
 * aktuell oder noch offen ist – inklusive Datum aus dem Verlauf.
 */
export function kundenZeitleiste(
  sd: Stammdaten,
  aktuellerStatus: string,
  verlauf: { zeit: string; status: string }[],
): ZeitleistenSchritt[] {
  const phasen = sd.kundenPhasen;
  const status = findeStatus(sd, aktuellerStatus);

  // Für Sonderstatus ohne Phase (pausiert/storniert) nehmen wir die letzte
  // "normale" Phase aus dem Verlauf, damit die Zeitleiste sinnvoll bleibt.
  let aktuellePhase = status.kundenPhase;
  if (!aktuellePhase) {
    for (let i = verlauf.length - 1; i >= 0; i--) {
      const p = findeStatus(sd, verlauf[i].status).kundenPhase;
      if (p) { aktuellePhase = p; break; }
    }
  }
  const aktuellerIndex = Math.max(0, phasen.findIndex((p) => p.id === aktuellePhase));

  return phasen.map((p, i) => {
    const ersterEintrag = verlauf.find((v) => findeStatus(sd, v.status).kundenPhase === p.id);
    const zustand: PhasenZustand =
      i < aktuellerIndex ? 'erledigt' : i === aktuellerIndex ? (aktuellerStatus === 'abgeschlossen' ? 'erledigt' : 'aktuell') : 'offen';
    return { id: p.id, name: p.name, beschreibung: p.beschreibung, zustand, erreichtAm: i <= aktuellerIndex ? ersterEintrag?.zeit : undefined };
  });
}

/** Fortschritt in Prozent (0–100) anhand der Kundenphase – z. B. für Sammellieferungen. */
export function fortschrittProzent(sd: Stammdaten, statusId: string): number {
  if (statusId === 'storniert' || statusId === 'abgelehnt') return 100;
  const phase = findeStatus(sd, statusId).kundenPhase;
  const i = sd.kundenPhasen.findIndex((p) => p.id === phase);
  if (i < 0) return 0;
  return Math.round((i / (sd.kundenPhasen.length - 1)) * 100);
}
