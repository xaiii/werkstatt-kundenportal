/**
 * Zentrale Datentypen des Kundenportals.
 *
 * Tipp zum Lernen: TypeScript-"Typen" beschreiben, wie ein Datensatz aussieht.
 * Der Editor (z. B. VS Code) warnt dann sofort, wenn ein Feld fehlt oder falsch
 * geschrieben ist. Zur Laufzeit im Browser verschwinden die Typen wieder.
 */
import type stammdatenJson from './data/stammdaten.json';

/** Die Stammdaten haben genau die Form der Datei src/data/stammdaten.json. */
export type Stammdaten = typeof stammdatenJson;

/** Ein Eintrag aus der Status-Liste der Stammdaten. */
export interface StatusDefinition {
  id: string;
  nr: number;
  name: string;
  farbe: string;
  kundenPhase: string | null;
  kundenText: string;
  sonder?: boolean;
}

export type StatusId = string;
export type Kundentyp = 'Privatkunde' | 'Geschäftskunde/Händler' | 'Juwelier';

export interface Kunde {
  id: string;
  typ: Kundentyp;
  name: string;
  firma?: string;
  telefon: string;
  email: string;
  strasse?: string;
  plz: string;
  ort?: string;
  kontaktweg: 'E-Mail' | 'Telefon' | 'WhatsApp';
  /** Freigabe-Limit: bis zu diesem Betrag (brutto) darf ohne Rückfrage repariert werden. */
  freigabeLimit?: number;
  /** INTERN – niemals im Kundenbereich anzeigen. */
  notizIntern?: string;
}

export interface Uhr {
  typ: string;
  marke: string;
  modell: string;
  referenz?: string;
  seriennummer?: string;
  kaliber?: string;
  baujahr?: string;
  antrieb?: string;
  material?: string;
  glas?: string;
  band?: string;
  komplikationen?: string[];
  wasserdichtheit?: string;
  wert?: number;
}

export interface VerlaufEintrag {
  zeit: string; // ISO-Zeitstempel
  status: StatusId;
  person: string;
  kommentar?: string;
}

export interface Foto {
  id: string;
  kategorie: string;
  zeit: string;
  /** Nur Fotos mit kundensichtbar = true erscheinen im Kundenbereich. */
  kundensichtbar: boolean;
  /** Entweder eine Daten-URL (hochgeladenes Bild) oder "demo:<motiv>" für Platzhalter. */
  src: string;
  beschreibung?: string;
}

export interface Notiz {
  zeit: string;
  autor: string;
  text: string;
}

export type KvPositionsArt = 'Arbeit' | 'Ersatzteil' | 'Pauschale';

export interface KvPosition {
  art: KvPositionsArt;
  bezeichnung: string;
  menge: number; // bei Arbeit: Stunden
  einzelpreisNetto: number; // bei Arbeit: Stundensatz
}

export interface Kostenvoranschlag {
  erstelltAm: string;
  positionen: KvPosition[];
  status: 'offen' | 'freigegeben' | 'abgelehnt';
  entscheidung?: {
    datum: string;
    art: string; // online, telefonisch, E-Mail, schriftlich
    durch: string;
    kommentar?: string;
  };
}

/** Ersatzteil – enthält den Einkaufspreis und ist daher komplett INTERN. */
export interface Ersatzteil {
  bezeichnung: string;
  teilenummer?: string;
  lieferant?: string;
  menge: number;
  einkaufspreis: number;
  verkaufspreis: number;
  status: 'benötigt' | 'bestellt' | 'geliefert' | 'verbaut';
  bestelltAm?: string;
  geliefertAm?: string;
}

export interface Auftrag {
  id: string;
  nummer: string; // z. B. W-2026-0001
  /** Geheimer Zugangsschlüssel für den Verfolgungs-Link / QR-Code. */
  token: string;
  kundeId: string;
  status: StatusId;
  erstelltAm: string;
  verlauf: VerlaufEintrag[];
  uhr: Uhr;
  befundTags: string[];
  befundNotiz?: string;
  leistungen: string[];
  lieferumfang: string[];
  prioritaet: 'Normal' | 'Eilig' | 'Express';
  deadline?: string; // ISO-Datum (JJJJ-MM-TT)
  voraussichtlichFertig?: string;
  wunschtermin?: string;
  zustaendig?: string;
  kommissionsnummer?: string;
  sammellieferungId?: string;
  fotos: Foto[];
  kv?: Kostenvoranschlag;
  endbetragBrutto?: number;
  rechnungsnummer?: string;
  zahlungsstatus?: string;
  garantiefall?: boolean;
  garantieBis?: string;
  notizenKunde: Notiz[];
  /** Woher kommt der Auftrag? */
  quelle: 'Werkstatt' | 'Online-Anfrage' | 'Geschäftskunden-Portal';
  /** Nur bei Online-Anfragen: wurde die Anfrage von der Werkstatt angenommen? */
  anfrageAngenommen?: boolean;
  // ---- Ab hier: rein INTERNE Felder ----
  notizenIntern: Notiz[];
  lagerort?: string;
  kiste?: string;
  ersatzteile: Ersatzteil[];
}

export interface Sammellieferung {
  id: string;
  kundeId: string;
  bezeichnung: string; // z. B. "Lieferung 2026/11-A"
  angekuendigtAm: string;
  bemerkung?: string;
}

/** Der komplette Datenbestand im Demo-Modus. */
export interface Datenbestand {
  kunden: Kunde[];
  auftraege: Auftrag[];
  sammellieferungen: Sammellieferung[];
  /** Laufende Nummer für die nächste Auftragsnummer, je Jahr. */
  zaehler: Record<string, number>;
}

/**
 * Die Kundenansicht eines Auftrags.
 * Enthält bewusst NUR Felder, die ein Kunde sehen darf (Whitelist-Prinzip).
 * Interne Notizen, Einkaufspreise, Lagerorte, Kisten und interne Fotos fehlen.
 */
export interface KundenAuftrag {
  nummer: string;
  token: string;
  status: StatusId;
  statusName: string;
  statusText: string;
  sonderstatus: boolean;
  erstelltAm: string;
  uhr: Pick<Uhr, 'typ' | 'marke' | 'modell' | 'referenz'>;
  leistungen: string[];
  prioritaet: string;
  deadline?: string;
  voraussichtlichFertig?: string;
  kommissionsnummer?: string;
  sammellieferungId?: string;
  verlauf: { zeit: string; status: StatusId; statusName: string }[];
  fotos: Foto[];
  notizen: Notiz[];
  kv?: {
    erstelltAm: string;
    positionen: KvPosition[];
    status: Kostenvoranschlag['status'];
    summe: Summen;
    entscheidung?: { datum: string; art: string; kommentar?: string };
  };
  endbetragBrutto?: number;
  rechnungsnummer?: string;
  zahlungsstatus?: string;
  garantieBis?: string;
}

export interface Summen {
  netto: number;
  mwst: number;
  brutto: number;
}

/** Wer ist im Demo-Modus angemeldet? */
export type Sitzung =
  | { rolle: 'werkstatt'; name: string }
  | { rolle: 'geschaeftskunde'; name: string; kundeId: string };
