/**
 * Erlaubt Seiten, die aktuelle Ansicht neu zu zeichnen (z. B. nach dem
 * Speichern), ohne main.ts importieren zu müssen.
 */
let neuZeichnen: () => void = () => location.reload();

export function setzeNeuZeichnen(fn: () => void): void {
  neuZeichnen = fn;
}

export function neuLaden(): void {
  neuZeichnen();
}
