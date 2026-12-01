import { describe, expect, it } from 'vitest';
import { PixkitError } from '../src/errors.js';
import { generateStaticPix } from '../src/generate.js';
import { parsePix } from '../src/parse.js';
import { verifyCrc } from '../src/crc.js';
import { BACEN_STATIC_PAYLOAD, PIX_UTILS_STATIC_NO_VALUE_PAYLOAD } from './fixtures.js';

describe('generateStaticPix', () => {
  it('reproduces the official Bacen static payload from the same inputs', () => {
    const result = generateStaticPix({
      key: '123e4567-e12b-12d1-a456-426655440000',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
    });
    expect(result.payload).toBe(BACEN_STATIC_PAYLOAD);
    expect(result.keyType).toBe('evp');
    expect(result.txid).toBe('***');
    expect(verifyCrc(result.payload)).toBe(true);
  });

  it('normalizes accents on merchant city and name without forcing uppercase', () => {
    const result = generateStaticPix({
      key: '123e4567-e12b-12d1-a456-426655440000',
      merchantName: 'Fulano de Tal',
      merchantCity: 'Brasília',
    });
    expect(result.merchantCity).toBe('Brasilia');
    expect(result.payload).toContain('5913Fulano de Tal');
    expect(result.payload).toContain('6008Brasilia');
  });

  it('formats amount with two decimal places and includes field 54', () => {
    const result = generateStaticPix({
      key: 'thalesog@me.com',
      merchantName: 'THALES OGLIARI',
      merchantCity: 'SAO MIGUEL DO O',
      amount: 10,
      infoAdicional: 'Pedido 123',
    });
    expect(result.amount).toBe('10.00');
    expect(result.payload).toContain('540510.00');
    const parsed = parsePix(result.payload);
    expect(parsed.transactionAmount).toBe('10.00');
    expect(parsed.infoAdicional).toBe('Pedido 123');
  });

  it('can generate the pix-utils no-value fixture when inputs already match their normalization', () => {
    const result = generateStaticPix({
      key: 'thalesog@me.com',
      merchantName: 'THALES OGLIARI',
      merchantCity: 'SAO MIGUEL DO O',
      infoAdicional: 'Pedido 123',
    });
    expect(result.payload).toBe(PIX_UTILS_STATIC_NO_VALUE_PAYLOAD);
  });

  it('strips CPF punctuation and embeds only digits', () => {
    const result = generateStaticPix({
      key: '123.456.789-00',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
    });
    expect(result.key).toBe('12345678900');
    expect(result.keyType).toBe('cpf');
    expect(result.payload).toContain('011112345678900');
  });

  it('accepts the official alphanumeric CNPJ example from the Bacen manual §2.5.1', () => {
    const result = generateStaticPix({
      key: '12ABC34501DE35',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
    });
    expect(result.keyType).toBe('cnpj');
    expect(result.key).toBe('12ABC34501DE35');
  });

  it('accepts a +55 phone and strips punctuation', () => {
    const result = generateStaticPix({
      key: '+55 61 91234-5678',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
    });
    expect(result.keyType).toBe('phone');
    expect(result.key).toBe('+5561912345678');
  });

  it('rejects a non-alphanumeric txid', () => {
    expect(() =>
      generateStaticPix({
        key: 'a@b.com',
        merchantName: 'Loja',
        merchantCity: 'Sao Paulo',
        txid: 'id com espaço',
      }),
    ).toThrow(PixkitError);
  });

  it('rejects a zero or negative amount', () => {
    expect(() =>
      generateStaticPix({
        key: 'a@b.com',
        merchantName: 'Loja',
        merchantCity: 'Sao Paulo',
        amount: 0,
      }),
    ).toThrow(/positive/);
  });

  it('warns when the merchant name is truncated to 25 characters', () => {
    const result = generateStaticPix({
      key: 'a@b.com',
      merchantName: 'Um Nome Extremamente Longo Para Caber No Campo',
      merchantCity: 'Sao Paulo',
    });
    expect(result.merchantName).toHaveLength(25);
    expect(result.warnings.some((warning) => warning.includes('merchantName'))).toBe(true);
  });

  it('normalizes ç, ã and similar accents in name, city and description', () => {
    const result = generateStaticPix({
      key: 'loja@exemplo.com',
      merchantName: 'Gonçalves',
      merchantCity: 'São Paulo',
      infoAdicional: 'Pedidoção 123',
      amount: '10.50',
    });
    expect(result.merchantName).toBe('Goncalves');
    expect(result.merchantCity).toBe('Sao Paulo');
    expect(result.infoAdicional).toBe('Pedidocao 123');
    expect(result.amount).toBe('10.50');
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('reproduces the Editor demo command (email, 10.50, Loja, Ribeirao Preto)', () => {
    const result = generateStaticPix({
      key: 'email@ex.com',
      merchantName: 'Loja',
      merchantCity: 'Ribeirão Preto',
      amount: '10.50',
    });
    expect(result.key).toBe('email@ex.com');
    expect(result.merchantCity).toBe('Ribeirao Preto');
    expect(result.amount).toBe('10.50');
    expect(result.payload).toContain('540510.50');
    expect(result.payload).toContain('6014Ribeirao Preto');
    expect(verifyCrc(result.payload)).toBe(true);
  });
});
