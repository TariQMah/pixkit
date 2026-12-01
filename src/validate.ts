import { computeExpectedCrc } from './crc.js';
import {
  COUNTRY_BR,
  CURRENCY_BRL,
  EMPTY_TXID,
  KEY_MAX,
  MERCHANT_CITY_MAX,
  MERCHANT_NAME_MAX,
  PAYLOAD_FORMAT_INDICATOR,
  TXID_MAX,
  URL_MAX,
} from './emv.js';
import { PixkitError } from './errors.js';
import { detectAndNormalizeKey } from './keys.js';
import { parsePix, sanitizePayload } from './parse.js';
import type { ParsedPix } from './types.js';

export type ValidationSeverity = 'error' | 'warning';

export interface ValidationIssue {
  code: string;
  message: string;
  severity: ValidationSeverity;
  field?: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  parsed?: ParsedPix;
}

const TXID_RE = /^[A-Za-z0-9]{1,25}$/;

function error(code: string, message: string, field?: string): ValidationIssue {
  return { code, message, severity: 'error', field };
}

function warning(code: string, message: string, field?: string): ValidationIssue {
  return { code, message, severity: 'warning', field };
}

export function validatePix(input: string): ValidationResult {
  const payload = sanitizePayload(input);
  const issues: ValidationIssue[] = [];

  if (!payload) {
    return { valid: false, issues: [error('EMPTY', 'Payload is empty')] };
  }

  const expectedCrc = computeExpectedCrc(payload);
  if (!expectedCrc) {
    issues.push(
      error('CRC_MISSING', 'Payload does not end with EMV CRC field 63 (expected "...6304XXXX")'),
    );
    return { valid: false, issues };
  }

  let parsed: ParsedPix;
  try {
    parsed = parsePix(payload);
  } catch (err) {
    const message = err instanceof PixkitError ? err.message : String(err);
    const code = err instanceof PixkitError ? err.code : 'PARSE_ERROR';
    issues.push(error(code, message));
    return { valid: false, issues };
  }

  if (!parsed.crcValid) {
    issues.push(
      error('CRC_MISMATCH', `CRC ${parsed.crc} does not match computed ${expectedCrc}`, 'crc'),
    );
  }

  if (parsed.payloadFormatIndicator !== PAYLOAD_FORMAT_INDICATOR) {
    issues.push(
      error(
        'PAYLOAD_FORMAT',
        `Field 00 (Payload Format Indicator) must be "${PAYLOAD_FORMAT_INDICATOR}", got "${parsed.payloadFormatIndicator}"`,
        'payloadFormatIndicator',
      ),
    );
  }

  if (parsed.pointOfInitiationMethod && !['11', '12'].includes(parsed.pointOfInitiationMethod)) {
    issues.push(
      error(
        'POI_METHOD',
        `Field 01 (Point of Initiation Method) must be 11 or 12, got "${parsed.pointOfInitiationMethod}"`,
        'pointOfInitiationMethod',
      ),
    );
  }

  if (!parsed.merchantCategoryCode) {
    issues.push(error('MCC_MISSING', 'Field 52 (Merchant Category Code) is required', 'mcc'));
  } else if (!/^\d{4}$/.test(parsed.merchantCategoryCode)) {
    issues.push(
      error(
        'MCC_INVALID',
        `Field 52 must be 4 digits, got "${parsed.merchantCategoryCode}"`,
        'mcc',
      ),
    );
  }

  if (parsed.transactionCurrency !== CURRENCY_BRL) {
    issues.push(
      error(
        'CURRENCY',
        `Field 53 (Transaction Currency) must be ${CURRENCY_BRL} (BRL), got "${parsed.transactionCurrency ?? ''}"`,
        'transactionCurrency',
      ),
    );
  }

  if (parsed.countryCode !== COUNTRY_BR) {
    issues.push(
      error(
        'COUNTRY',
        `Field 58 (Country Code) must be ${COUNTRY_BR}, got "${parsed.countryCode ?? ''}"`,
        'countryCode',
      ),
    );
  }

  if (!parsed.merchantName) {
    issues.push(error('NAME_MISSING', 'Field 59 (Merchant Name) is required', 'merchantName'));
  } else if (parsed.merchantName.length > MERCHANT_NAME_MAX) {
    issues.push(
      error('NAME_LENGTH', `Merchant Name exceeds ${MERCHANT_NAME_MAX} characters`, 'merchantName'),
    );
  }

  if (!parsed.merchantCity) {
    issues.push(error('CITY_MISSING', 'Field 60 (Merchant City) is required', 'merchantCity'));
  } else if (parsed.merchantCity.length > MERCHANT_CITY_MAX) {
    issues.push(
      error('CITY_LENGTH', `Merchant City exceeds ${MERCHANT_CITY_MAX} characters`, 'merchantCity'),
    );
  }

  if (parsed.transactionAmount !== undefined) {
    const amount = parsed.transactionAmount;
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      issues.push(
        error(
          'AMOUNT_FORMAT',
          `Field 54 (Amount) must be a positive number with at most 2 decimal places and no leading zeros, got "${amount}"`,
          'amount',
        ),
      );
    }
  }

  if (parsed.txid !== undefined && parsed.txid !== EMPTY_TXID && !TXID_RE.test(parsed.txid)) {
    issues.push(
      error(
        'TXID_FORMAT',
        `txid must be "***" or 1–${TXID_MAX} alphanumeric characters, got "${parsed.txid}"`,
        'txid',
      ),
    );
  }

  if (parsed.kind === 'static') {
    if (!parsed.key) {
      issues.push(error('KEY_MISSING', 'Static payload is missing the Pix key (26-01)', 'key'));
    } else if (parsed.key.length > KEY_MAX) {
      issues.push(error('KEY_LENGTH', `Pix key exceeds ${KEY_MAX} characters`, 'key'));
    } else {
      try {
        detectAndNormalizeKey(parsed.key);
      } catch (err) {
        issues.push(
          error(
            'KEY_FORMAT',
            err instanceof PixkitError ? err.message : `Invalid Pix key "${parsed.key}"`,
            'key',
          ),
        );
      }
    }
  }

  if (parsed.kind === 'dynamic') {
    if (!parsed.url && !parsed.recurrenceUrl) {
      issues.push(
        error('URL_MISSING', 'Dynamic payload is missing the location URL (26-25)', 'url'),
      );
    }
    if (parsed.url && parsed.url.length > URL_MAX) {
      issues.push(error('URL_LENGTH', `Location URL exceeds ${URL_MAX} characters`, 'url'));
    }
    if (parsed.url?.includes('://')) {
      issues.push(
        warning(
          'URL_PROTOCOL',
          'Bacen locations should not include a protocol prefix (no https://)',
          'url',
        ),
      );
    }
  }

  const valid = issues.every((issue) => issue.severity !== 'error');
  return { valid, issues, parsed };
}
