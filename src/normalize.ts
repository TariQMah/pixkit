import { PixkitError } from './errors.js';
import { MERCHANT_CITY_MAX, MERCHANT_NAME_MAX } from './emv.js';

/**
 * EMV Merchant Name / City must be a restricted ASCII subset.
 * Accents are stripped (Brasília -> Brasilia); everything outside
 * letters, digits, space and a small punctuation set is dropped.
 * Case is preserved so official Bacen examples can be reproduced.
 */
const ALLOWED = /[^A-Za-z0-9 .,-]/g;

export function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(/\p{M}/gu, '');
}

export function normalizeMerchantText(
  input: string,
  maxLength: number,
  field: 'merchantName' | 'merchantCity',
): { value: string; truncated: boolean; changed: boolean } {
  const stripped = stripDiacritics(input).replace(ALLOWED, ' ').replace(/\s+/g, ' ').trim();

  if (stripped.length === 0) {
    throw new PixkitError('INVALID_MERCHANT_TEXT', `${field} is empty after ASCII normalization`);
  }

  const truncated = stripped.length > maxLength;
  const value = truncated ? stripped.slice(0, maxLength).trim() : stripped;
  if (value.length === 0) {
    throw new PixkitError(
      'INVALID_MERCHANT_TEXT',
      `${field} is empty after ASCII normalization and truncation`,
    );
  }
  return { value, truncated, changed: value !== input };
}

export function normalizeMerchantName(input: string) {
  return normalizeMerchantText(input, MERCHANT_NAME_MAX, 'merchantName');
}

export function normalizeMerchantCity(input: string) {
  return normalizeMerchantText(input, MERCHANT_CITY_MAX, 'merchantCity');
}

/**
 * infoAdicional is a free-text field, but EMV TLV length is a 2-digit character
 * count and bank readers expect a single-byte (ASCII) payload. Accents are
 * stripped; remaining non-ASCII is dropped.
 */
export function normalizeAdditionalInfo(input: string): { value: string; changed: boolean } {
  const stripped = stripDiacritics(input)
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripped.length === 0) {
    throw new PixkitError(
      'INVALID_INFO_ADICIONAL',
      'infoAdicional is empty after ASCII normalization',
    );
  }
  return { value: stripped, changed: stripped !== input };
}
