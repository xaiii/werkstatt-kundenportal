/**
 * Gemeinsamer Zugriff auf Datenquelle, Stammdaten und Geschäftslogik.
 * Jede Seite importiert einfach `app` und hat alles, was sie braucht.
 */
import { repo, stammdaten } from './data';
import { Dienste } from './logik/dienste';

export const app = {
  repo,
  sd: stammdaten,
  dienste: new Dienste(repo, stammdaten),
};
