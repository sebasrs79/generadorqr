const BLOCK_1_WEIGHTS = [7, 1, 3, 9, 7, 1, 3] as const;
const BLOCK_2_WEIGHTS = [3, 9, 7, 1, 3, 9, 7, 1, 3, 9, 7, 1, 3] as const;

export interface CbuValidationResult {
  status: 'empty' | 'incomplete' | 'valid' | 'invalid';
  digitsCount: number;
  block1Valid: boolean;
  block2Valid: boolean;
  isCvu: boolean;
  message: string;
}

function computeCheckDigit(digits: number[], weights: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < weights.length; i++) {
    const digit = digits[i] ?? 0;
    const weight = weights[i] ?? 0;
    sum += digit * weight;
  }
  return (10 - (sum % 10)) % 10;
}

/**
 * Official Argentine CBU / CVU validator (BCRA specification):
 * - Exact length: 22 numeric digits.
 * - Block 1 (positions 0..6, check digit at index 7): weights [7, 1, 3, 9, 7, 1, 3].
 * - Block 2 (positions 8..20, check digit at index 21): weights [3, 9, 7, 1, 3, 9, 7, 1, 3, 9, 7, 1, 3].
 */
export function validateCbuCvu(raw: string): CbuValidationResult {
  const clean = raw.replace(/\D/g, '');
  const digitsCount = clean.length;

  if (digitsCount === 0) {
    return {
      status: 'empty',
      digitsCount: 0,
      block1Valid: false,
      block2Valid: false,
      isCvu: false,
      message: 'Ingresa un CBU o CVU de 22 dígitos (o completa Alias / Link de Pago).',
    };
  }

  if (digitsCount !== 22) {
    return {
      status: 'incomplete',
      digitsCount,
      block1Valid: false,
      block2Valid: false,
      isCvu: clean.startsWith('000'),
      message: `Faltan ${22 - digitsCount} dígitos para completar los 22 dígitos oficiales.`,
    };
  }

  const digits = Array.from(clean, (ch) => Number(ch));
  const expectedB1 = computeCheckDigit(digits.slice(0, 7), BLOCK_1_WEIGHTS);
  const actualB1 = digits[7] ?? -1;
  const block1Valid = expectedB1 === actualB1;

  const expectedB2 = computeCheckDigit(digits.slice(8, 21), BLOCK_2_WEIGHTS);
  const actualB2 = digits[21] ?? -1;
  const block2Valid = expectedB2 === actualB2;

  const isCvu = clean.startsWith('000');
  const label = isCvu ? 'CVU' : 'CBU';

  if (block1Valid && block2Valid) {
    return {
      status: 'valid',
      digitsCount: 22,
      block1Valid: true,
      block2Valid: true,
      isCvu,
      message: `${label} válido (ambos dígitos verificadores oficiales correctos).`,
    };
  }

  if (!block1Valid && !block2Valid) {
    return {
      status: 'invalid',
      digitsCount: 22,
      block1Valid: false,
      block2Valid: false,
      isCvu,
      message: `${label} inválido: error en los dígitos verificadores de Bloque 1 (pos. 8) y Bloque 2 (pos. 22).`,
    };
  }

  if (!block1Valid) {
    return {
      status: 'invalid',
      digitsCount: 22,
      block1Valid: false,
      block2Valid: true,
      isCvu,
      message: `${label} inválido: error en el dígito verificador del Bloque 1 (posición 8; esperado ${expectedB1}).`,
    };
  }

  return {
    status: 'invalid',
    digitsCount: 22,
    block1Valid: true,
    block2Valid: false,
    isCvu,
    message: `${label} inválido: error en el dígito verificador del Bloque 2 (posición 22; esperado ${expectedB2}).`,
  };
}
