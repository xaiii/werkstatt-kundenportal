/**
 * QR-Codes erzeugen – mit der freien Bibliothek "qrcode" direkt im Browser,
 * ohne externen Dienst.
 */
import QRCode from 'qrcode';

export function qrDatenUrl(text: string, breite = 220): Promise<string> {
  return QRCode.toDataURL(text, { width: breite, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1d1d1f', light: '#ffffff' } });
}
