const { Product, ShippingMethod, ShippingSetting } = require('../models');

/**
 * Regra unica de custo de entrega.
 *
 * O pedido (OrderController.resolveShipping) e a estimativa exibida antes do
 * checkout (POST /api/shipping/quote) passam por aqui. Antes, a unica
 * estimativa publica (POST /api/shipping/calculate) usava zonas por CEP e um
 * "frete padrao", enquanto o pedido cobrava o preco do ShippingMethod — a
 * loja mostraria um valor e cobraria outro.
 */

const round2 = (value) => Math.round((parseFloat(value) || 0) * 100) / 100;

/** Limite de frete gratis configurado; null quando nao ha (nao existe default). */
async function lerLimiteFreteGratis(transaction) {
  const setting = await ShippingSetting.findOne({
    where: { key: 'free_shipping_threshold' },
    transaction,
  });
  const limite = parseFloat(setting && setting.value);
  return Number.isFinite(limite) && limite > 0 ? limite : null;
}

/**
 * Custo de um metodo para um subtotal de itens.
 *
 * @param {{id:number, name:string, price:string|number}} method
 * @param {number} subtotal valor dos itens antes do cupom
 * @param {number|null} limite limite de frete gratis
 */
function custoDoMetodo(method, subtotal, limite) {
  const preco = parseFloat(method.price);
  if (limite !== null && subtotal >= limite) {
    return { cost: 0, free: true, label: `${method.name} (frete grátis)` };
  }
  return {
    cost: Number.isFinite(preco) && preco > 0 ? round2(preco) : 0,
    free: false,
    label: method.name,
  };
}

/**
 * Soma o carrinho com os precos do catalogo, nunca com os do cliente.
 *
 * @param {Array<{productId:number, quantity:number}>} items
 */
async function subtotalDoCatalogo(items) {
  if (!Array.isArray(items) || items.length === 0) return 0;

  const ids = [...new Set(
    items.map((i) => parseInt(i?.productId, 10)).filter((id) => Number.isInteger(id) && id > 0)
  )];
  if (ids.length === 0) return 0;

  const products = await Product.findAll({ where: { id: ids, active: true }, attributes: ['id', 'price'] });
  const precoPorId = new Map(products.map((p) => [p.id, parseFloat(p.price) || 0]));

  return round2(items.reduce((soma, item) => {
    const id = parseInt(item?.productId, 10);
    const qty = parseInt(item?.quantity, 10);
    if (!precoPorId.has(id) || !Number.isInteger(qty) || qty < 1) return soma;
    return soma + round2(precoPorId.get(id) * qty);
  }, 0));
}

/**
 * Opcoes de entrega para o carrinho, ja com o custo que o pedido cobraria.
 * A retirada na loja vem sempre primeiro e e sempre gratis.
 */
async function cotar(items) {
  const [subtotal, limite, metodos] = await Promise.all([
    subtotalDoCatalogo(items),
    lerLimiteFreteGratis(),
    ShippingMethod.findAll({ where: { isActive: true }, order: [['sortOrder', 'ASC'], ['id', 'ASC']] }),
  ]);

  const opcoes = [
    { id: 'pickup', label: 'Retirar na loja', cost: 0, free: true, estimatedDays: null },
    ...metodos.map((m) => ({
      id: m.id,
      ...custoDoMetodo(m, subtotal, limite),
      estimatedDays: m.estimatedDays || m.description || null,
    })),
  ];

  return {
    subtotal,
    freeShippingThreshold: limite,
    // Quanto falta para o frete gratis: so faz sentido anunciar se existir.
    missingForFreeShipping: limite !== null && subtotal < limite ? round2(limite - subtotal) : null,
    options: opcoes,
  };
}

module.exports = { cotar, custoDoMetodo, lerLimiteFreteGratis, subtotalDoCatalogo, round2 };
