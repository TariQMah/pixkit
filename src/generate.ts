import { appendCrc } from './crc.js';
import {
  AMOUNT_MAX_LEN,
  COUNTRY_BR,
  CURRENCY_BRL,
  DEFAULT_MCC,
  EMPTY_TXID,
  INFO_ADICIONAL_MAX,
  KEY_MAX,
  PIX_GUI,
  PAYLOAD_FORMAT_INDICATOR,
  TXID_MAX,
  tlv,
} from './emv.js';
import { PixkitError } from './errors.js';
import { detectAndNormalizeKey } from './keys.js';
import { normalizeMerchantCity, normalizeMerchantName } from './normalize.js';
import type { GenerateStaticPixInput, GenerateStaticPixResult } from './types.js';

const TXID_RE = /^[A-Za-z0-9]{1,25}$/;

export function formatAmount(amount: number | string): string {
  const raw = typeof amount === 'string' ? amount.trim().replace(',', '.') : amount;
  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new PixkitError('INVALID_AMOUNT', 'Amount must be a positive number');
  }
  const formatted = value.toFixed(2);
  if (formatted.length > AMOUNT_MAX_LEN) {
    throw new PixkitError(
      'INVALID_AMOUNT',
      `Formatted amount "${formatted}" exceeds ${AMOUNT_MAX_LEN} characters`,
    );
  }
  return formatted;
}

export function normalizeTxid(txid: string | undefined): string {
  if (txid === undefined || txid.trim() === '' || txid.trim() === EMPTY_TXID) {
    return EMPTY_TXID;
  }
  const value = txid.trim();
  if (!TXID_RE.test(value)) {
    throw new PixkitError(
      'INVALID_TXID',
      `txid must be 1–${TXID_MAX} alphanumeric characters (A–Z, a–z, 0–9), or omitted / "***"`,
    );
  }
  return value;
}

/**
 * Build a static Pix BR Code (Merchant Presented Mode).
 * Field order follows the official static example in the Bacen
 * "Manual de Padrões para Iniciação do Pix" §2.6.3.
 */
export function generateStaticPix(input: GenerateStaticPixInput): GenerateStaticPixResult {
  const warnings: string[] = [];
  const key = detectAndNormalizeKey(input.key);
  const name = normalizeMerchantName(input.merchantName);
  const city = normalizeMerchantCity(input.merchantCity);
  const txid = normalizeTxid(input.txid);

  if (name.truncated) {
    warnings.push(`merchantName truncated to ${name.value.length} characters after normalization`);
  }
  if (city.truncated) {
    warnings.push(`merchantCity truncated to ${city.value.length} characters after normalization`);
  }

  let infoAdicional: string | undefined;
  if (input.infoAdicional !== undefined && input.infoAdicional.trim() !== '') {
    infoAdicional = input.infoAdicional.trim();
    if (infoAdicional.length > INFO_ADICIONAL_MAX) {
      throw new PixkitError(
        'INVALID_INFO_ADICIONAL',
        `infoAdicional exceeds ${INFO_ADICIONAL_MAX} characters`,
      );
    }
  }

  const mcc = input.merchantCategoryCode?.trim() || DEFAULT_MCC;
  if (!/^\d{4}$/.test(mcc)) {
    throw new PixkitError('INVALID_MCC', 'merchantCategoryCode must be 4 digits (e.g. 0000)');
  }

  // Merchant Account Information (ID 26): GUI + key + optional infoAdicional.
  // Combined value must fit in 99 characters.
  let account = tlv('00', PIX_GUI) + tlv('01', key.value);
  if (infoAdicional) {
    const extra = tlv('02', infoAdicional);
    if (account.length + extra.length > 99) {
      const used = account.length + 4; // ID + length of field 02
      const remaining = 99 - used;
      throw new PixkitError(
        'INVALID_INFO_ADICIONAL',
        `infoAdicional does not fit in EMV field 26 (max ${Math.max(remaining, 0)} characters with this key)`,
      );
    }
    account += extra;
  }
  if (key.value.length > KEY_MAX) {
    throw new PixkitError('INVALID_KEY', `Pix key exceeds ${KEY_MAX} characters`);
  }

  const amount =
    input.amount === undefined || input.amount === '' ? undefined : formatAmount(input.amount);

  let body =
    tlv('00', PAYLOAD_FORMAT_INDICATOR) +
    tlv('26', account) +
    tlv('52', mcc) +
    tlv('53', CURRENCY_BRL);
  if (amount) body += tlv('54', amount);
  body +=
    tlv('58', COUNTRY_BR) +
    tlv('59', name.value) +
    tlv('60', city.value) +
    tlv('62', tlv('05', txid));

  const payload = appendCrc(body);

  return {
    payload,
    key: key.value,
    keyType: key.type,
    merchantName: name.value,
    merchantCity: city.value,
    amount,
    txid,
    infoAdicional,
    warnings,
  };
}
