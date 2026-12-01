/**
 * CRC-16/CCITT-FALSE as required by the BR Code / EMV QRCPS and the
 * Banco Central do Brasil "Manual de Padrões para Iniciação do Pix":
 * polynomial 0x1021, initial value 0xFFFF, no reflection, no final XOR.
 *
 * The CRC is computed over the full payload including the "6304" CRC field
 * header (ID + length), then the 4 uppercase hex digits are appended.
 *
 * Known check: CRC-16/CCITT-FALSE of "123456789" is "29B1".
 */
export function crc16ccitt(data: string): string {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i += 1) {
    crc ^= data.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Append ID 63 + length 04 + CRC to a payload that does not yet include field 63. */
export function appendCrc(payloadWithoutCrc: string): string {
  const withHeader = `${payloadWithoutCrc}6304`;
  return `${withHeader}${crc16ccitt(withHeader)}`;
}

export function extractCrc(payload: string): { body: string; crc: string } | null {
  if (payload.length < 8) return null;
  const headerIndex = payload.length - 8;
  if (payload.slice(headerIndex, headerIndex + 4) !== '6304') return null;
  return {
    body: payload.slice(0, headerIndex + 4),
    crc: payload.slice(headerIndex + 4).toUpperCase(),
  };
}

export function computeExpectedCrc(payload: string): string | null {
  const parts = extractCrc(payload);
  if (!parts) return null;
  return crc16ccitt(parts.body);
}

export function verifyCrc(payload: string): boolean {
  const parts = extractCrc(payload);
  if (!parts) return false;
  return crc16ccitt(parts.body) === parts.crc;
}
