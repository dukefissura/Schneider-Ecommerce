/**
 * Regras de preço que a loja anuncia e o servidor cobra, num lugar puro (sem
 * banco) para o teste de contrato do frontend poder comparar com
 * frontend/src/utils/pricing.js — "nunca anuncie o que o código não cobra".
 */

/** Teto de parcelas da preferência do Mercado Pago (e do que a loja exibe). */
const MAX_PARCELAS = 12;

/**
 * Desconto PIX de uma lista de itens do pedido.
 *  - incide só nos itens, nunca no frete;
 *  - cada item usa o percentual do próprio produto; nulo/vazio cai no da
 *    loja, zero é zero mesmo;
 *  - conta em centavos inteiros, por linha, com a mesma fórmula do
 *    frontend. Em reais, o ponto flutuante fazia 361,14 × 10 × 12,5% dar
 *    451,42 na loja e 451,43 aqui — preço anunciado diferente do cobrado
 *    (o teste de contrato do frontend pegou).
 *
 * @param {Array<{subtotal: number|string, pixDiscountPercent?: number|string|null}>} itens
 * @param {number|string} percentualDaLoja
 */
function descontoPixDosItens(itens, percentualDaLoja) {
  const loja = parseFloat(percentualDaLoja) || 0;
  let descontoEmCentavos = 0;
  for (const item of itens) {
    const bruto = item.pixDiscountPercent;
    const definido = bruto !== null && bruto !== undefined && bruto !== '';
    const percentual = definido ? parseFloat(bruto) : loja;
    if (!Number.isFinite(percentual) || percentual <= 0) continue;
    const linhaEmCentavos = Math.round((parseFloat(item.subtotal) || 0) * 100);
    descontoEmCentavos += Math.round((linhaEmCentavos * percentual) / 100);
  }
  return descontoEmCentavos / 100;
}

module.exports = { MAX_PARCELAS, descontoPixDosItens };
