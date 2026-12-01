import { extractCrc, verifyCrc } from './crc.js';
import { childValue, findPixAccount, findPixUnreserved, findTlv, parseTlvStream } from './emv.js';
import { PixkitError } from './errors.js';
import { detectAndNormalizeKey } from './keys.js';
import type { ParsedPix, PixPayloadKind } from './types.js';

/**
 * Clean a pasted Copia e Cola without destroying spaces inside EMV values
 * (merchant name, city, infoAdicional). Newlines and indent introduced by
 * line wrapping (as in the Bacen PDF) are removed; internal spaces are kept.
 */
export function sanitizePayload(input: string): string {
  return input
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]*\n[ \t]*/g, '')
    .trim();
}

export function parsePix(input: string): ParsedPix {
  const payload = sanitizePayload(input);
  if (!payload) {
    throw new PixkitError('INVALID_PAYLOAD', 'Payload is empty');
  }

  const crcParts = extractCrc(payload);
  if (!crcParts) {
    throw new PixkitError(
      'INVALID_PAYLOAD',
      'Payload does not end with EMV CRC field 63 (expected "...6304XXXX")',
    );
  }

  const crcValid = verifyCrc(payload);
  const fields = parseTlvStream(payload);
  const byId: Record<string, string> = {};
  for (const field of fields) {
    byId[field.id] = field.value;
  }

  const account = findPixAccount(fields);
  const unreserved = findPixUnreserved(fields);
  const additional = findTlv(fields, '62');

  const key = childValue(account, '01');
  const url = childValue(account, '25');
  const infoAdicional = childValue(account, '02');
  const fss = childValue(account, '03');
  const txid = childValue(additional, '05');
  const recurrenceUrl = childValue(unreserved, '25');

  let kind: PixPayloadKind;
  if (url) {
    kind = 'dynamic';
  } else if (key) {
    kind = 'static';
  } else if (recurrenceUrl && !key) {
    // Recurrence-only / composite forms still expose a location URL.
    kind = 'dynamic';
  } else {
    throw new PixkitError(
      'INVALID_PAYLOAD',
      'Payload has neither a Pix key (26-01) nor a location URL (26-25 / 80-25)',
    );
  }

  const parsed: ParsedPix = {
    kind,
    payload,
    crc: crcParts.crc,
    crcValid,
    payloadFormatIndicator: byId['00'] ?? '',
    pointOfInitiationMethod: byId['01'],
    merchantCategoryCode: byId['52'],
    transactionCurrency: byId['53'],
    transactionAmount: byId['54'],
    countryCode: byId['58'],
    merchantName: byId['59'],
    merchantCity: byId['60'],
    postalCode: byId['61'],
    key,
    infoAdicional,
    txid,
    url,
    recurrenceUrl,
    fss,
    raw: { fields: byId },
  };

  if (key) {
    try {
      const detected = detectAndNormalizeKey(key);
      parsed.keyType = detected.type;
    } catch {
      // Leave keyType unset; validate() reports the format error.
    }
  }

  return parsed;
}
