/* Formatacao para exibicao. Varias telas faziam `R$ ${valor.toFixed(2)}`,
   que mostra "R$ 389.00" — ponto decimal e sem separador de milhar, fora do
   padrao brasileiro. */

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 1234.5 -> "R$ 1.234,50" (aceita string do DECIMAL). */
export const formatarMoeda = (valor) => moeda.format(Number(parseFloat(valor)) || 0);

const data = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dataLonga = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const dataHora = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const valida = (v) => {
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatarData = (v) => (valida(v) ? data.format(valida(v)) : '');
export const formatarDataLonga = (v) => (valida(v) ? dataLonga.format(valida(v)) : '');
export const formatarDataHora = (v) => (valida(v) ? dataHora.format(valida(v)) : '');

/** 1 item / 3 itens */
export const plural = (n, singular, pluralForma = `${singular}s`) => `${n} ${n === 1 ? singular : pluralForma}`;
