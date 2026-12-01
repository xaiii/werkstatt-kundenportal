/**
 * Datenschutz-Tests: Interne Informationen dürfen NIE im Kundenbereich landen.
 */
import { describe, expect, it } from 'vitest';
import { testUmgebung } from './hilfen';

const VERBOTEN = ['notizenIntern', 'ersatzteile', 'einkaufspreis', 'lagerort', 'kiste', 'zustaendig', 'notizIntern', 'kundeId', 'seriennummer'];

describe('Datenschutz im Kundenbereich', () => {
  it('Kundenansicht enthält keine internen Felder', async () => {
    const { repo, dienste } = testUmgebung();
    for (const a of await repo.listeAuftraege()) {
      const k = await dienste.kundenAuftragPerToken(a.token);
      const json = JSON.stringify(k);
      for (const wort of VERBOTEN) expect(json, `${a.nummer} enthält ${wort}`).not.toContain(`"${wort}"`);
      // keine internen Notiz-Texte
      for (const n of a.notizenIntern) expect(json).not.toContain(n.text);
      // nur kundensichtbare Fotos
      expect(k!.fotos.every((f) => f.kundensichtbar)).toBe(true);
    }
  });
  it('blendet das interne Foto der Rolex aus', async () => {
    const { repo, dienste } = testUmgebung();
    const a = (await repo.findeAuftragPerNummer('W-2026-0018'))!;
    expect(a.fotos).toHaveLength(4);
    const k = (await dienste.kundenAuftragPerToken(a.token))!;
    expect(k.fotos).toHaveLength(3);
  });
  it('Suche per Nummer verlangt die passende PLZ', async () => {
    const { dienste } = testUmgebung();
    expect(await dienste.kundenAuftragPerNummerUndPlz('W-2026-0018', '47443')).toBeDefined();
    expect(await dienste.kundenAuftragPerNummerUndPlz('w-2026-0018', ' 47443 ')).toBeDefined();
    expect(await dienste.kundenAuftragPerNummerUndPlz('W-2026-0018', '47441')).toBeUndefined();
    expect(await dienste.kundenAuftragPerNummerUndPlz('W-2026-9999', '47443')).toBeUndefined();
  });
  it('ungültige oder zu kurze Tokens finden nichts', async () => {
    const { dienste } = testUmgebung();
    expect(await dienste.kundenAuftragPerToken('')).toBeUndefined();
    expect(await dienste.kundenAuftragPerToken('abc')).toBeUndefined();
    expect(await dienste.kundenAuftragPerToken('xxxxxxxxxxxxxxxxxxxx')).toBeUndefined();
  });
  it('Geschäftskunde sieht nur eigene Aufträge', async () => {
    const { dienste } = testUmgebung();
    const eigene = await dienste.geschaeftskundenAuftraege('k-feinart');
    expect(eigene.length).toBe(10);
    expect(eigene.every((a) => a.kommissionsnummer?.startsWith('FM-'))).toBe(true);
  });
  it('Sammelfreigabe fremder Aufträge wird verweigert', async () => {
    const { repo, dienste } = testUmgebung();
    const fremd = (await repo.findeAuftragPerNummer('W-2026-0018'))!;
    await expect(dienste.sammelFreigabe('k-feinart', [fremd.token])).rejects.toThrow('Zugriff verweigert');
    expect((await repo.findeAuftragPerNummer('W-2026-0018'))!.kv!.status).toBe('offen');
  });
});
