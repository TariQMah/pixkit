import { execFile } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { generateStaticPix } from '../src/generate.js';
import { generateQr } from '../src/qr.js';
import { BACEN_STATIC_PAYLOAD } from './fixtures.js';

const execFileAsync = promisify(execFile);

function decodePngWithJsQR(buffer: Buffer): string | undefined {
  const png = PNG.sync.read(buffer);
  const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  return decoded?.data;
}

async function zbarAvailable(): Promise<boolean> {
  try {
    await execFileAsync('zbarimg', ['--help']);
    return true;
  } catch {
    return false;
  }
}

async function decodeWithZbar(filePath: string): Promise<string> {
  const { stdout } = await execFileAsync('zbarimg', ['--raw', '-q', filePath], {
    encoding: 'utf8',
  });
  return stdout.replace(/\r?\n$/, '');
}

const payloads = [
  {
    name: 'official Bacen static',
    payload: BACEN_STATIC_PAYLOAD,
  },
  {
    name: 'Editor demo (email, 10.50, Ribeirao Preto)',
    payload: generateStaticPix({
      key: 'email@ex.com',
      merchantName: 'Loja',
      merchantCity: 'Ribeirão Preto',
      amount: '10.50',
    }).payload,
  },
  {
    name: 'accents and description',
    payload: generateStaticPix({
      key: 'loja@exemplo.com',
      merchantName: 'Gonçalves',
      merchantCity: 'São Paulo',
      infoAdicional: 'Pedidoção 123',
      amount: 10.5,
      txid: 'PEDIDO42',
    }).payload,
  },
];

describe('QR PNG decode (jsQR, and zbarimg when installed)', () => {
  it.each(payloads)('decodes $name PNG byte-for-byte', async ({ payload }) => {
    const qr = await generateQr(payload, { format: 'png' });
    expect(qr.buffer).toBeDefined();
    const decoded = decodePngWithJsQR(qr.buffer!);
    expect(decoded).toBe(payload);

    if (await zbarAvailable()) {
      const dir = await mkdtemp(join(tmpdir(), 'pixkit-zbar-'));
      const file = join(dir, 'pix.png');
      await writeFile(file, qr.buffer!);
      expect(await decodeWithZbar(file)).toBe(payload);
    }
  });

  it('writes a well-formed SVG for the same payloads (payload also recoverable from the PNG twin)', async () => {
    for (const { payload } of payloads) {
      const svg = await generateQr(payload, { format: 'svg' });
      expect(svg.svg).toMatch(/<svg/i);
      const pngTwin = await generateQr(payload, { format: 'png' });
      expect(decodePngWithJsQR(pngTwin.buffer!)).toBe(payload);
    }
  });
});
