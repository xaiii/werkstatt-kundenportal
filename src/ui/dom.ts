/**
 * Kleine Hilfsfunktionen für die Arbeit mit der Webseite (DOM).
 * Wir verzichten bewusst auf ein Framework wie React, damit der Code
 * mit Grundkenntnissen in HTML, CSS und TypeScript verständlich bleibt.
 */
import { esc } from '../logik/format';

/** Sucht ein Element; wirft einen verständlichen Fehler, wenn es fehlt. */
export function $<T extends HTMLElement = HTMLElement>(selektor: string, wurzel: ParentNode = document): T {
  const el = wurzel.querySelector<T>(selektor);
  if (!el) throw new Error(`Element nicht gefunden: ${selektor}`);
  return el;
}

export function $$<T extends HTMLElement = HTMLElement>(selektor: string, wurzel: ParentNode = document): T[] {
  return Array.from(wurzel.querySelectorAll<T>(selektor));
}

/** Kurze Hinweis-Meldung unten auf der Seite. */
export function meldung(text: string, art: 'ok' | 'fehler' = 'ok'): void {
  const el = document.createElement('div');
  el.className = `toast toast-${art}`;
  el.setAttribute('role', 'status');
  el.textContent = text;
  document.body.append(el);
  setTimeout(() => el.classList.add('weg'), 3200);
  setTimeout(() => el.remove(), 3800);
}

/** Öffnet ein Dialogfenster (Modal). Gibt das Dialog-Element zurück. */
export function dialog(titel: string, inhaltHtml: string): HTMLDialogElement {
  const d = document.createElement('dialog');
  d.className = 'dialog';
  d.innerHTML = `
    <div class="dialog-kopf"><h2>${esc(titel)}</h2>
      <button class="knopf-icon" data-schliessen aria-label="Schließen">✕</button></div>
    <div class="dialog-inhalt">${inhaltHtml}</div>`;
  document.body.append(d);
  d.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === d || t.closest('[data-schliessen]')) d.close();
  });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return d;
}

/** Text in die Zwischenablage kopieren (mit Rückfall für ältere Browser). */
export async function kopieren(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/** Datei zum Herunterladen anbieten (z. B. CSV-Export). */
export function herunterladen(dateiname: string, inhalt: string, typ = 'text/csv;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob([inhalt], { type: typ }));
  const a = document.createElement('a');
  a.href = url;
  a.download = dateiname;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Liest ein hochgeladenes Bild und verkleinert es auf max. 1000 px,
 * damit der Browser-Speicher (ca. 5 MB) nicht sofort voll ist.
 */
export function bildVerkleinern(datei: File, maxKante = 1000): Promise<string> {
  return new Promise((resolve, reject) => {
    const leser = new FileReader();
    leser.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
    leser.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Keine gültige Bilddatei.'));
      img.onload = () => {
        const faktor = Math.min(1, maxKante / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * faktor);
        canvas.height = Math.round(img.height * faktor);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(leser.result);
    };
    leser.readAsDataURL(datei);
  });
}

/** Werte eines Formulars als einfaches Objekt (Mehrfachauswahl → Liste). */
export function formularWerte(form: HTMLFormElement): Record<string, string | string[]> {
  const daten = new FormData(form);
  const erg: Record<string, string | string[]> = {};
  for (const [k, v] of daten.entries()) {
    if (typeof v !== 'string') continue;
    if (k.endsWith('[]')) ((erg[k.slice(0, -2)] ??= []) as string[]).push(v);
    else erg[k] = v;
  }
  return erg;
}

/** <option>-Liste aus einem Text-Array bauen. */
export function optionen(werte: readonly string[], ausgewaehlt?: string, leer?: string): string {
  const erste = leer !== undefined ? `<option value="">${esc(leer)}</option>` : '';
  return erste + werte.map((w) => `<option value="${esc(w)}"${w === ausgewaehlt ? ' selected' : ''}>${esc(w)}</option>`).join('');
}

/** Basis-Adresse der Seite (für Verfolgungs-Links und QR-Codes). */
export function seitenBasis(): string {
  return location.origin + location.pathname;
}

export function verfolgungsLink(token: string): string {
  return `${seitenBasis()}#/verfolgung/${token}`;
}
