/**
 * Mascaras de campos brasileiros.
 *
 * Aplicadas a cada tecla: aceitam qualquer coisa colada ("97500000",
 * "97.500-000", "CEP 97500-000") e devolvem so o formato esperado. O valor
 * enviado ao servidor deve passar por `soDigitos`.
 */

export const soDigitos = (valor) => String(valor || '').replace(/\D/g, '');

/** 97500000 -> 97500-000 */
export function formatarCep(valor) {
  const d = soDigitos(valor).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export const cepValido = (valor) => soDigitos(valor).length === 8;

/** 12345678901 -> 123.456.789-01 */
export function formatarCpf(valor) {
  const d = soDigitos(valor).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2');
}

/**
 * Valida os digitos verificadores do CPF. Pegar o erro de digitacao no
 * navegador poupa a ida ao servidor e diz ao cliente qual campo corrigir.
 */
export function cpfValido(valor) {
  const d = soDigitos(valor);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (base) => {
    const soma = [...base].reduce((s, n, i) => s + Number(n) * (base.length + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(d.slice(0, 9)) === Number(d[9]) && digito(d.slice(0, 10)) === Number(d[10]);
}

/** Celular ou fixo: (55) 99966-8178 / (55) 3412-3456 */
export function formatarTelefone(valor) {
  const d = soDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export const telefoneValido = (valor) => {
  const n = soDigitos(valor).length;
  return n === 10 || n === 11;
};
