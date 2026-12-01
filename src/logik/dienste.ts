/**
 * DIENSTE = die "Geschäftslogik" des Portals.
 *
 * Jede Funktion hier entspricht einer Aktion, die jemand auf der Webseite
 * auslöst (Anfrage senden, KV freigeben, Status ändern …). Die Dienste
 * prüfen die Regeln, ändern die Daten und speichern sie über das Repository.
 *
 * Wichtig für den Datenschutz: Alle Funktionen für den KUNDENBEREICH geben
 * ausschließlich `KundenAuftrag`-Objekte zurück (siehe kundenansicht.ts).
 */
import type { Repository } from '../data/repository';
import type { Auftrag, Foto, Kunde, KundenAuftrag, KvPosition, Notiz, Sammellieferung, Stammdaten, StatusId } from '../typen';
import { zuKundenAuftrag } from './kundenansicht';
import { neueId, neuerToken } from './ids';
import { heuteIso, plusMonate } from './format';
import { findeStatus } from './status';

/** Eingaben aus dem Formular "Kostenvoranschlag anfragen". */
export interface AnfrageEingabe {
  name: string;
  email: string;
  telefon: string;
  plz: string;
  kontaktweg: Kunde['kontaktweg'];
  uhrentyp: string;
  marke: string;
  modell: string;
  antrieb: string;
  problemTags: string[];
  beschreibung: string;
  wunschtermin?: string;
  fotos: string[]; // Daten-URLs
}

/** Eine Zeile bei der Ankündigung einer Sammellieferung. */
export interface AnkuendigungsZeile {
  kommissionsnummer: string;
  marke: string;
  modell: string;
  referenz?: string;
  problem?: string;
}

export class DienstFehler extends Error {}

export class Dienste {
  constructor(
    private repo: Repository,
    private sd: Stammdaten,
    /** Liefert "jetzt" – in Tests kann man so die Zeit festlegen. */
    private jetzt: () => Date = () => new Date(),
  ) {}

  private zeit(): string {
    return this.jetzt().toISOString();
  }

  private verlaufErgaenzen(a: Auftrag, status: StatusId, person: string, kommentar?: string): void {
    a.status = status;
    a.verlauf.push({ zeit: this.zeit(), status, person, ...(kommentar ? { kommentar } : {}) });
  }

  // =====================================================================
  // KUNDENBEREICH (Privatkunden & Geschäftskunden) – nur KundenAuftrag!
  // =====================================================================

  /** Sendungsverfolgung über den geheimen Link / QR-Code. */
  async kundenAuftragPerToken(token: string): Promise<KundenAuftrag | undefined> {
    if (!token || token.length < 12) return undefined;
    const a = await this.repo.findeAuftragPerToken(token);
    return a ? zuKundenAuftrag(a, this.sd) : undefined;
  }

  /**
   * Sendungsverfolgung über Auftragsnummer + PLZ.
   * Beide Angaben müssen zusammenpassen – so kann niemand fremde Aufträge
   * durch Ausprobieren von Nummern einsehen.
   */
  async kundenAuftragPerNummerUndPlz(nummer: string, plz: string): Promise<KundenAuftrag | undefined> {
    const a = await this.repo.findeAuftragPerNummer(nummer);
    if (!a) return undefined;
    const kunde = await this.repo.holeKunde(a.kundeId);
    if (!kunde || kunde.plz.trim() !== plz.trim()) return undefined;
    return zuKundenAuftrag(a, this.sd);
  }

  /** Kunde gibt den Kostenvoranschlag frei oder lehnt ihn ab. */
  async kvEntscheiden(
    token: string,
    entscheidung: 'freigeben' | 'ablehnen',
    kommentar: string,
    durch = 'Kunde (online)',
  ): Promise<KundenAuftrag> {
    const a = await this.repo.findeAuftragPerToken(token);
    if (!a || !a.kv) throw new DienstFehler('Kein Kostenvoranschlag gefunden.');
    if (a.kv.status !== 'offen') throw new DienstFehler('Über diesen Kostenvoranschlag wurde bereits entschieden.');
    if (!['kv_erstellt', 'warten_freigabe'].includes(a.status)) {
      throw new DienstFehler('Der Kostenvoranschlag kann in diesem Status nicht freigegeben werden.');
    }
    const text = kommentar.trim();
    a.kv.status = entscheidung === 'freigeben' ? 'freigegeben' : 'abgelehnt';
    a.kv.entscheidung = { datum: this.zeit(), art: 'online', durch, ...(text ? { kommentar: text } : {}) };
    this.verlaufErgaenzen(a, entscheidung === 'freigeben' ? 'freigegeben' : 'abgelehnt', durch, text || undefined);
    if (text) a.notizenKunde.push({ zeit: this.zeit(), autor: durch, text });
    await this.repo.speichereAuftrag(a);
    return zuKundenAuftrag(a, this.sd);
  }

  /** Online-Anfrage aus dem Formular anlegen → Auftrag mit Status "Angekündigt". */
  async anfrageAnlegen(e: AnfrageEingabe): Promise<{ nummer: string; token: string }> {
    if (!e.name.trim() || !e.email.trim() || !e.plz.trim() || !e.marke.trim()) {
      throw new DienstFehler('Bitte Name, E-Mail, PLZ und Marke angeben.');
    }
    const kunde: Kunde = {
      id: neueId('k'),
      typ: 'Privatkunde',
      name: e.name.trim(),
      email: e.email.trim(),
      telefon: e.telefon.trim(),
      plz: e.plz.trim(),
      kontaktweg: e.kontaktweg,
    };
    await this.repo.speichereKunde(kunde);
    const jetzt = this.zeit();
    const auftrag: Auftrag = {
      id: neueId('a'),
      nummer: await this.repo.naechsteAuftragsnummer(this.jetzt().getFullYear()),
      token: neuerToken(),
      kundeId: kunde.id,
      status: 'angekuendigt',
      erstelltAm: jetzt,
      verlauf: [{ zeit: jetzt, status: 'angekuendigt', person: 'Kunde (online)' }],
      uhr: { typ: e.uhrentyp, marke: e.marke.trim(), modell: e.modell.trim(), antrieb: e.antrieb },
      befundTags: e.problemTags,
      befundNotiz: e.beschreibung.trim() || undefined,
      leistungen: ['kv_befund'],
      lieferumfang: [],
      prioritaet: 'Normal',
      wunschtermin: e.wunschtermin || undefined,
      fotos: e.fotos.map((src) => ({ id: neueId('f'), kategorie: 'Eingang', zeit: jetzt, kundensichtbar: true, src, beschreibung: 'Foto aus der Online-Anfrage' })),
      notizenKunde: [],
      quelle: 'Online-Anfrage',
      anfrageAngenommen: false,
      notizenIntern: [],
      ersatzteile: [],
    };
    await this.repo.speichereAuftrag(auftrag);
    return { nummer: auftrag.nummer, token: auftrag.token };
  }

  // =====================================================================
  // GESCHÄFTSKUNDEN-PORTAL
  // =====================================================================

  async geschaeftskundenAuftraege(kundeId: string): Promise<KundenAuftrag[]> {
    const liste = await this.repo.listeAuftraege({ kundeId });
    return liste.map((a) => zuKundenAuftrag(a, this.sd)).sort((x, y) => y.nummer.localeCompare(x.nummer));
  }

  async sammellieferungen(kundeId: string): Promise<Sammellieferung[]> {
    const liste = await this.repo.listeSammellieferungen(kundeId);
    return liste.sort((a, b) => b.angekuendigtAm.localeCompare(a.angekuendigtAm));
  }

  /** Mehrere KVs auf einmal freigeben. Prüft, dass alle Aufträge dem Kunden gehören. */
  async sammelFreigabe(kundeId: string, tokens: string[], kommentar = ''): Promise<number> {
    const kunde = await this.repo.holeKunde(kundeId);
    let anzahl = 0;
    for (const token of tokens) {
      const a = await this.repo.findeAuftragPerToken(token);
      if (!a || a.kundeId !== kundeId) throw new DienstFehler('Zugriff verweigert.');
      await this.kvEntscheiden(token, 'freigeben', kommentar, `${kunde?.firma ?? kunde?.name} (Portal, Sammelfreigabe)`);
      anzahl++;
    }
    return anzahl;
  }

  /** Neue Sammellieferung ankündigen → jede Uhr bekommt eine Auftragsnummer. */
  async sammellieferungAnkuendigen(
    kundeId: string,
    bezeichnung: string,
    zeilen: AnkuendigungsZeile[],
    bemerkung = '',
  ): Promise<{ lieferung: Sammellieferung; auftraege: KundenAuftrag[] }> {
    const kunde = await this.repo.holeKunde(kundeId);
    if (!kunde) throw new DienstFehler('Unbekannter Kunde.');
    const gueltig = zeilen.filter((z) => z.marke.trim() || z.modell.trim() || z.kommissionsnummer.trim());
    if (gueltig.length === 0) throw new DienstFehler('Bitte mindestens eine Uhr erfassen.');
    const jetzt = this.zeit();
    const lieferung: Sammellieferung = {
      id: neueId('sl'),
      kundeId,
      bezeichnung: bezeichnung.trim() || `Sammellieferung vom ${jetzt.slice(8, 10)}.${jetzt.slice(5, 7)}.${jetzt.slice(0, 4)}`,
      angekuendigtAm: jetzt.slice(0, 10),
      ...(bemerkung.trim() ? { bemerkung: bemerkung.trim() } : {}),
    };
    await this.repo.speichereSammellieferung(lieferung);
    const person = `${kunde.firma ?? kunde.name} (Portal)`;
    const ergebnis: KundenAuftrag[] = [];
    for (const z of gueltig) {
      const a: Auftrag = {
        id: neueId('a'),
        nummer: await this.repo.naechsteAuftragsnummer(this.jetzt().getFullYear()),
        token: neuerToken(),
        kundeId,
        status: 'angekuendigt',
        erstelltAm: jetzt,
        verlauf: [{ zeit: jetzt, status: 'angekuendigt', person }],
        uhr: { typ: 'Armbanduhr', marke: z.marke.trim() || 'Sonstige', modell: z.modell.trim(), referenz: z.referenz?.trim() || undefined },
        befundTags: [],
        befundNotiz: z.problem?.trim() || undefined,
        leistungen: [],
        lieferumfang: [],
        prioritaet: 'Normal',
        kommissionsnummer: z.kommissionsnummer.trim() || undefined,
        sammellieferungId: lieferung.id,
        fotos: [],
        notizenKunde: [],
        quelle: 'Geschäftskunden-Portal',
        notizenIntern: [],
        ersatzteile: [],
      };
      await this.repo.speichereAuftrag(a);
      ergebnis.push(zuKundenAuftrag(a, this.sd));
    }
    return { lieferung, auftraege: ergebnis };
  }

  // =====================================================================
  // WERKSTATT-BACKEND (voller Zugriff, nur nach Anmeldung)
  // =====================================================================

  private async auftragOderFehler(id: string): Promise<Auftrag> {
    const a = await this.repo.holeAuftrag(id);
    if (!a) throw new DienstFehler('Auftrag nicht gefunden.');
    return a;
  }

  async statusAendern(auftragId: string, neuerStatus: StatusId, person: string, kommentar?: string): Promise<Auftrag> {
    findeStatus(this.sd, neuerStatus); // wirft Fehler bei unbekanntem Status
    const a = await this.auftragOderFehler(auftragId);
    if (a.status === neuerStatus) return a;
    this.verlaufErgaenzen(a, neuerStatus, person, kommentar);
    if (neuerStatus === 'abgeschlossen' && !a.garantiefall) {
      // Garantie-Enddatum automatisch berechnen (Standard: 24 Monate)
      a.garantieBis = plusMonate(heuteIso(this.jetzt()), this.sd.firma.garantieMonate);
      a.lagerort = 'Ausgang';
    }
    if (neuerStatus === 'eingegangen' && a.quelle === 'Online-Anfrage') a.anfrageAngenommen = true;
    await this.repo.speichereAuftrag(a);
    return a;
  }

  async fotoHinzufuegen(auftragId: string, foto: Omit<Foto, 'id' | 'zeit'>): Promise<Auftrag> {
    const a = await this.auftragOderFehler(auftragId);
    a.fotos.push({ ...foto, id: neueId('f'), zeit: this.zeit() });
    await this.repo.speichereAuftrag(a);
    return a;
  }

  async fotoSichtbarkeit(auftragId: string, fotoId: string, kundensichtbar: boolean): Promise<Auftrag> {
    const a = await this.auftragOderFehler(auftragId);
    const f = a.fotos.find((x) => x.id === fotoId);
    if (f) f.kundensichtbar = kundensichtbar;
    await this.repo.speichereAuftrag(a);
    return a;
  }

  /** KV erstellen/überschreiben. Setzt den Status auf "Kostenvoranschlag erstellt". */
  async kvSpeichern(auftragId: string, positionen: KvPosition[], person: string): Promise<Auftrag> {
    const a = await this.auftragOderFehler(auftragId);
    if (positionen.length === 0) throw new DienstFehler('Der Kostenvoranschlag braucht mindestens eine Position.');
    a.kv = { erstelltAm: this.zeit(), positionen, status: 'offen' };
    a.zahlungsstatus ??= 'offen';
    if (a.status !== 'kv_erstellt') this.verlaufErgaenzen(a, 'kv_erstellt', person);
    await this.repo.speichereAuftrag(a);
    return a;
  }

  async notizHinzufuegen(auftragId: string, art: 'kunde' | 'intern', text: string, autor: string): Promise<Auftrag> {
    const a = await this.auftragOderFehler(auftragId);
    if (!text.trim()) throw new DienstFehler('Die Notiz ist leer.');
    const notiz: Notiz = { zeit: this.zeit(), autor, text: text.trim() };
    (art === 'kunde' ? a.notizenKunde : a.notizenIntern).push(notiz);
    await this.repo.speichereAuftrag(a);
    return a;
  }

  async felderAendern(auftragId: string, felder: Partial<Pick<Auftrag, 'voraussichtlichFertig' | 'deadline' | 'zustaendig' | 'lagerort' | 'kiste' | 'prioritaet'>>): Promise<Auftrag> {
    const a = await this.auftragOderFehler(auftragId);
    Object.assign(a, felder);
    await this.repo.speichereAuftrag(a);
    return a;
  }

  async anfrageAnnehmen(auftragId: string, person: string): Promise<Auftrag> {
    const a = await this.auftragOderFehler(auftragId);
    a.anfrageAngenommen = true;
    a.notizenIntern.push({ zeit: this.zeit(), autor: person, text: 'Online-Anfrage angenommen.' });
    await this.repo.speichereAuftrag(a);
    return a;
  }

  async anfrageAblehnen(auftragId: string, person: string, grund: string): Promise<Auftrag> {
    const a = await this.auftragOderFehler(auftragId);
    a.anfrageAngenommen = false;
    this.verlaufErgaenzen(a, 'storniert', person, grund || 'Anfrage abgelehnt');
    if (grund.trim()) a.notizenKunde.push({ zeit: this.zeit(), autor: person, text: grund.trim() });
    await this.repo.speichereAuftrag(a);
    return a;
  }
}
