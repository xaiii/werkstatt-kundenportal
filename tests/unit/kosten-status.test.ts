import { describe, expect, it } from 'vitest';
import { abweichungProzent, berechneSummen } from '../../src/logik/kosten';
import { fortschrittProzent, istUeberfaellig, kundenZeitleiste } from '../../src/logik/status';
import stammdaten from '../../src/data/stammdaten.json';

describe('Kostenvoranschlag', () => {
  it('berechnet Netto, 19 % MwSt und Brutto', () => {
    const s = berechneSummen([
      { art: 'Arbeit', bezeichnung: 'Revision', menge: 4, einzelpreisNetto: 85 },
      { art: 'Ersatzteil', bezeichnung: 'Krone', menge: 1, einzelpreisNetto: 165 },
    ]);
    expect(s).toEqual({ netto: 505, mwst: 95.95, brutto: 600.95 });
  });
  it('rundet auf Cent', () => {
    const s = berechneSummen([{ art: 'Arbeit', bezeichnung: 'x', menge: 0.33, einzelpreisNetto: 85 }]);
    expect(s.netto).toBe(28.05);
    expect(s.brutto).toBe(33.38);
  });
  it('zeigt Abweichung zwischen KV und Endpreis', () => {
    expect(abweichungProzent(100, 110)).toBe(10);
  });
});

describe('Status und Zeitleiste', () => {
  it('fasst interne Status zu Kundenphasen zusammen', () => {
    const z = kundenZeitleiste(stammdaten, 'revision', [
      { zeit: '2026-11-01T10:00:00Z', status: 'eingegangen' },
      { zeit: '2026-11-03T10:00:00Z', status: 'kv_erstellt' },
      { zeit: '2026-11-05T10:00:00Z', status: 'freigegeben' },
      { zeit: '2026-11-06T10:00:00Z', status: 'revision' },
    ]);
    expect(z).toHaveLength(7);
    expect(z.map((s) => s.zustand)).toEqual(['erledigt', 'erledigt', 'erledigt', 'aktuell', 'offen', 'offen', 'offen']);
    expect(z[3].erreichtAm).toBe('2026-11-05T10:00:00Z');
  });
  it('markiert abgeschlossene Aufträge komplett als erledigt', () => {
    const z = kundenZeitleiste(stammdaten, 'abgeschlossen', [{ zeit: '2026-11-01', status: 'abgeschlossen' }]);
    expect(z.every((s) => s.zustand === 'erledigt')).toBe(true);
  });
  it('erkennt überfällige Aufträge', () => {
    expect(istUeberfaellig({ status: 'revision', deadline: '2026-11-30' }, '2026-12-01')).toBe(true);
    expect(istUeberfaellig({ status: 'fertig', deadline: '2026-11-30' }, '2026-12-01')).toBe(false);
    expect(istUeberfaellig({ status: 'revision', deadline: '2026-12-01' }, '2026-12-01')).toBe(false);
  });
  it('berechnet Fortschritt in Prozent', () => {
    expect(fortschrittProzent(stammdaten, 'angekuendigt')).toBe(0);
    expect(fortschrittProzent(stammdaten, 'abgeschlossen')).toBe(100);
  });
});
