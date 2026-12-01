/**
 * DATENSCHUTZ-FILTER
 *
 * Wandelt einen vollständigen (internen) Auftrag in die Kundenansicht um.
 * Es wird nach dem Whitelist-Prinzip gearbeitet: Nur Felder, die hier
 * ausdrücklich übernommen werden, gelangen in den Kundenbereich.
 * Interne Notizen, Ersatzteile mit Einkaufspreisen, Lagerort, Kiste,
 * zuständige Person und nicht freigegebene Fotos bleiben draußen.
 *
 * Bei einem echten Backend muss genau diese Filterung auf dem SERVER
 * passieren (z. B. als Datenbank-View oder Edge Function), siehe README.
 */
import type { Auftrag, KundenAuftrag, Stammdaten } from '../typen';
import { berechneSummen } from './kosten';
import { findeStatus } from './status';

export function zuKundenAuftrag(a: Auftrag, sd: Stammdaten): KundenAuftrag {
  const status = findeStatus(sd, a.status);
  return {
    nummer: a.nummer,
    token: a.token,
    status: a.status,
    statusName: kundenStatusName(sd, a.status),
    statusText: status.kundenText,
    sonderstatus: !!status.sonder,
    erstelltAm: a.erstelltAm,
    uhr: { typ: a.uhr.typ, marke: a.uhr.marke, modell: a.uhr.modell, referenz: a.uhr.referenz },
    leistungen: a.leistungen.map((id) => sd.leistungen.find((l) => l.id === id)?.name ?? id),
    prioritaet: a.prioritaet,
    deadline: a.deadline,
    voraussichtlichFertig: a.voraussichtlichFertig,
    kommissionsnummer: a.kommissionsnummer,
    sammellieferungId: a.sammellieferungId,
    verlauf: a.verlauf.map((v) => ({ zeit: v.zeit, status: v.status, statusName: kundenStatusName(sd, v.status) })),
    fotos: a.fotos.filter((f) => f.kundensichtbar).map((f) => ({ ...f })),
    notizen: a.notizenKunde.map((n) => ({ ...n })),
    kv: a.kv
      ? {
          erstelltAm: a.kv.erstelltAm,
          positionen: a.kv.positionen.map((p) => ({ ...p })),
          status: a.kv.status,
          summe: berechneSummen(a.kv.positionen, sd.firma.mwstSatz),
          entscheidung: a.kv.entscheidung
            ? { datum: a.kv.entscheidung.datum, art: a.kv.entscheidung.art, kommentar: a.kv.entscheidung.kommentar }
            : undefined,
        }
      : undefined,
    endbetragBrutto: a.endbetragBrutto,
    rechnungsnummer: a.rechnungsnummer,
    zahlungsstatus: a.zahlungsstatus,
    garantieBis: a.garantieBis,
  };
}

/** Kundenfreundliche Kurzbezeichnung eines Status (ohne Werkstatt-Jargon). */
export function kundenStatusName(sd: Stammdaten, statusId: string): string {
  const s = findeStatus(sd, statusId);
  if (s.sonder) return s.name;
  const phase = sd.kundenPhasen.find((p) => p.id === s.kundenPhase);
  return phase?.name ?? s.name;
}
