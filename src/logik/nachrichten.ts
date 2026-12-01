/**
 * Benachrichtigungs-Vorschau: erzeugt fertig formulierte Nachrichten
 * (E-Mail / WhatsApp) aus den Vorlagen in stammdaten.json.
 * Es wird nichts automatisch versendet – die Werkstatt kopiert den Text
 * oder öffnet ihn per mailto:/wa.me-Link im eigenen Programm.
 */
import type { Auftrag, Kunde, Stammdaten } from '../typen';
import { berechneSummen } from './kosten';
import { datum, euro } from './format';
import { findeStatus } from './status';

export interface Nachricht {
  betreff: string;
  text: string;
  mailtoLink: string;
  whatsappLink: string;
  empfaengerEmail: string;
  empfaengerTelefon: string;
}

/** Ersetzt {platzhalter} im Text durch Werte. Unbekannte Platzhalter bleiben stehen. */
export function fuelleVorlage(vorlage: string, werte: Record<string, string>): string {
  return vorlage.replace(/\{(\w+)\}/g, (ganz, schluessel: string) => werte[schluessel] ?? ganz);
}

/** Telefonnummer für wa.me: nur Ziffern, deutsche 0 am Anfang → 49. */
export function telefonFuerWhatsapp(telefon: string): string {
  let ziffern = telefon.replace(/[^\d+]/g, '');
  if (ziffern.startsWith('+')) ziffern = ziffern.slice(1);
  else if (ziffern.startsWith('00')) ziffern = ziffern.slice(2);
  else if (ziffern.startsWith('0')) ziffern = '49' + ziffern.slice(1);
  return ziffern;
}

/**
 * Baut die Nachricht für einen Auftrag. `vorlagenId` ist meist die Status-ID
 * (z. B. "kv_erstellt" oder "fertig"); gibt es keine eigene Vorlage,
 * wird "standard" verwendet.
 */
export function erzeugeNachricht(
  sd: Stammdaten,
  auftrag: Auftrag,
  kunde: Kunde,
  vorlagenId: string,
  verfolgungsLink: string,
): Nachricht {
  const vorlagen = sd.nachrichtenVorlagen as Record<string, { betreff: string; text: string }>;
  const vorlage = vorlagen[vorlagenId] ?? vorlagen.standard;
  const status = findeStatus(sd, auftrag.status);
  const werte: Record<string, string> = {
    anrede: kunde.firma ? `${kunde.name} (${kunde.firma})` : kunde.name,
    auftragsnummer: auftrag.nummer + (auftrag.kommissionsnummer ? ` / Komm. ${auftrag.kommissionsnummer}` : ''),
    uhr: `${auftrag.uhr.marke} ${auftrag.uhr.modell}`.trim(),
    link: verfolgungsLink,
    betrag: auftrag.kv ? euro(berechneSummen(auftrag.kv.positionen, sd.firma.mwstSatz).brutto) : '–',
    fertig: datum(auftrag.voraussichtlichFertig),
    garantie: String(sd.firma.garantieMonate),
    statusText: status.kundenText,
  };
  const betreff = fuelleVorlage(vorlage.betreff, werte);
  const text = fuelleVorlage(vorlage.text, werte);
  return {
    betreff,
    text,
    empfaengerEmail: kunde.email,
    empfaengerTelefon: kunde.telefon,
    mailtoLink: `mailto:${encodeURIComponent(kunde.email)}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`,
    whatsappLink: `https://wa.me/${telefonFuerWhatsapp(kunde.telefon)}?text=${encodeURIComponent(text)}`,
  };
}

/** Bei welchen Statuswechseln soll die Vorschau automatisch erscheinen? */
export const BENACHRICHTIGUNGS_STATUS = ['eingegangen', 'kv_erstellt', 'warten_freigabe', 'warten_ersatzteile', 'fertig', 'abgeschlossen'];
