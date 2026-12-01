import { describe, expect, it } from 'vitest';
import { abPreis, datum, esc, euro, plusMonate, plusTage, tageZwischen, zahlAusText } from '../../src/logik/format';

describe('Formatierung', () => {
  it('formatiert Beträge deutsch mit Komma und €', () => {
    expect(euro(1234.5)).toBe('1.234,50\u00a0€');
    expect(euro(0)).toBe('0,00\u00a0€');
    expect(euro(undefined)).toBe('–');
  });
  it('erzeugt Preisrahmen "ab … €"', () => {
    expect(abPreis(380)).toBe('ab 380 €');
    expect(abPreis(1200)).toBe('ab 1.200 €');
  });
  it('formatiert Datum als TT.MM.JJJJ', () => {
    expect(datum('2026-12-01')).toBe('01.12.2026');
    expect(datum('2026-03-09T08:00:00.000Z')).toBe('09.03.2026');
    expect(datum(undefined)).toBe('–');
  });
  it('rechnet mit Tagen und Monaten', () => {
    expect(plusTage('2026-12-30', 3)).toBe('2027-01-02');
    expect(plusMonate('2026-12-01', 24)).toBe('2028-12-01');
    expect(tageZwischen('2026-12-01', '2026-12-11')).toBe(10);
  });
  it('maskiert HTML gegen Einschleusung', () => {
    expect(esc('<script>"x"</script>')).toBe('&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  });
  it('liest deutsche Zahlen', () => {
    expect(zahlAusText('1.234,5')).toBe(1234.5);
    expect(zahlAusText('abc')).toBe(0);
  });
});
