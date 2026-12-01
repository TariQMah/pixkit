import { describe, expect, it } from 'vitest';
import { computeExpectedCrc, crc16ccitt, verifyCrc } from '../src/crc.js';
import {
  BACEN_DYNAMIC_PAYLOAD,
  BACEN_DYNAMIC_PAYLOAD_V2_FF24,
  BACEN_STATIC_PAYLOAD,
  CRC_ISO_CHECK_INPUT,
  CRC_ISO_CHECK_VALUE,
  PIX_UTILS_STATIC_PAYLOAD,
  QRCODE_PIX_BASIC_PAYLOAD,
} from './fixtures.js';

describe('crc16ccitt', () => {
  it('matches the CRC-16/CCITT-FALSE check value of 123456789 (29B1)', () => {
    expect(crc16ccitt(CRC_ISO_CHECK_INPUT)).toBe(CRC_ISO_CHECK_VALUE);
  });

  it('reproduces the official Bacen static example CRC 1D3D', () => {
    expect(computeExpectedCrc(BACEN_STATIC_PAYLOAD)).toBe('1D3D');
    expect(verifyCrc(BACEN_STATIC_PAYLOAD)).toBe(true);
  });

  it('reproduces the official Bacen dynamic example CRC 64E4', () => {
    expect(computeExpectedCrc(BACEN_DYNAMIC_PAYLOAD)).toBe('64E4');
    expect(verifyCrc(BACEN_DYNAMIC_PAYLOAD)).toBe(true);
  });

  it('reproduces the older official dynamic example CRC FF24 (pix-api#79)', () => {
    expect(computeExpectedCrc(BACEN_DYNAMIC_PAYLOAD_V2_FF24)).toBe('FF24');
    expect(verifyCrc(BACEN_DYNAMIC_PAYLOAD_V2_FF24)).toBe(true);
  });

  it('reproduces the pix-utils and qrcode-pix fixture CRCs', () => {
    expect(computeExpectedCrc(PIX_UTILS_STATIC_PAYLOAD)).toBe('0DC6');
    expect(verifyCrc(PIX_UTILS_STATIC_PAYLOAD)).toBe(true);
    expect(computeExpectedCrc(QRCODE_PIX_BASIC_PAYLOAD)).toBe('102F');
    expect(verifyCrc(QRCODE_PIX_BASIC_PAYLOAD)).toBe(true);
  });

  it('detects a tampered CRC', () => {
    const tampered = `${BACEN_STATIC_PAYLOAD.slice(0, -4)}ABCD`;
    expect(verifyCrc(tampered)).toBe(false);
  });
});
