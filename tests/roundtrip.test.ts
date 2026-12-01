import { describe, expect, it } from 'vitest';
import { generateStaticPix } from '../src/generate.js';
import { parsePix } from '../src/parse.js';
import { validatePix } from '../src/validate.js';

const samples = [
  {
    key: '123e4567-e12b-12d1-a456-426655440000',
    merchantName: 'Fulano de Tal',
    merchantCity: 'BRASILIA',
  },
  {
    key: 'fulano_da_silva.recebedor@example.com',
    merchantName: 'Loja do Fulano',
    merchantCity: 'Sao Paulo',
    amount: '99.90',
    txid: 'PEDIDO42',
    infoAdicional: 'Pedido 42',
  },
  {
    key: '+5561912345678',
    merchantName: 'Café da Esquina',
    merchantCity: 'Brasília',
    amount: 7.5,
  },
  {
    key: '00.038.166/0001-05',
    merchantName: 'Empresa Exemplo',
    merchantCity: 'Curitiba',
    txid: 'txidComposto123',
  },
];

describe('generate -> parse -> validate round trip', () => {
  it.each(samples)('round-trips %#', (input) => {
    const generated = generateStaticPix(input);
    const parsed = parsePix(generated.payload);
    const validated = validatePix(generated.payload);

    expect(validated.valid).toBe(true);
    expect(parsed.kind).toBe('static');
    expect(parsed.crcValid).toBe(true);
    expect(parsed.key).toBe(generated.key);
    expect(parsed.merchantName).toBe(generated.merchantName);
    expect(parsed.merchantCity).toBe(generated.merchantCity);
    expect(parsed.txid).toBe(generated.txid);
    expect(parsed.transactionAmount).toBe(generated.amount);
    expect(parsed.infoAdicional).toBe(generated.infoAdicional);
  });
});
