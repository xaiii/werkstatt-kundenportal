/**
 * DIE DATEN-SCHNITTSTELLE ("Repository")
 *
 * Die gesamte Oberfläche spricht NUR über diese Schnittstelle mit den Daten.
 * Im Demo-Modus steckt dahinter `DemoRepository` (Browser-Speicher).
 * Später kann eine zweite Klasse – z. B. `SupabaseRepository` – genau diese
 * Methoden implementieren. Die Oberfläche muss dafür nicht geändert werden.
 *
 * Alle Methoden sind "async" (geben ein Promise zurück), weil ein echtes
 * Backend über das Internet antwortet und das etwas dauert.
 */
import type { Auftrag, Kunde, Sammellieferung } from '../typen';

export interface Repository {
  // --- Kunden ---
  listeKunden(): Promise<Kunde[]>;
  holeKunde(id: string): Promise<Kunde | undefined>;
  speichereKunde(kunde: Kunde): Promise<void>;

  // --- Aufträge ---
  listeAuftraege(filter?: { kundeId?: string }): Promise<Auftrag[]>;
  holeAuftrag(id: string): Promise<Auftrag | undefined>;
  findeAuftragPerToken(token: string): Promise<Auftrag | undefined>;
  findeAuftragPerNummer(nummer: string): Promise<Auftrag | undefined>;
  speichereAuftrag(auftrag: Auftrag): Promise<void>;
  /** Vergibt die nächste fortlaufende Auftragsnummer (z. B. W-2026-0026). */
  naechsteAuftragsnummer(jahr: number): Promise<string>;

  // --- Sammellieferungen ---
  listeSammellieferungen(kundeId?: string): Promise<Sammellieferung[]>;
  speichereSammellieferung(s: Sammellieferung): Promise<void>;

  // --- Nur Demo ---
  /** Setzt alle Daten auf den Ausgangszustand der Demo zurück. */
  zuruecksetzen(): Promise<void>;
}
