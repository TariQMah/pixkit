import { describe, expect, it } from 'vitest';
import { parsePix } from '../src/parse.js';
import {
  BACEN_DYNAMIC_PAYLOAD,
  BACEN_DYNAMIC_PAYLOAD_V2_FF24,
  BACEN_STATIC_PAYLOAD,
  PIX_UTILS_DYNAMIC_PAYLOAD,
  PIX_UTILS_STATIC_PAYLOAD,
  QRCODE_PIX_BASIC_PAYLOAD,
} from './fixtures.js';

describe('parsePix', () => {
  it('parses the official Bacen static example', () => {
    const parsed = parsePix(BACEN_STATIC_PAYLOAD);
    expect(parsed.kind).toBe('static');
    expect(parsed.crcValid).toBe(true);
    expect(parsed.key).toBe('123e4567-e12b-12d1-a456-426655440000');
    expect(parsed.keyType).toBe('evp');
    expect(parsed.merchantName).toBe('Fulano de Tal');
    expect(parsed.merchantCity).toBe('BRASILIA');
    expect(parsed.txid).toBe('***');
    expect(parsed.transactionAmount).toBeUndefined();
    expect(parsed.url).toBeUndefined();
  });

  it('parses the official Bacen dynamic example and exposes the location URL as read-only', () => {
    const parsed = parsePix(BACEN_DYNAMIC_PAYLOAD);
    expect(parsed.kind).toBe('dynamic');
    expect(parsed.crcValid).toBe(true);
    expect(parsed.pointOfInitiationMethod).toBe('12');
    expect(parsed.url).toBe('pix.example.com/8b3da2f39a4140d1a91abd93113bd441');
    expect(parsed.key).toBeUndefined();
  });

  it('parses the older official dynamic example (FF24) including amount and txid', () => {
    const parsed = parsePix(BACEN_DYNAMIC_PAYLOAD_V2_FF24);
    expect(parsed.kind).toBe('dynamic');
    expect(parsed.url).toBe('example.com/pix/8b3da2f3-9a41-40d1-a91a-bd93113bd441');
    expect(parsed.transactionAmount).toBe('123.45');
    expect(parsed.txid).toBe('RP12345678-2019');
  });

  it('parses pix-utils and qrcode-pix fixtures (including uppercase GUI)', () => {
    const fromUtils = parsePix(PIX_UTILS_STATIC_PAYLOAD);
    expect(fromUtils.kind).toBe('static');
    expect(fromUtils.key).toBe('thalesog@me.com');
    expect(fromUtils.infoAdicional).toBe('Pedido 123');
    expect(fromUtils.transactionAmount).toBe('10.00');

    const fromQr = parsePix(QRCODE_PIX_BASIC_PAYLOAD);
    expect(fromQr.kind).toBe('static');
    expect(fromQr.key).toBe('test@mail.com.br');
    expect(fromQr.merchantName).toBe('FULANO DE TAL');

    const dynamic = parsePix(PIX_UTILS_DYNAMIC_PAYLOAD);
    expect(dynamic.kind).toBe('dynamic');
    expect(dynamic.url).toBe('payload.psp.com/3ec9d2f9-5f03-4e0e-820d-63a81e769e87');
  });

  it('ignores line wraps and indent when pasting a Copia e Cola', () => {
    // Mimic the official PDF, which wraps the UUID and indents the next line.
    const wrapped = `  ${BACEN_STATIC_PAYLOAD.slice(0, 64)}\n  ${BACEN_STATIC_PAYLOAD.slice(64)}  `;
    const parsed = parsePix(wrapped);
    expect(parsed.payload).toBe(BACEN_STATIC_PAYLOAD);
    expect(parsed.crcValid).toBe(true);
  });
});
