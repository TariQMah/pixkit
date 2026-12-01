import { describe, expect, it } from 'vitest';
import { generateQr, inferQrFormat } from '../src/qr.js';
import { BACEN_STATIC_PAYLOAD } from './fixtures.js';

describe('generateQr', () => {
  it('renders a PNG buffer and an SVG string for a valid payload', async () => {
    const png = await generateQr(BACEN_STATIC_PAYLOAD, { format: 'png' });
    expect(png.format).toBe('png');
    expect(png.buffer?.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(
      true,
    );

    const svg = await generateQr(BACEN_STATIC_PAYLOAD, { format: 'svg' });
    expect(svg.svg).toMatch(/<svg/i);
  });

  it('refuses to render an invalid payload', async () => {
    await expect(generateQr('not-a-payload', { format: 'svg' })).rejects.toThrow();
  });

  it('infers format from the file extension', () => {
    expect(inferQrFormat('out.PNG')).toBe('png');
    expect(inferQrFormat('/tmp/pix.svg')).toBe('svg');
    expect(() => inferQrFormat('out.txt')).toThrow(/format/);
  });
});
