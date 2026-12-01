/**
 * DEMO-MODUS: Alle Daten liegen im Browser (localStorage).
 *
 * Beim ersten Aufruf werden die Demo-Daten aus `demo-daten.json` geladen.
 * Damit die Demo immer "aktuell" aussieht, werden alle Datumsangaben so
 * verschoben, dass das Referenzdatum der Datei auf HEUTE fällt.
 * Änderungen (Statuswechsel, Fotos, Freigaben …) bleiben im Browser
 * gespeichert, bis man unten auf der Seite "Demo zurücksetzen" klickt.
 */
import type { Auftrag, Datenbestand, Kunde, Sammellieferung } from '../typen';
import type { Repository } from './repository';
import demoDaten from './demo-daten.json';
import { formatiereAuftragsnummer } from '../logik/ids';
import { heuteIso, tageZwischen } from '../logik/format';

/** Minimaler Speicher – im Browser ist das localStorage, in Tests ein Objekt. */
export interface Speicher {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const SPEICHER_SCHLUESSEL = 'werkstatt-kundenportal:daten:v1';

/** Speicher im Arbeitsspeicher (falls localStorage gesperrt ist, und für Tests). */
export function fluechtigerSpeicher(): Speicher {
  const daten = new Map<string, string>();
  return {
    getItem: (k) => daten.get(k) ?? null,
    setItem: (k, v) => void daten.set(k, v),
    removeItem: (k) => void daten.delete(k),
  };
}

/**
 * Verschiebt alle Datumswerte (Texte, die mit JJJJ-MM-TT beginnen) um `tage`.
 * So bleiben z. B. "überfällige" Aufträge auch in einem Jahr noch überfällig.
 */
export function verschiebeDaten<T>(wert: T, tage: number): T {
  if (tage === 0) return structuredClone(wert);
  const muster = /^(\d{4}-\d{2}-\d{2})(.*)$/;
  const verschiebe = (v: unknown): unknown => {
    if (typeof v === 'string') {
      const m = muster.exec(v);
      if (!m) return v;
      const d = new Date(m[1] + 'T12:00:00Z');
      d.setUTCDate(d.getUTCDate() + tage);
      return d.toISOString().slice(0, 10) + m[2];
    }
    if (Array.isArray(v)) return v.map(verschiebe);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, verschiebe(x)]));
    }
    return v;
  };
  return verschiebe(wert) as T;
}

/** Erzeugt den Start-Datenbestand aus der JSON-Datei, verschoben auf `heute`. */
export function startDatenbestand(heute = heuteIso()): Datenbestand {
  const { referenzDatum, ...rest } = demoDaten as unknown as Datenbestand & { referenzDatum: string };
  const verschoben = verschiebeDaten(rest, tageZwischen(referenzDatum, heute));
  return verschoben as Datenbestand;
}

export class DemoRepository implements Repository {
  private daten: Datenbestand;

  constructor(private speicher: Speicher, private heute = heuteIso()) {
    this.daten = this.laden();
  }

  private laden(): Datenbestand {
    try {
      const roh = this.speicher.getItem(SPEICHER_SCHLUESSEL);
      if (roh) return JSON.parse(roh) as Datenbestand;
    } catch {
      /* beschädigte Daten → neu starten */
    }
    const neu = startDatenbestand(this.heute);
    this.sichern(neu);
    return neu;
  }

  private sichern(daten = this.daten): void {
    try {
      this.speicher.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(daten));
    } catch (e) {
      // z. B. Speicher voll (sehr viele große Fotos)
      console.warn('Speichern im Browser fehlgeschlagen', e);
      throw new Error('Der Browser-Speicher ist voll. Bitte die Demo zurücksetzen oder kleinere Fotos verwenden.');
    }
  }

  /** Kopie zurückgeben, damit niemand versehentlich die gespeicherten Daten verändert. */
  private kopie<T>(x: T): T {
    return x === undefined ? x : structuredClone(x);
  }

  async listeKunden(): Promise<Kunde[]> {
    return this.kopie(this.daten.kunden);
  }
  async holeKunde(id: string): Promise<Kunde | undefined> {
    return this.kopie(this.daten.kunden.find((k) => k.id === id));
  }
  async speichereKunde(kunde: Kunde): Promise<void> {
    const i = this.daten.kunden.findIndex((k) => k.id === kunde.id);
    if (i >= 0) this.daten.kunden[i] = this.kopie(kunde);
    else this.daten.kunden.push(this.kopie(kunde));
    this.sichern();
  }

  async listeAuftraege(filter?: { kundeId?: string }): Promise<Auftrag[]> {
    const liste = filter?.kundeId ? this.daten.auftraege.filter((a) => a.kundeId === filter.kundeId) : this.daten.auftraege;
    return this.kopie(liste);
  }
  async holeAuftrag(id: string): Promise<Auftrag | undefined> {
    return this.kopie(this.daten.auftraege.find((a) => a.id === id));
  }
  async findeAuftragPerToken(token: string): Promise<Auftrag | undefined> {
    return this.kopie(this.daten.auftraege.find((a) => a.token === token));
  }
  async findeAuftragPerNummer(nummer: string): Promise<Auftrag | undefined> {
    const gesucht = nummer.trim().toUpperCase();
    return this.kopie(this.daten.auftraege.find((a) => a.nummer.toUpperCase() === gesucht));
  }
  async speichereAuftrag(auftrag: Auftrag): Promise<void> {
    const i = this.daten.auftraege.findIndex((a) => a.id === auftrag.id);
    if (i >= 0) this.daten.auftraege[i] = this.kopie(auftrag);
    else this.daten.auftraege.push(this.kopie(auftrag));
    this.sichern();
  }
  async naechsteAuftragsnummer(jahr: number): Promise<string> {
    const n = (this.daten.zaehler[String(jahr)] ?? 0) + 1;
    this.daten.zaehler[String(jahr)] = n;
    this.sichern();
    return formatiereAuftragsnummer(jahr, n);
  }

  async listeSammellieferungen(kundeId?: string): Promise<Sammellieferung[]> {
    const liste = kundeId ? this.daten.sammellieferungen.filter((s) => s.kundeId === kundeId) : this.daten.sammellieferungen;
    return this.kopie(liste);
  }
  async speichereSammellieferung(s: Sammellieferung): Promise<void> {
    const i = this.daten.sammellieferungen.findIndex((x) => x.id === s.id);
    if (i >= 0) this.daten.sammellieferungen[i] = this.kopie(s);
    else this.daten.sammellieferungen.push(this.kopie(s));
    this.sichern();
  }

  async zuruecksetzen(): Promise<void> {
    this.daten = startDatenbestand(this.heute);
    this.sichern();
  }
}
