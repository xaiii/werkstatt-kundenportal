import { describe, expect, it } from 'vitest';
import { startDatenbestand, verschiebeDaten } from '../../src/data/demo-repository';
import { istUeberfaellig } from '../../src/logik/status';
import stammdaten from '../../src/data/stammdaten.json';

describe('Demo-Daten', () => {
  const bestand = startDatenbestand('2026-12-01');

  it('enthält ca. 25 Aufträge über alle Status verteilt', () => {
    expect(bestand.auftraege.length).toBe(25);
    const status = new Set(bestand.auftraege.map((a) => a.status));
    expect(status.size).toBeGreaterThanOrEqual(15);
    for (const a of bestand.auftraege) expect(stammdaten.status.some((s) => s.id === a.status)).toBe(true);
  });
  it('enthält Feinart MERS mit Kommissionsnummern in 3 Sammellieferungen', () => {
    const fm = bestand.auftraege.filter((a) => a.kundeId === 'k-feinart');
    expect(fm.length).toBeGreaterThanOrEqual(8);
    expect(fm.every((a) => a.kommissionsnummer && a.sammellieferungId)).toBe(true);
    expect(new Set(fm.map((a) => a.sammellieferungId)).size).toBe(3);
  });
  it('enthält eine Großuhr, einen Garantiefall und genau zwei überfällige Aufträge', () => {
    expect(bestand.auftraege.some((a) => a.uhr.typ === 'Standuhr')).toBe(true);
    expect(bestand.auftraege.some((a) => a.garantiefall)).toBe(true);
    expect(bestand.auftraege.filter((a) => istUeberfaellig(a, '2026-12-01'))).toHaveLength(2);
  });
  it('bleibt auch in Zukunft stimmig (Datumsverschiebung)', () => {
    const spaeter = startDatenbestand('2027-06-15');
    expect(spaeter.auftraege.filter((a) => istUeberfaellig(a, '2027-06-15'))).toHaveLength(2);
  });
  it('verschiebt nur Datumswerte', () => {
    expect(verschiebeDaten({ d: '2026-12-01T10:00:00Z', n: 'W-2026-0001', x: 5 }, 1)).toEqual({
      d: '2026-12-02T10:00:00Z', n: 'W-2026-0001', x: 5,
    });
  });
  it('vergibt eindeutige Auftragsnummern und Tokens', () => {
    expect(new Set(bestand.auftraege.map((a) => a.nummer)).size).toBe(25);
    expect(new Set(bestand.auftraege.map((a) => a.token)).size).toBe(25);
  });
});
