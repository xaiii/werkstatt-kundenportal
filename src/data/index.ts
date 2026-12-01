/**
 * Hier wird entschieden, WELCHE Datenquelle die App benutzt.
 *
 * Aktuell: immer der Demo-Modus.
 * Später (siehe README, Abschnitt "Echtes Backend anschließen"):
 *   if (import.meta.env.VITE_SUPABASE_URL) return new SupabaseRepository(...)
 */
import type { Repository } from './repository';
import { DemoRepository, fluechtigerSpeicher, type Speicher } from './demo-repository';
import stammdatenJson from './stammdaten.json';
import type { Stammdaten } from '../typen';

function browserSpeicher(): Speicher {
  try {
    const test = '__test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return localStorage;
  } catch {
    // z. B. privater Modus mit gesperrtem Speicher → Daten nur bis zum Neuladen
    return fluechtigerSpeicher();
  }
}

export const repo: Repository = new DemoRepository(browserSpeicher());

/** Die Stammdaten (Leistungen, Preise, Tags …) aus src/data/stammdaten.json. */
export const stammdaten: Stammdaten = stammdatenJson;
