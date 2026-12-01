import { describe, expect, it } from 'vitest';
import { detectAndNormalizeKey } from '../src/keys.js';

describe('detectAndNormalizeKey', () => {
  it('detects e-mail, EVP, CPF, numeric CNPJ, alphanumeric CNPJ and +55 phone', () => {
    expect(detectAndNormalizeKey('fulano_da_silva.recebedor@example.com')).toEqual({
      type: 'email',
      value: 'fulano_da_silva.recebedor@example.com',
    });
    expect(detectAndNormalizeKey('123e4567-e12b-12d1-a456-426655440000')).toEqual({
      type: 'evp',
      value: '123e4567-e12b-12d1-a456-426655440000',
    });
    expect(detectAndNormalizeKey('12345678900')).toEqual({ type: 'cpf', value: '12345678900' });
    expect(detectAndNormalizeKey('00038166000105')).toEqual({
      type: 'cnpj',
      value: '00038166000105',
    });
    expect(detectAndNormalizeKey('12ABC34501DE35')).toEqual({
      type: 'cnpj',
      value: '12ABC34501DE35',
    });
    expect(detectAndNormalizeKey('+5561912345678')).toEqual({
      type: 'phone',
      value: '+5561912345678',
    });
  });

  it('lowercases e-mail keys', () => {
    expect(detectAndNormalizeKey('Loja@Exemplo.COM')).toEqual({
      type: 'email',
      value: 'loja@exemplo.com',
    });
  });

  it('normalizes EVP to lowercase and CNPJ letters to uppercase', () => {
    expect(detectAndNormalizeKey('123E4567-E12B-12D1-A456-426655440000').value).toBe(
      '123e4567-e12b-12d1-a456-426655440000',
    );
    expect(detectAndNormalizeKey('12abc34501de35').value).toBe('12ABC34501DE35');
  });

  it('rejects an empty or unknown key', () => {
    expect(() => detectAndNormalizeKey('')).toThrow(/empty/i);
    expect(() => detectAndNormalizeKey('not-a-key')).toThrow(/Unable to detect/);
  });
});
