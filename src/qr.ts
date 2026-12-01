import qrcode from 'qrcode';
import { PixkitError } from './errors.js';
import { sanitizePayload } from './parse.js';
import { validatePix } from './validate.js';
import type { GenerateQrOptions, GenerateQrResult, QrFormat } from './types.js';

export async function generateQr(
  payload: string,
  options: GenerateQrOptions = {},
): Promise<GenerateQrResult> {
  const clean = sanitizePayload(payload);
  const check = validatePix(clean);
  if (!check.valid) {
    const first = check.issues.find((issue) => issue.severity === 'error');
    throw new PixkitError(
      first?.code ?? 'INVALID_PAYLOAD',
      first?.message ?? 'Cannot generate a QR code for an invalid payload',
    );
  }

  const format: QrFormat = options.format ?? 'png';
  const margin = options.margin ?? 1;
  const errorCorrectionLevel = options.errorCorrectionLevel ?? 'M';
  const width = options.scale ? options.scale * 25 : undefined;

  if (format === 'svg') {
    const svg = await qrcode.toString(clean, {
      type: 'svg',
      margin,
      errorCorrectionLevel,
      width,
    });
    return { format, svg };
  }

  const buffer = await qrcode.toBuffer(clean, {
    type: 'png',
    margin,
    errorCorrectionLevel,
    width,
  });
  return { format: 'png', buffer };
}

export function inferQrFormat(filename: string): QrFormat {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.svg')) return 'svg';
  if (lower.endsWith('.png')) return 'png';
  throw new PixkitError(
    'INVALID_QR_FORMAT',
    `Cannot infer QR format from "${filename}". Use a .png or .svg path.`,
  );
}
