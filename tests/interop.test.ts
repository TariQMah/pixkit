import { describe, expect, it } from 'vitest';
import { hasError, parsePix as parseWithPixUtils } from 'pix-utils';
import { generateStaticPix } from '../src/generate.js';
import { parsePix } from '../src/parse.js';
import { BACEN_STATIC_PAYLOAD, PIX_UTILS_STATIC_PAYLOAD } from './fixtures.js';

/**
 * Cross-check with the independent npm library `pix-utils` (thalesog/pix-utils)
 * so our generator stays compatible with a parser we did not write.
 */
describe('interop with pix-utils', () => {
  it('lets pix-utils parse a payload we generate', () => {
    const generated = generateStaticPix({
      key: 'thalesog@me.com',
      merchantName: 'THALES OGLIARI',
      merchantCity: 'SAO MIGUEL DO O',
      amount: 10,
      infoAdicional: 'Pedido 123',
    });
    expect(generated.payload).toBe(PIX_UTILS_STATIC_PAYLOAD);

    const independentlyParsed = parseWithPixUtils(generated.payload);
    expect(hasError(independentlyParsed)).toBe(false);
    if (hasError(independentlyParsed)) return;
    expect(independentlyParsed.type).toBe('STATIC');
    expect(independentlyParsed.merchantName).toBe('THALES OGLIARI');
    expect(independentlyParsed.merchantCity).toBe('SAO MIGUEL DO O');
  });

  it('lets pix-utils parse the official Bacen static example, and we parse pix-utils fixtures', () => {
    const bacenViaUtils = parseWithPixUtils(BACEN_STATIC_PAYLOAD);
    expect(hasError(bacenViaUtils)).toBe(false);
    if (hasError(bacenViaUtils)) return;
    expect(bacenViaUtils.type).toBe('STATIC');

    const fromTheirFixture = parsePix(PIX_UTILS_STATIC_PAYLOAD);
    expect(fromTheirFixture.key).toBe('thalesog@me.com');
    expect(fromTheirFixture.crcValid).toBe(true);
  });
});
