import type { PixKeyType } from './keys.js';

export type PixPayloadKind = 'static' | 'dynamic';

export interface ParsedPix {
  kind: PixPayloadKind;
  payload: string;
  crc: string;
  crcValid: boolean;
  payloadFormatIndicator: string;
  pointOfInitiationMethod?: string;
  merchantCategoryCode?: string;
  transactionCurrency?: string;
  transactionAmount?: string;
  countryCode?: string;
  merchantName?: string;
  merchantCity?: string;
  postalCode?: string;
  /** Pix key (static payloads, EMV 26-01). */
  key?: string;
  keyType?: PixKeyType;
  /** Free-text additional info (EMV 26-02). */
  infoAdicional?: string;
  /** Transaction id (EMV 62-05). "***" means unused. */
  txid?: string;
  /**
   * Dynamic location URL (EMV 26-25), without protocol, as stored in the BR Code.
   * Present on dynamic payloads. Read-only in this MVP — generation of dynamic
   * payloads is out of scope.
   */
  url?: string;
  /** Recurrence location URL (EMV 80-25), if present. */
  recurrenceUrl?: string;
  /** Withdrawal service facilitator (fss), EMV 26-03, if present. */
  fss?: string;
  raw: {
    fields: Record<string, string>;
  };
}

export interface GenerateStaticPixInput {
  key: string;
  merchantName: string;
  merchantCity: string;
  amount?: number | string;
  txid?: string;
  infoAdicional?: string;
  /** Merchant Category Code; defaults to "0000" (not informed). */
  merchantCategoryCode?: string;
}

export interface GenerateStaticPixResult {
  payload: string;
  key: string;
  keyType: PixKeyType;
  merchantName: string;
  merchantCity: string;
  amount?: string;
  txid: string;
  infoAdicional?: string;
  warnings: string[];
}

export type QrFormat = 'png' | 'svg';

export interface GenerateQrOptions {
  format?: QrFormat;
  margin?: number;
  scale?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
}

export interface GenerateQrResult {
  format: QrFormat;
  /** PNG bytes, when format is png. */
  buffer?: Buffer;
  /** SVG markup, when format is svg. */
  svg?: string;
}
