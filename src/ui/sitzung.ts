/**
 * DEMO-ANMELDUNG
 *
 * ACHTUNG: Das ist KEINE echte Sicherheit! Die Zugangsdaten stehen im Code,
 * jeder kann sie lesen. Für den echten Betrieb übernimmt das z. B.
 * Supabase Auth (Anmeldung per E-Mail-Link) – siehe README.
 */
import type { Sitzung } from '../typen';

const SCHLUESSEL = 'werkstatt-kundenportal:sitzung';

export interface DemoZugang {
  benutzer: string;
  passwort: string;
  sitzung: Sitzung;
  beschreibung: string;
}

export const DEMO_ZUGAENGE: DemoZugang[] = [
  { benutzer: 'feinart', passwort: 'demo', sitzung: { rolle: 'geschaeftskunde', name: 'Feinart MERS', kundeId: 'k-feinart' }, beschreibung: 'Geschäftskunde Feinart MERS' },
  { benutzer: 'knut', passwort: 'demo', sitzung: { rolle: 'werkstatt', name: 'Knut' }, beschreibung: 'Werkstatt (Uhrmachermeister)' },
  { benutzer: 'david', passwort: 'demo', sitzung: { rolle: 'werkstatt', name: 'David' }, beschreibung: 'Werkstatt (Aufbereitung)' },
];

export function anmelden(benutzer: string, passwort: string): Sitzung | undefined {
  const z = DEMO_ZUGAENGE.find((x) => x.benutzer === benutzer.trim().toLowerCase() && x.passwort === passwort);
  if (!z) return undefined;
  try { sessionStorage.setItem(SCHLUESSEL, JSON.stringify(z.sitzung)); } catch { /* egal */ }
  aktuelleSitzung = z.sitzung;
  return z.sitzung;
}

let aktuelleSitzung: Sitzung | undefined;

export function sitzung(): Sitzung | undefined {
  if (aktuelleSitzung) return aktuelleSitzung;
  try {
    const roh = sessionStorage.getItem(SCHLUESSEL);
    if (roh) aktuelleSitzung = JSON.parse(roh) as Sitzung;
  } catch { /* egal */ }
  return aktuelleSitzung;
}

export function abmelden(): void {
  aktuelleSitzung = undefined;
  try { sessionStorage.removeItem(SCHLUESSEL); } catch { /* egal */ }
}
