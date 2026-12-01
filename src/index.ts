export { appendCrc, computeExpectedCrc, crc16ccitt, extractCrc, verifyCrc } from './crc.js';
export { PIX_GUI, tlv, parseTlvStream } from './emv.js';
export { PixkitError, isPixkitError } from './errors.js';
export { generateStaticPix, formatAmount, normalizeTxid } from './generate.js';
export { detectAndNormalizeKey, describeKeyType, type PixKeyType } from './keys.js';
export {
  normalizeAdditionalInfo,
  normalizeMerchantCity,
  normalizeMerchantName,
  stripDiacritics,
} from './normalize.js';
export { parsePix, sanitizePayload } from './parse.js';
export { generateQr, inferQrFormat } from './qr.js';
export { validatePix, type ValidationIssue, type ValidationResult } from './validate.js';
export type {
  GenerateQrOptions,
  GenerateQrResult,
  GenerateStaticPixInput,
  GenerateStaticPixResult,
  ParsedPix,
  PixPayloadKind,
  QrFormat,
} from './types.js';
