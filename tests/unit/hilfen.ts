// Gemeinsame Hilfen für die Unit-Tests.
import { DemoRepository, fluechtigerSpeicher } from '../../src/data/demo-repository';
import { Dienste } from '../../src/logik/dienste';
import stammdaten from '../../src/data/stammdaten.json';

export const HEUTE = '2026-12-01';

export function testUmgebung() {
  const repo = new DemoRepository(fluechtigerSpeicher(), HEUTE);
  const dienste = new Dienste(repo, stammdaten, () => new Date(HEUTE + 'T10:00:00Z'));
  return { repo, dienste, sd: stammdaten };
}
