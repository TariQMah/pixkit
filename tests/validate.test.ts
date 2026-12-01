import { describe, expect, it } from 'vitest';
import { validatePix } from '../src/validate.js';
import { BACEN_DYNAMIC_PAYLOAD, BACEN_STATIC_PAYLOAD } from './fixtures.js';

describe('validatePix', () => {
  it('accepts official Bacen static and dynamic payloads', () => {
    expect(validatePix(BACEN_STATIC_PAYLOAD).valid).toBe(true);
    expect(validatePix(BACEN_DYNAMIC_PAYLOAD).valid).toBe(true);
  });

  it('rejects a payload with a wrong CRC', () => {
    const tampered = `${BACEN_STATIC_PAYLOAD.slice(0, -4)}ABCD`;
    const result = validatePix(tampered);
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.code === 'CRC_MISMATCH')).toBe(true);
  });

  it('rejects a truncated payload', () => {
    const result = validatePix('000201');
    expect(result.valid).toBe(false);
  });
});
