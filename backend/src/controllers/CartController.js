const { CartItem, Product } = require('../models');
const { sequelize } = require('../config/database');
const logger = require('../utils/logger');

// Teto de linhas e de unidades por linha. Nao e regra comercial: so impede
// que um PUT com milhares de itens vire milhares de INSERTs.
const MAX_LINHAS = 100;
const MAX_QUANTIDADE = 999;

// Campos do produto que o carrinho precisa para exibir preco, PIX e
// parcelamento com as mesmas regras de utils/pricing.js no front.
const PRODUCT_ATTRIBUTES = [
  'id', 'name', 'price', 'image', 'stock', 'active', 'compareAtPrice',
  'pixDiscountPercent', 'maxInstallments', 'installmentFeePercent',
];

/**
 * Normaliza a lista enviada pelo cliente: ids e quantidades inteiros, linhas
 * repetidas somadas. Qualquer outro campo (preco, nome) e descartado.
 *
 * @returns {{ ok: true, itens: Array<{productId:number, quantity:number}> } | { ok: false, message: string }}
 */
function normalizarItens(bruto) {
  if (!Array.isArray(bruto)) {
    return { ok: false, message: 'Envie a lista de itens do carrinho.' };
  }
  if (bruto.length > MAX_LINHAS) {
    return { ok: false, message: `O carrinho aceita até ${MAX_LINHAS} produtos diferentes.` };
  }

  const porProduto = new Map();
  for (const item of bruto) {
    const productId = parseInt(item?.productId, 10);
    const quantity = parseInt(item?.quantity, 10);
    if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1) {
      return { ok: false, message: 'Item inválido no carrinho.' };
    }
    const atual = porProduto.get(productId) || 0;
    porProduto.set(productId, Math.min(atual + quantity, MAX_QUANTIDADE));
  }

  return {
    ok: true,
    itens: [...porProduto.entries()].map(([productId, quantity]) => ({ productId, quantity })),
  };
}

/** Monta a resposta com o preco ATUAL do catalogo. */
async function lerCarrinho(userId, transaction) {
  const linhas = await CartItem.findAll({
    where: { userId },
    include: [{ model: Product, attributes: PRODUCT_ATTRIBUTES }],
    order: [['createdAt', 'ASC']],
    transaction,
  });

  return montarResposta(linhas);
}

/** Linhas {productId, quantity, Product} -> resposta publica do carrinho. */
function montarResposta(linhas) {
  const itens = [];
  const indisponiveis = [];
  for (const linha of linhas) {
    const p = linha.Product;
    // Produto apagado ou desativado depois de ir para o carrinho: sai da
    // lista e e informado, para o front avisar em vez de sumir calado.
    if (!p || !p.active) {
      indisponiveis.push(linha.productId);
      continue;
    }
    itens.push({
      id: p.id,
      name: p.name,
      price: parseFloat(p.price) || 0,
      image: p.image,
      stock: p.stock,
      compareAtPrice: p.compareAtPrice === null ? null : parseFloat(p.compareAtPrice),
      pixDiscountPercent: p.pixDiscountPercent,
      maxInstallments: p.maxInstallments,
      installmentFeePercent: p.installmentFeePercent,
      quantity: linha.quantity,
    });
  }

  return { items: itens, unavailable: indisponiveis };
}

// GET /api/cart
exports.getCart = async (req, res) => {
  try {
    res.json(await lerCarrinho(req.user.id));
  } catch (err) {
    logger.error('Erro ao ler carrinho:', err);
    res.status(500).json({ message: 'Erro ao carregar o carrinho' });
  }
};

/**
 * PUT /api/cart — substitui o carrinho inteiro do usuario do token.
 *
 * Substituir em vez de aplicar diferencas deixa o front simples (envia o
 * estado que tem) e idempotente: repetir a mesma requisicao nao duplica nada.
 */
exports.replaceCart = async (req, res) => {
  const normalizado = normalizarItens(req.body?.items);
  if (!normalizado.ok) {
    return res.status(400).json({ message: normalizado.message });
  }

  const userId = req.user.id;
  const transaction = await sequelize.transaction();
  try {
    const ids = normalizado.itens.map((i) => i.productId);
    // So produtos que existem e estao ativos entram; id inventado e ignorado.
    const existentes = ids.length
      ? await Product.findAll({ where: { id: ids, active: true }, attributes: ['id'], transaction })
      : [];
    const validos = new Set(existentes.map((p) => p.id));

    await CartItem.destroy({ where: { userId }, transaction });
    const linhas = normalizado.itens
      .filter((i) => validos.has(i.productId))
      .map((i) => ({ userId, productId: i.productId, quantity: i.quantity }));
    if (linhas.length) {
      await CartItem.bulkCreate(linhas, { transaction });
    }

    const resposta = await lerCarrinho(userId, transaction);
    await transaction.commit();
    res.json(resposta);
  } catch (err) {
    await transaction.rollback();
    logger.error('Erro ao salvar carrinho:', err);
    res.status(500).json({ message: 'Erro ao salvar o carrinho' });
  }
};

/**
 * POST /api/cart/preview — dados atuais do catalogo para uma lista de itens,
 * sem gravar nada. E como o carrinho de VISITANTE (que so existe no
 * localStorage) descobre que um preco mudou ou que um produto esgotou.
 */
exports.previewCart = async (req, res) => {
  const normalizado = normalizarItens(req.body?.items);
  if (!normalizado.ok) {
    return res.status(400).json({ message: normalizado.message });
  }

  try {
    const ids = normalizado.itens.map((i) => i.productId);
    const produtos = ids.length
      ? await Product.findAll({ where: { id: ids }, attributes: PRODUCT_ATTRIBUTES })
      : [];
    const porId = new Map(produtos.map((p) => [p.id, p]));

    const linhas = normalizado.itens.map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
      Product: porId.get(i.productId) || null,
    }));
    res.json(montarResposta(linhas));
  } catch (err) {
    logger.error('Erro ao conferir carrinho:', err);
    res.status(500).json({ message: 'Erro ao conferir o carrinho' });
  }
};

exports._normalizarItens = normalizarItens;
