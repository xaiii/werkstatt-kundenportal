/**
 * Tests der Hauptabläufe auf Ebene der Geschäftslogik.
 */
import { describe, expect, it } from 'vitest';
import { testUmgebung } from './hilfen';

describe('Online-Anfrage', () => {
  it('legt Auftrag mit Status "Angekündigt" und neuer Nummer an', async () => {
    const { repo, dienste } = testUmgebung();
    const erg = await dienste.anfrageAnlegen({
      name: 'Test Kunde', email: 't@example.de', telefon: '0151 1', plz: '47441', kontaktweg: 'E-Mail',
      uhrentyp: 'Armbanduhr', marke: 'Omega', modell: 'Speedmaster', antrieb: 'Handaufzug',
      problemTags: ['steht'], beschreibung: 'Bleibt stehen', wunschtermin: '2026-12-10', fotos: ['data:image/png;base64,AAA'],
    });
    expect(erg.nummer).toBe('W-2026-0026');
    const a = (await repo.findeAuftragPerToken(erg.token))!;
    expect(a.status).toBe('angekuendigt');
    expect(a.quelle).toBe('Online-Anfrage');
    expect(a.anfrageAngenommen).toBe(false);
    expect(a.fotos[0].kundensichtbar).toBe(true);
    expect(await dienste.kundenAuftragPerNummerUndPlz(erg.nummer, '47441')).toBeDefined();
  });
  it('verlangt Pflichtfelder', async () => {
    const { dienste } = testUmgebung();
    await expect(dienste.anfrageAnlegen({ name: '', email: '', telefon: '', plz: '', kontaktweg: 'E-Mail', uhrentyp: '', marke: '', modell: '', antrieb: '', problemTags: [], beschreibung: '', fotos: [] })).rejects.toThrow();
  });
});

describe('KV-Freigabe durch Kunden', () => {
  it('Freigabe setzt Status, Verlauf und Kommentar', async () => {
    const { repo, dienste } = testUmgebung();
    const a = (await repo.findeAuftragPerNummer('W-2026-0018'))!;
    const k = await dienste.kvEntscheiden(a.token, 'freigeben', 'Bitte nur leicht polieren');
    expect(k.status).toBe('freigegeben');
    expect(k.kv!.status).toBe('freigegeben');
    expect(k.kv!.entscheidung!.kommentar).toBe('Bitte nur leicht polieren');
    const neu = (await repo.findeAuftragPerNummer('W-2026-0018'))!;
    expect(neu.verlauf.at(-1)).toMatchObject({ status: 'freigegeben', person: 'Kunde (online)' });
    await expect(dienste.kvEntscheiden(a.token, 'ablehnen', '')).rejects.toThrow('bereits entschieden');
  });
  it('Ablehnung führt zu "Abgelehnt – Rücksendung unrepariert"', async () => {
    const { repo, dienste } = testUmgebung();
    const a = (await repo.findeAuftragPerNummer('W-2026-0018'))!;
    const k = await dienste.kvEntscheiden(a.token, 'ablehnen', '');
    expect(k.status).toBe('abgelehnt');
    expect(k.statusName).toContain('Rücksendung');
  });
});

describe('Geschäftskunden-Portal', () => {
  it('Sammelfreigabe gibt mehrere KVs frei', async () => {
    const { dienste } = testUmgebung();
    const offen = (await dienste.geschaeftskundenAuftraege('k-feinart')).filter((a) => a.kv?.status === 'offen');
    expect(offen.length).toBe(2);
    const n = await dienste.sammelFreigabe('k-feinart', offen.map((a) => a.token));
    expect(n).toBe(2);
    const danach = await dienste.geschaeftskundenAuftraege('k-feinart');
    expect(danach.filter((a) => a.kv?.status === 'offen')).toHaveLength(0);
  });
  it('Ankündigung erzeugt Sammellieferung und Aufträge mit Nummern', async () => {
    const { dienste } = testUmgebung();
    const erg = await dienste.sammellieferungAnkuendigen('k-feinart', 'Testlieferung', [
      { kommissionsnummer: 'FM-T-1', marke: 'Rolex', modell: 'GMT-Master' },
      { kommissionsnummer: 'FM-T-2', marke: 'Omega', modell: 'Constellation', problem: 'steht' },
      { kommissionsnummer: '', marke: '', modell: '' },
    ]);
    expect(erg.auftraege.map((a) => a.nummer)).toEqual(['W-2026-0026', 'W-2026-0027']);
    expect(erg.auftraege.every((a) => a.sammellieferungId === erg.lieferung.id && a.status === 'angekuendigt')).toBe(true);
    expect((await dienste.sammellieferungen('k-feinart')).length).toBe(4);
  });
});

describe('Werkstatt-Backend', () => {
  it('Statuswechsel wird mit Zeit und Person protokolliert, Garantie berechnet', async () => {
    const { repo, dienste } = testUmgebung();
    const a = (await repo.findeAuftragPerNummer('W-2026-0003'))!; // Breitling, fertig
    const neu = await dienste.statusAendern(a.id, 'abgeschlossen', 'Knut');
    expect(neu.verlauf.at(-1)).toMatchObject({ status: 'abgeschlossen', person: 'Knut', zeit: '2026-12-01T10:00:00.000Z' });
    expect(neu.garantieBis).toBe('2028-12-01');
  });
  it('KV erstellen setzt Status "Kostenvoranschlag erstellt"', async () => {
    const { repo, dienste } = testUmgebung();
    const a = (await repo.findeAuftragPerNummer('W-2026-0016'))!; // Großuhr in Befundung
    const neu = await dienste.kvSpeichern(a.id, [{ art: 'Arbeit', bezeichnung: 'Großuhr-Service', menge: 4, einzelpreisNetto: 85 }], 'Knut');
    expect(neu.status).toBe('kv_erstellt');
    expect(neu.kv!.status).toBe('offen');
  });
  it('Fotos und Notizen: nur Kundenteile erscheinen im Kundenbereich', async () => {
    const { repo, dienste } = testUmgebung();
    const a = (await repo.findeAuftragPerNummer('W-2026-0016'))!;
    await dienste.fotoHinzufuegen(a.id, { kategorie: 'Werk', kundensichtbar: false, src: 'data:x' });
    await dienste.notizHinzufuegen(a.id, 'intern', 'GEHEIM-123', 'Knut');
    await dienste.notizHinzufuegen(a.id, 'kunde', 'Hallo Kunde', 'Knut');
    let k = (await dienste.kundenAuftragPerToken(a.token))!;
    expect(JSON.stringify(k)).not.toContain('GEHEIM-123');
    expect(k.notizen.at(-1)!.text).toBe('Hallo Kunde');
    expect(k.fotos.some((f) => f.src === 'data:x')).toBe(false);
    const foto = (await repo.holeAuftrag(a.id))!.fotos.at(-1)!;
    await dienste.fotoSichtbarkeit(a.id, foto.id, true);
    k = (await dienste.kundenAuftragPerToken(a.token))!;
    expect(k.fotos.some((f) => f.src === 'data:x')).toBe(true);
  });
  it('Anfrage annehmen und ablehnen', async () => {
    const { repo, dienste } = testUmgebung();
    const anfragen = (await repo.listeAuftraege()).filter((a) => a.quelle === 'Online-Anfrage' && a.anfrageAngenommen === false);
    expect(anfragen).toHaveLength(2);
    expect((await dienste.anfrageAnnehmen(anfragen[0].id, 'Knut')).anfrageAngenommen).toBe(true);
    expect((await dienste.anfrageAblehnen(anfragen[1].id, 'Knut', 'Leider keine Ersatzteile')).status).toBe('storniert');
  });
  it('Zurücksetzen stellt die Demo wieder her', async () => {
    const { repo, dienste } = testUmgebung();
    const a = (await repo.findeAuftragPerNummer('W-2026-0018'))!;
    await dienste.kvEntscheiden(a.token, 'freigeben', '');
    await repo.zuruecksetzen();
    expect((await repo.findeAuftragPerNummer('W-2026-0018'))!.status).toBe('warten_freigabe');
  });
});
