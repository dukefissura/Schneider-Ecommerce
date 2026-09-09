const ShippingZone = require('../models/ShippingZone');
const ShippingSetting = require('../models/ShippingSetting');
const ShippingMethod = require('../models/ShippingMethod');
const Product = require('../models/Product');

function handleServerError(res, clientMessage, err) {
  console.error(clientMessage, err);
  return res.status(500).json({ message: clientMessage });
}

/**
 * Soma o valor do carrinho usando os precos do catalogo, nao os enviados
 * pelo cliente. Usado para decidir a faixa de frete gratis.
 *
 * @param {Array<{productId: number, quantity: number}>} items
 * @returns {Promise<number>} total em reais (0 se o carrinho for invalido)
 */
async function calculateCartTotal(items) {
  if (!Array.isArray(items) || items.length === 0) return 0;

  const ids = [...new Set(
    items.map(i => parseInt(i?.productId, 10)).filter(id => Number.isInteger(id) && id > 0)
  )];
  if (ids.length === 0) return 0;

  const products = await Product.findAll({ where: { id: ids, active: true } });
  const priceById = new Map(products.map(p => [p.id, parseFloat(p.price) || 0]));

  return items.reduce((sum, item) => {
    const id = parseInt(item?.productId, 10);
    const qty = parseInt(item?.quantity, 10);
    if (!priceById.has(id) || !Number.isInteger(qty) || qty < 1) return sum;
    return sum + priceById.get(id) * qty;
  }, 0);
}

// Default checkout shipping methods seed
const DEFAULT_METHODS = [
  { name: 'Padrão', description: '7-10 dias úteis', price: 15.00, estimatedDays: '7-10 dias úteis', sortOrder: 0, isActive: true },
  { name: 'Expresso', description: '2-3 dias úteis', price: 35.00, estimatedDays: '2-3 dias úteis', sortOrder: 1, isActive: true },
  { name: 'Mesmo Dia', description: 'Entrega hoje', price: 69.90, estimatedDays: 'Entrega hoje', sortOrder: 2, isActive: true },
];

async function ensureDefaultMethods() {
  const count = await ShippingMethod.count();
  if (count === 0) {
    await ShippingMethod.bulkCreate(DEFAULT_METHODS);
  }
}

// Default settings seed
const DEFAULT_SETTINGS = {
  // `free_shipping_threshold` NAO tem default de proposito: semear um valor
  // aqui cria uma promessa comercial que ninguem decidiu. Enquanto a chave
  // nao existir, nao ha frete gratis — nem no preview, nem no pedido.
  default_rate: '25.00'
};

// Ensure default settings exist
async function ensureDefaults() {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await ShippingSetting.findOrCreate({ where: { key }, defaults: { value } });
  }
}

// GET /shipping/settings
exports.getSettings = async (req, res) => {
  try {
    const rows = await ShippingSetting.findAll();
    const settings = {};
    rows.forEach(r => { settings[r.key] = r.value; });
    res.json(settings);
  } catch (err) {
    return handleServerError(res, 'Erro ao buscar configurações de frete', err);
  }
};

// PUT /shipping/settings
exports.updateSettings = async (req, res) => {
  try {
    const { free_shipping_threshold, default_rate } = req.body;
    if (free_shipping_threshold !== undefined) {
      await ShippingSetting.upsert({ key: 'free_shipping_threshold', value: String(free_shipping_threshold) });
    }
    if (default_rate !== undefined) {
      await ShippingSetting.upsert({ key: 'default_rate', value: String(default_rate) });
    }
    res.json({ message: 'Configurações atualizadas' });
  } catch (err) {
    return handleServerError(res, 'Erro ao atualizar configurações', err);
  }
};

// GET /shipping/zones
exports.getZones = async (req, res) => {
  try {
    const zones = await ShippingZone.findAll({ order: [['name', 'ASC']] });
    res.json(zones);
  } catch (err) {
    return handleServerError(res, 'Erro ao buscar zonas de frete', err);
  }
};

// POST /shipping/zones
exports.createZone = async (req, res) => {
  try {
    const { name, cepStart, cepEnd, state, price, estimatedDays, isActive } = req.body;
    if (!name || price === undefined) {
      return res.status(400).json({ message: 'Nome e preço são obrigatórios' });
    }
    const zone = await ShippingZone.create({ name, cepStart, cepEnd, state, price, estimatedDays, isActive });
    res.status(201).json(zone);
  } catch (err) {
    return handleServerError(res, 'Erro ao criar zona de frete', err);
  }
};

// PUT /shipping/zones/:id
exports.updateZone = async (req, res) => {
  try {
    const zone = await ShippingZone.findByPk(req.params.id);
    if (!zone) return res.status(404).json({ message: 'Zona não encontrada' });
    await zone.update(req.body);
    res.json(zone);
  } catch (err) {
    return handleServerError(res, 'Erro ao atualizar zona', err);
  }
};

// DELETE /shipping/zones/:id
exports.deleteZone = async (req, res) => {
  try {
    const zone = await ShippingZone.findByPk(req.params.id);
    if (!zone) return res.status(404).json({ message: 'Zona não encontrada' });
    await zone.destroy();
    res.json({ message: 'Zona removida' });
  } catch (err) {
    return handleServerError(res, 'Erro ao remover zona', err);
  }
};

// POST /shipping/calculate — public endpoint to calculate shipping for a cart
exports.calculate = async (req, res) => {
  try {
    const { cep, items } = req.body;

    const settingsRows = await ShippingSetting.findAll();
    const settings = {};
    settingsRows.forEach(r => { settings[r.key] = r.value; });

    // Sem default: limite ausente significa "sem frete gratis". O antigo
    // fallback para 299 divergia do texto anunciado no site (R$ 100) e do
    // pedido, que cobrava frete de qualquer jeito.
    const threshold = parseFloat(settings.free_shipping_threshold);
    const defaultRate = parseFloat(settings.default_rate || '25');

    // O total e recalculado a partir dos precos do catalogo. Aceitar o total
    // do cliente permitiria destravar "frete gratis" com um numero inventado.
    const total = await calculateCartTotal(items);

    if (Number.isFinite(threshold) && threshold > 0 && total >= threshold) {
      return res.json({ price: 0, label: 'Frete grátis', free: true });
    }

    if (cep) {
      const cepNum = cep.replace(/\D/g, '');
      const zones = await ShippingZone.findAll({ where: { isActive: true } });
      for (const zone of zones) {
        if (zone.cepStart && zone.cepEnd) {
          if (cepNum >= zone.cepStart && cepNum <= zone.cepEnd) {
            return res.json({ price: parseFloat(zone.price), label: zone.name, estimatedDays: zone.estimatedDays, free: false });
          }
        }
      }
    }

    res.json({ price: defaultRate, label: 'Frete padrão', estimatedDays: 7, free: false });
  } catch (err) {
    return handleServerError(res, 'Erro ao calcular frete', err);
  }
};

// GET /shipping/methods — public: list active checkout shipping options
exports.getCheckoutMethods = async (req, res) => {
  try {
    const methods = await ShippingMethod.findAll({
      where: { isActive: true },
      order: [['sortOrder', 'ASC'], ['id', 'ASC']],
    });
    res.json(methods);
  } catch (err) {
    return handleServerError(res, 'Erro ao buscar métodos de entrega', err);
  }
};

// GET /shipping/methods/all — admin: list all (including inactive)
exports.getAllCheckoutMethods = async (req, res) => {
  try {
    const methods = await ShippingMethod.findAll({ order: [['sortOrder', 'ASC'], ['id', 'ASC']] });
    res.json(methods);
  } catch (err) {
    return handleServerError(res, 'Erro ao buscar métodos de entrega', err);
  }
};

// POST /shipping/methods — admin: create
exports.createCheckoutMethod = async (req, res) => {
  try {
    const { name, description, price, estimatedDays, isActive, sortOrder } = req.body;
    if (!name || price === undefined) {
      return res.status(400).json({ message: 'Nome e preço são obrigatórios' });
    }
    const method = await ShippingMethod.create({
      name, description, price: parseFloat(price),
      estimatedDays, isActive: isActive !== false,
      sortOrder: sortOrder || 0,
    });
    res.status(201).json(method);
  } catch (err) {
    return handleServerError(res, 'Erro ao criar método de entrega', err);
  }
};

// PUT /shipping/methods/:id — admin: update
exports.updateCheckoutMethod = async (req, res) => {
  try {
    const method = await ShippingMethod.findByPk(req.params.id);
    if (!method) return res.status(404).json({ message: 'Método não encontrado' });
    const { name, description, price, estimatedDays, isActive, sortOrder } = req.body;
    await method.update({
      name: name !== undefined ? name : method.name,
      description: description !== undefined ? description : method.description,
      price: price !== undefined ? parseFloat(price) : method.price,
      estimatedDays: estimatedDays !== undefined ? estimatedDays : method.estimatedDays,
      isActive: isActive !== undefined ? isActive : method.isActive,
      sortOrder: sortOrder !== undefined ? sortOrder : method.sortOrder,
    });
    res.json(method);
  } catch (err) {
    return handleServerError(res, 'Erro ao atualizar método de entrega', err);
  }
};

// DELETE /shipping/methods/:id — admin: delete
exports.deleteCheckoutMethod = async (req, res) => {
  try {
    const method = await ShippingMethod.findByPk(req.params.id);
    if (!method) return res.status(404).json({ message: 'Método não encontrado' });
    await method.destroy();
    res.json({ message: 'Método removido' });
  } catch (err) {
    return handleServerError(res, 'Erro ao remover método de entrega', err);
  }
};

// Semeadura no boot (ver server.js). Sai do caminho da requisicao: as duas
// rotas publicas de frete rodavam o seed a cada chamada — o checkout inteiro
// pagava por isso em toda visita.
exports.seedShippingDefaults = async () => {
  await ensureDefaults();
  await ensureDefaultMethods();
};
