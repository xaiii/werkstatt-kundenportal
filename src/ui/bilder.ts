/**
 * Platzhalterbilder als SVG (keine echten Fotos nötig).
 * Ein Foto mit src = "demo:werk" wird hier in eine kleine SVG-Grafik
 * umgewandelt. Echte hochgeladene Fotos sind "data:image/..."-Adressen
 * und werden unverändert angezeigt.
 */

interface Motiv {
  gehaeuse: string;
  zifferblatt: string;
  zeiger: string;
  beschriftung: string;
  kratzer?: boolean;
  glanz?: boolean;
  werk?: boolean;
  rueckseite?: boolean;
  taschenuhr?: boolean;
}

const MOTIVE: Record<string, Motiv> = {
  eingang: { gehaeuse: '#b9bcc2', zifferblatt: '#1f2a3a', zeiger: '#e9e4d8', beschriftung: 'Eingang' },
  rueckseite: { gehaeuse: '#b0b3b9', zifferblatt: '#c9ccd1', zeiger: '#888', beschriftung: 'Rückseite', rueckseite: true },
  befund: { gehaeuse: '#a9acb2', zifferblatt: '#1f2a3a', zeiger: '#e9e4d8', beschriftung: 'Befund', kratzer: true },
  werk: { gehaeuse: '#b9bcc2', zifferblatt: '#c8a96a', zeiger: '#6b5a3a', beschriftung: 'Uhrwerk', werk: true },
  vorher: { gehaeuse: '#9fa2a8', zifferblatt: '#2b2b2b', zeiger: '#cfcfcf', beschriftung: 'Vorher', kratzer: true },
  nachher: { gehaeuse: '#d7d9dd', zifferblatt: '#14213a', zeiger: '#f4efe2', beschriftung: 'Nachher', glanz: true },
  held: { gehaeuse: '#d7d9dd', zifferblatt: '#14213a', zeiger: '#f4efe2', beschriftung: '', glanz: true },
  // Galerie-Motive (Vorher/Nachher-Paare)
  'taucher-vorher': { gehaeuse: '#9a9da3', zifferblatt: '#111', zeiger: '#bbb', beschriftung: 'Vorher', kratzer: true },
  'taucher-nachher': { gehaeuse: '#dfe1e5', zifferblatt: '#0d1b2a', zeiger: '#f6f1e4', beschriftung: 'Nachher', glanz: true },
  'chrono-vorher': { gehaeuse: '#b59b5e', zifferblatt: '#e8e0cc', zeiger: '#333', beschriftung: 'Vorher', kratzer: true },
  'chrono-nachher': { gehaeuse: '#d9b968', zifferblatt: '#f4efe2', zeiger: '#1c1c1c', beschriftung: 'Nachher', glanz: true },
  'tasche-vorher': { gehaeuse: '#9e9e9e', zifferblatt: '#ddd6c4', zeiger: '#222', beschriftung: 'Vorher', kratzer: true, taschenuhr: true },
  'tasche-nachher': { gehaeuse: '#d0d0d0', zifferblatt: '#faf6ea', zeiger: '#111', beschriftung: 'Nachher', glanz: true, taschenuhr: true },
};

function uhrSvg(m: Motiv): string {
  const indizes = Array.from({ length: 12 }, (_, i) => {
    const w = (i * 30 * Math.PI) / 180;
    const r1 = i % 3 === 0 ? 50 : 54;
    return `<line x1="${100 + Math.sin(w) * r1}" y1="${100 - Math.cos(w) * r1}" x2="${100 + Math.sin(w) * 60}" y2="${100 - Math.cos(w) * 60}" stroke="${m.zeiger}" stroke-width="${i % 3 === 0 ? 4 : 2}" stroke-linecap="round"/>`;
  }).join('');
  const band = m.taschenuhr
    ? `<circle cx="100" cy="18" r="10" fill="none" stroke="${m.gehaeuse}" stroke-width="5"/><rect x="92" y="22" width="16" height="12" rx="3" fill="${m.gehaeuse}"/>`
    : `<rect x="72" y="0" width="56" height="40" rx="6" fill="${m.gehaeuse}" opacity=".8"/><rect x="72" y="160" width="56" height="40" rx="6" fill="${m.gehaeuse}" opacity=".8"/>`;
  const innen = m.werk
    ? `<circle cx="100" cy="100" r="66" fill="${m.zifferblatt}"/>
       <circle cx="80" cy="88" r="22" fill="none" stroke="${m.zeiger}" stroke-width="3"/>
       <circle cx="124" cy="112" r="16" fill="none" stroke="${m.zeiger}" stroke-width="3" stroke-dasharray="4 3"/>
       <circle cx="118" cy="76" r="5" fill="#b0283a"/><circle cx="86" cy="126" r="5" fill="#b0283a"/><circle cx="140" cy="92" r="4" fill="#b0283a"/>
       <path d="M60 120 Q100 150 140 130" stroke="${m.zeiger}" stroke-width="4" fill="none"/>`
    : m.rueckseite
      ? `<circle cx="100" cy="100" r="66" fill="${m.zifferblatt}"/>${Array.from({ length: 6 }, (_, i) => `<path d="M100 100 L${100 + Math.cos(i) * 60} ${100 + Math.sin(i) * 60}" stroke="#aaa" stroke-width="1.5"/>`).join('')}<circle cx="100" cy="100" r="50" fill="none" stroke="#999" stroke-width="2"/>`
      : `<circle cx="100" cy="100" r="66" fill="${m.zifferblatt}"/>${indizes}
         <line x1="100" y1="100" x2="100" y2="58" stroke="${m.zeiger}" stroke-width="5" stroke-linecap="round"/>
         <line x1="100" y1="100" x2="136" y2="112" stroke="${m.zeiger}" stroke-width="3.5" stroke-linecap="round"/>
         <circle cx="100" cy="100" r="4" fill="${m.zeiger}"/>`;
  const kratzer = m.kratzer
    ? `<g stroke="#fff" stroke-width="1" opacity=".55"><line x1="50" y1="60" x2="80" y2="72"/><line x1="130" y1="140" x2="160" y2="132"/><line x1="40" y1="120" x2="58" y2="150"/><line x1="140" y1="50" x2="165" y2="70"/></g>`
    : '';
  const glanz = m.glanz ? `<path d="M48 70 A60 60 0 0 1 120 38" stroke="#fff" stroke-width="6" fill="none" opacity=".45" stroke-linecap="round"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230">
    <rect width="200" height="230" fill="#f3efe8"/>
    ${band}
    <circle cx="100" cy="100" r="78" fill="${m.gehaeuse}"/>
    <circle cx="100" cy="100" r="72" fill="${m.gehaeuse}" stroke="#00000022" stroke-width="2"/>
    ${m.taschenuhr ? '' : `<rect x="176" y="92" width="10" height="16" rx="3" fill="${m.gehaeuse}"/>`}
    ${innen}${kratzer}${glanz}
    <text x="100" y="220" text-anchor="middle" font-family="Georgia, serif" font-size="14" fill="#6b6257">${m.beschriftung}</text>
  </svg>`;
}

/** Wandelt eine Foto-Quelle in eine anzeigbare Bild-Adresse um. */
export function bildQuelle(src: string): string {
  if (!src.startsWith('demo:')) return src;
  const motiv = MOTIVE[src.slice(5)] ?? MOTIVE.eingang;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(uhrSvg(motiv));
}
