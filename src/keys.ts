import { PixkitError } from './errors.js';
import { KEY_MAX } from './emv.js';

export type PixKeyType = 'cpf' | 'cnpj' | 'email' | 'phone' | 'evp';

export interface NormalizedPixKey {
  type: PixKeyType;
  value: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Official Bacen EVP example (123e4567-e12b-12d1-a456-426655440000) is a
// well-formed UUID; accept any hyphenated 8-4-4-4-12 hex UUID, including
// older example variants that may not match RFC version/variant bits.
const UUID_LOOSE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMAIL_RE =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

const DIGITS_CPF = /^\d{11}$/;
const DIGITS_CNPJ = /^\d{14}$/;
// Manual de Padrões para Iniciação do Pix §2.5.1 (v2.9.0+): alphanumeric CNPJ
// example 12ABC34501DE35 (14 characters, A-Z and digits).
const ALNUM_CNPJ = /^[A-Z0-9]{14}$/;
const PHONE_RE = /^\+55\d{10,11}$/;

export function onlyDigits(input: string): string {
  return input.replace(/\D/g, '');
}

function looksLikeEmail(input: string): boolean {
  return input.includes('@');
}

export function detectAndNormalizeKey(raw: string): NormalizedPixKey {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new PixkitError('INVALID_KEY', 'Pix key is empty');
  }
  if (trimmed.length > KEY_MAX) {
    throw new PixkitError('INVALID_KEY', `Pix key exceeds ${KEY_MAX} characters`);
  }

  if (looksLikeEmail(trimmed)) {
    if (!EMAIL_RE.test(trimmed)) {
      throw new PixkitError('INVALID_KEY', `Invalid e-mail Pix key: "${trimmed}"`);
    }
    // DICT stores e-mail keys in lowercase; the Bacen manual examples are lowercase too.
    return { type: 'email', value: trimmed.toLowerCase() };
  }

  if (UUID_LOOSE_RE.test(trimmed)) {
    return { type: 'evp', value: trimmed.toLowerCase() };
  }

  // Phone keys in the BR Code must use the international form (+55...).
  // Bare 11-digit strings are CPF (see Bacen manual §2.5.1). A leading 55
  // with 12–13 digits total is treated as a country-coded phone missing "+".
  const compactPhone = trimmed.startsWith('+') ? `+${onlyDigits(trimmed)}` : onlyDigits(trimmed);
  if (PHONE_RE.test(compactPhone)) {
    return { type: 'phone', value: compactPhone };
  }
  if (/^55\d{10,11}$/.test(compactPhone) && !trimmed.includes('@')) {
    return { type: 'phone', value: `+${compactPhone}` };
  }

  const alnum = trimmed.replace(/[./-]/g, '').toUpperCase();
  if (DIGITS_CPF.test(alnum) || /^\d{11}$/.test(onlyDigits(trimmed))) {
    const cpf = onlyDigits(trimmed);
    if (DIGITS_CPF.test(cpf)) {
      return { type: 'cpf', value: cpf };
    }
  }
  if (DIGITS_CNPJ.test(alnum)) {
    return { type: 'cnpj', value: alnum };
  }
  if (ALNUM_CNPJ.test(alnum) && /[A-Z]/.test(alnum)) {
    return { type: 'cnpj', value: alnum };
  }

  if (trimmed.startsWith('+')) {
    throw new PixkitError(
      'INVALID_KEY',
      `Invalid phone Pix key "${trimmed}". Expected E.164 like +5561912345678 (country 55 + DDD + number).`,
    );
  }

  throw new PixkitError(
    'INVALID_KEY',
    `Unable to detect Pix key type for "${trimmed}". Supported: CPF (11 digits), CNPJ (14 digits or alphanumeric), e-mail, phone (+55...), EVP (UUID).`,
  );
}

export function describeKeyType(type: PixKeyType): string {
  switch (type) {
    case 'cpf':
      return 'CPF';
    case 'cnpj':
      return 'CNPJ';
    case 'email':
      return 'e-mail';
    case 'phone':
      return 'phone';
    case 'evp':
      return 'EVP (random key)';
    default: {
      const _exhaustive: never = type;
      return _exhaustive;
    }
  }
}

/** Exported for tests and for optional future check-digit issues. */
export function isLooseUuid(value: string): boolean {
  return UUID_LOOSE_RE.test(value);
}

export function isRfcUuid(value: string): boolean {
  return UUID_RE.test(value);
}
