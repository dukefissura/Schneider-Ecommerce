/**
 * Fonte unica das regras de preco exibidas ao cliente.
 *
 * Existiam tres implementacoes independentes da mesma regra — ProductCard,
 * ProductDetail e o preview do AdminProducts — e elas ja divergiam: o card
 * usava `parseFloat(x) || padrao`, entao um produto com 0% de desconto PIX
 * caia no padrao da loja e anunciava "5% off" que a pagina de detalhe nao
 * mostrava. Mesmo produto, dois precos.
 *
 * O servidor (PaymentController.resolvePixAmount) aplica exatamente estas
 * regras ao valor efetivamente cobrado no Mercado Pago. O que esta aqui e o
 * espelho de exibicao — se as duas divergirem, quem manda e o servidor.
 */

export const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

/**
 * Teto de parcelas: o mesmo `installments: 12` da preferencia enviada ao
 * Mercado Pago (PaymentController.createPreference). Sem ele, o divisor da
 * loja anunciava "em ate 20x" num produto de R$ 1.300 — parcelamento que o
 * pagamento nao aceita.
 */
export const MAX_PARCELAS = 12;

/**
 * Percentual de desconto PIX de um produto.
 *
 * null / undefined / '' = nao definido, cai no padrao da loja.
 * 0 = definido como zero, e zero mesmo (NAO cai no padrao). Esta distincao e
 * o bug que separava o card da pagina de detalhe.
 */
export function pixPercentFor(product, storePercent = 0) {
  const raw = product?.pixDiscountPercent;
  const definido = raw !== null && raw !== undefined && raw !== '';
  const percent = definido ? parseFloat(raw) : parseFloat(storePercent);
  return Number.isFinite(percent) && percent > 0 ? percent : 0;
}

/** Preco a vista no PIX, ja arredondado ao centavo. */
export function pixPriceFor(price, percent) {
  const base = parseFloat(price) || 0;
  return round2(base * (1 - (percent || 0) / 100));
}

/**
 * Desconto PIX total de um carrinho ou pedido.
 * Incide APENAS sobre os itens — nunca sobre o frete.
 *
 * @param {Array<{price:number, quantity:number, pixDiscountPercent?:number}>} items
 * @param {number} storePercent percentual padrao da loja
 */
export function pixDiscountForItems(items, storePercent = 0) {
  if (!Array.isArray(items)) return 0;

  const total = items.reduce((soma, item) => {
    const price = parseFloat(item?.price) || 0;
    const qty = parseInt(item?.quantity, 10) || 0;
    const percent = pixPercentFor(item, storePercent);
    if (percent <= 0 || qty < 1) return soma;
    // Arredonda por linha, igual ao servidor, para os dois chegarem ao
    // mesmo centavo em carrinhos com varios itens.
    return soma + round2((price * qty * percent) / 100);
  }, 0);

  return round2(total);
}

/**
 * Plano de parcelamento exibido.
 *
 * Sem `maxInstallments` no produto, o numero de parcelas vem do divisor da
 * loja (divisor 65 => parcelas de ~R$ 65). Com juros, usa a Tabela Price.
 */
export function installmentPlanFor(product, price, settings = {}) {
  const base = parseFloat(price) || 0;
  const divider = parseFloat(settings?.installmentDivider) || 0;

  const rawMax = product?.maxInstallments;
  const maxDefinido = rawMax !== null && rawMax !== undefined && rawMax !== '';
  const semTeto = maxDefinido
    ? Math.max(1, parseInt(rawMax, 10) || 1)
    : Math.max(1, divider > 0 ? Math.ceil(base / divider) : 1);
  const count = Math.min(MAX_PARCELAS, semTeto);

  const feePercent = parseFloat(product?.installmentFeePercent) || 0;

  let value;
  if (feePercent > 0 && count > 1) {
    const r = feePercent / 100;
    value = (base * r * Math.pow(1 + r, count)) / (Math.pow(1 + r, count) - 1);
  } else {
    value = base / count;
  }

  return { count, value: round2(value), feePercent, hasFee: feePercent > 0 };
}
