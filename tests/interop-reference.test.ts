import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { hasError, parsePix as parseWithPixUtils } from 'pix-utils';
import { generateStaticPix } from '../src/generate.js';
import { parsePix } from '../src/parse.js';
import { verifyCrc } from '../src/crc.js';
import { BACEN_STATIC_PAYLOAD } from './fixtures.js';

const execFileAsync = promisify(execFile);
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const pythonParser = join(repoRoot, 'tests/reference/parse_emv.py');

interface ReferenceParse {
  crc: string;
  crcValid: boolean;
  expectedCrc: string;
  payloadFormatIndicator: string | null;
  merchantCategoryCode: string | null;
  transactionCurrency: string | null;
  transactionAmount: string | null;
  countryCode: string | null;
  merchantName: string | null;
  merchantCity: string | null;
  key: string | null;
  infoAdicional: string | null;
  url: string | null;
  txid: string | null;
}

async function parseWithPython(payload: string): Promise<ReferenceParse> {
  const { stdout } = await execFileAsync('python3', [pythonParser, payload]);
  return JSON.parse(stdout) as ReferenceParse;
}

const cases: Array<{
  name: string;
  input: Parameters<typeof generateStaticPix>[0];
  expect: {
    key: string;
    keyType?: string;
    merchantName: string;
    merchantCity: string;
    amount?: string;
    infoAdicional?: string;
    txid: string;
  };
}> = [
  {
    name: 'official Bacen static (EVP, no amount, txid ***)',
    input: {
      key: '123e4567-e12b-12d1-a456-426655440000',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
    },
    expect: {
      key: '123e4567-e12b-12d1-a456-426655440000',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
      txid: '***',
    },
  },
  {
    name: 'amount 10.50, no description',
    input: {
      key: 'email@ex.com',
      merchantName: 'Loja',
      merchantCity: 'Ribeirao Preto',
      amount: '10.50',
    },
    expect: {
      key: 'email@ex.com',
      merchantName: 'Loja',
      merchantCity: 'Ribeirao Preto',
      amount: '10.50',
      txid: '***',
    },
  },
  {
    name: 'description, accents and mixed-case e-mail',
    input: {
      key: 'Loja@Exemplo.COM',
      merchantName: 'Gonçalves',
      merchantCity: 'São Paulo',
      amount: 10.5,
      infoAdicional: 'Pedidoção 123',
    },
    expect: {
      key: 'loja@exemplo.com',
      merchantName: 'Goncalves',
      merchantCity: 'Sao Paulo',
      amount: '10.50',
      infoAdicional: 'Pedidocao 123',
      txid: '***',
    },
  },
  {
    name: 'CPF key',
    input: {
      key: '123.456.789-00',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
    },
    expect: {
      key: '12345678900',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
      txid: '***',
    },
  },
  {
    name: 'numeric CNPJ key',
    input: {
      key: '00.038.166/0001-05',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
    },
    expect: {
      key: '00038166000105',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
      txid: '***',
    },
  },
  {
    name: 'alphanumeric CNPJ key',
    input: {
      key: '12ABC34501DE35',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
    },
    expect: {
      key: '12ABC34501DE35',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
      txid: '***',
    },
  },
  {
    name: 'phone +55 key',
    input: {
      key: '+55 61 91234-5678',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
    },
    expect: {
      key: '+5561912345678',
      merchantName: 'Fulano de Tal',
      merchantCity: 'BRASILIA',
      txid: '***',
    },
  },
  {
    name: 'custom alphanumeric txid',
    input: {
      key: 'loja@exemplo.com',
      merchantName: 'Loja',
      merchantCity: 'Ribeirao Preto',
      amount: '10.50',
      txid: 'PEDIDO42',
    },
    expect: {
      key: 'loja@exemplo.com',
      merchantName: 'Loja',
      merchantCity: 'Ribeirao Preto',
      amount: '10.50',
      txid: 'PEDIDO42',
    },
  },
];

describe('interop with pix-utils and the Python EMV reference parser', () => {
  it('python reference reproduces the official Bacen CRC 1D3D', async () => {
    const parsed = await parseWithPython(BACEN_STATIC_PAYLOAD);
    expect(parsed.crcValid).toBe(true);
    expect(parsed.crc).toBe('1D3D');
    expect(parsed.merchantName).toBe('Fulano de Tal');
    expect(parsed.key).toBe('123e4567-e12b-12d1-a456-426655440000');
    expect(parsed.txid).toBe('***');
  });

  it.each(cases)('$name', async ({ input, expect: expected }) => {
    const generated = generateStaticPix(input);
    expect(verifyCrc(generated.payload)).toBe(true);
    expect(generated.key).toBe(expected.key);
    expect(generated.merchantName).toBe(expected.merchantName);
    expect(generated.merchantCity).toBe(expected.merchantCity);
    expect(generated.txid).toBe(expected.txid);
    if (expected.amount) expect(generated.amount).toBe(expected.amount);
    else expect(generated.amount).toBeUndefined();
    if (expected.infoAdicional) expect(generated.infoAdicional).toBe(expected.infoAdicional);

    const ours = parsePix(generated.payload);
    expect(ours.crcValid).toBe(true);
    expect(ours.key).toBe(expected.key);
    expect(ours.merchantName).toBe(expected.merchantName);
    expect(ours.merchantCity).toBe(expected.merchantCity);
    expect(ours.txid).toBe(expected.txid);
    expect(ours.transactionAmount).toBe(expected.amount);
    expect(ours.transactionCurrency).toBe('986');
    expect(ours.countryCode).toBe('BR');

    const independentlyParsed = parseWithPixUtils(generated.payload);
    expect(hasError(independentlyParsed)).toBe(false);
    if (hasError(independentlyParsed)) return;
    expect(independentlyParsed.merchantName).toBe(expected.merchantName);
    expect(independentlyParsed.merchantCity).toBe(expected.merchantCity);

    const python = await parseWithPython(generated.payload);
    expect(python.crcValid).toBe(true);
    expect(python.key).toBe(expected.key);
    expect(python.merchantName).toBe(expected.merchantName);
    expect(python.merchantCity).toBe(expected.merchantCity);
    expect(python.txid).toBe(expected.txid);
    expect(python.transactionAmount).toBe(expected.amount ?? null);
    expect(python.infoAdicional).toBe(expected.infoAdicional ?? null);
    expect(python.transactionCurrency).toBe('986');
    expect(python.countryCode).toBe('BR');
  });
});
