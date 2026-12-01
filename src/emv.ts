import { PixkitError } from './errors.js';

export interface Tlv {
  id: string;
  length: number;
  value: string;
  children?: Tlv[];
}

/** EMV templates whose value is itself a TLV stream. */
const TEMPLATE_IDS = new Set<string>([...rangeIds(26, 51), '62', ...rangeIds(80, 99)]);

function rangeIds(from: number, to: number): string[] {
  const ids: string[] = [];
  for (let i = from; i <= to; i += 1) {
    ids.push(String(i).padStart(2, '0'));
  }
  return ids;
}

export function isTemplateId(id: string): boolean {
  return TEMPLATE_IDS.has(id);
}

export function tlv(id: string, value: string): string {
  if (!/^\d{2}$/.test(id)) {
    throw new PixkitError('INVALID_TLV_ID', `EMV field ID must be 2 digits, got "${id}"`);
  }
  if (value.length > 99) {
    throw new PixkitError(
      'INVALID_TLV_LENGTH',
      `EMV field ${id} value exceeds 99 characters (${value.length})`,
    );
  }
  return `${id}${String(value.length).padStart(2, '0')}${value}`;
}

export function parseTlvStream(input: string, parseChildren = true): Tlv[] {
  const result: Tlv[] = [];
  let offset = 0;
  while (offset < input.length) {
    if (offset + 4 > input.length) {
      throw new PixkitError(
        'INVALID_PAYLOAD',
        `Truncated TLV header at offset ${offset} in payload`,
      );
    }
    const id = input.slice(offset, offset + 2);
    const lengthText = input.slice(offset + 2, offset + 4);
    if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(lengthText)) {
      throw new PixkitError(
        'INVALID_PAYLOAD',
        `Invalid TLV id/length at offset ${offset}: "${id}${lengthText}"`,
      );
    }
    const length = Number(lengthText);
    const valueStart = offset + 4;
    const valueEnd = valueStart + length;
    if (valueEnd > input.length) {
      throw new PixkitError(
        'INVALID_PAYLOAD',
        `Field ${id} length ${length} overruns payload at offset ${offset}`,
      );
    }
    const value = input.slice(valueStart, valueEnd);
    const node: Tlv = { id, length, value };
    if (parseChildren && isTemplateId(id) && value.length >= 4) {
      try {
        node.children = parseTlvStream(value, true);
      } catch {
        // Keep the raw value when a template cannot be decomposed.
      }
    }
    result.push(node);
    offset = valueEnd;
  }
  return result;
}

export function findTlv(nodes: Tlv[], id: string): Tlv | undefined {
  return nodes.find((node) => node.id === id);
}

export function findChild(nodes: Tlv[], parentId: string, childId: string): Tlv | undefined {
  const parent = findTlv(nodes, parentId);
  return parent?.children?.find((child) => child.id === childId);
}

export function childValue(template: Tlv | undefined, childId: string): string | undefined {
  return template?.children?.find((child) => child.id === childId)?.value;
}

/** Locate the Pix Merchant Account Information template (IDs 26–51) with GUI br.gov.bcb.pix. */
export function findPixAccount(nodes: Tlv[]): Tlv | undefined {
  for (const node of nodes) {
    const n = Number(node.id);
    if (n < 26 || n > 51) continue;
    const gui = childValue(node, '00')?.toLowerCase();
    if (gui === 'br.gov.bcb.pix') return node;
  }
  return undefined;
}

/** Locate an unreserved template (80–99) with GUI br.gov.bcb.pix (recurrence, etc.). */
export function findPixUnreserved(nodes: Tlv[]): Tlv | undefined {
  for (const node of nodes) {
    const n = Number(node.id);
    if (n < 80 || n > 99) continue;
    const gui = childValue(node, '00')?.toLowerCase();
    if (gui === 'br.gov.bcb.pix') return node;
  }
  return undefined;
}

export const PIX_GUI = 'br.gov.bcb.pix';
export const PAYLOAD_FORMAT_INDICATOR = '01';
export const CURRENCY_BRL = '986';
export const COUNTRY_BR = 'BR';
export const DEFAULT_MCC = '0000';
export const EMPTY_TXID = '***';
export const MERCHANT_NAME_MAX = 25;
export const MERCHANT_CITY_MAX = 15;
export const TXID_MAX = 25;
export const KEY_MAX = 77;
export const INFO_ADICIONAL_MAX = 72;
export const URL_MAX = 77;
export const AMOUNT_MAX_LEN = 13;
