import { describe, expect, it } from 'vitest';
import { erzeugeNachricht, fuelleVorlage, telefonFuerWhatsapp } from '../../src/logik/nachrichten';
import { erzeugeCsv } from '../../src/logik/csv';
import { testUmgebung } from './hilfen';

describe('Benachrichtigungen', () => {
  it('füllt Platzhalter', () => {
    expect(fuelleVorlage('Hallo {name}, {unbekannt}', { name: 'Knut' })).toBe('Hallo Knut, {unbekannt}');
  });
  it('wandelt Telefonnummern für WhatsApp um', () => {
    expect(telefonFuerWhatsapp('0151 00000101')).toBe('4915100000101');
    expect(telefonFuerWhatsapp('+49 (151) 123')).toBe('49151123');
  });
  it('erzeugt KV-Nachricht mit Betrag, Link und mailto/wa.me', async () => {
    const { repo, sd } = testUmgebung();
    const a = (await repo.findeAuftragPerNummer('W-2026-0018'))!;
    const k = (await repo.holeKunde(a.kundeId))!;
    const n = erzeugeNachricht(sd, a, k, 'kv_erstellt', 'https://example.org/#/verfolgung/abc');
    expect(n.betreff).toContain('Rolex Submariner');
    expect(n.text).toContain('Peter Lindqvist');
    expect(n.text).toContain('https://example.org/#/verfolgung/abc');
    expect(n.text).toMatch(/\d+,\d{2}\s€/);
    expect(n.mailtoLink.startsWith('mailto:p.lindqvist%40example.de?subject=')).toBe(true);
    expect(n.whatsappLink.startsWith('https://wa.me/4915100000101?text=')).toBe(true);
  });
});

describe('CSV-Export', () => {
  it('nutzt Semikolon, BOM und maskiert Sonderzeichen', () => {
    const csv = erzeugeCsv(['A', 'B'], [['x;y', 'Er sagte "hi"']]);
    expect(csv.startsWith('﻿A;B\r\n')).toBe(true);
    expect(csv).toContain('"x;y";"Er sagte ""hi"""');
  });
});
