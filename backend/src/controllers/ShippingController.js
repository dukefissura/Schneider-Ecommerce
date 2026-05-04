const ShippingZone = require('../models/ShippingZone');
const ShippingSetting = require('../models/ShippingSetting');
const ShippingMethod = require('../models/ShippingMethod');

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
  free_shipping_threshold: '299.00',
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
    await ensureDefaults();
    const rows = await ShippingSetting.findAll();
    const settings = {};
    rows.forEach(r => { settings[r.key] = r.value; });
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar configurações de frete', error: err.message });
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
    res.status(500).json({ message: 'Erro ao atualizar configurações', error: err.message });
  }
};

// GET /shipping/zones
exports.getZones = async (req, res) => {
  try {
    const zones = await ShippingZone.findAll({ order: [['name', 'ASC']] });
    res.json(zones);
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar zonas de frete', error: err.message });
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
    res.status(500).json({ message: 'Erro ao criar zona de frete', error: err.message });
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
    res.status(500).json({ message: 'Erro ao atualizar zona', error: err.message });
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
    res.status(500).json({ message: 'Erro ao remover zona', error: err.message });
  }
};

// POST /shipping/calculate — public endpoint to calculate shipping for a cart
exports.calculate = async (req, res) => {
  try {
    const { cep, total } = req.body;
    await ensureDefaults();

    const settingsRows = await ShippingSetting.findAll();
    const settings = {};
    settingsRows.forEach(r => { settings[r.key] = r.value; });

    const threshold = parseFloat(settings.free_shipping_threshold || '299');
    const defaultRate = parseFloat(settings.default_rate || '25');

    if (total >= threshold) {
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
    res.status(500).json({ message: 'Erro ao calcular frete', error: err.message });
  }
};

// GET /shipping/methods — public: list active checkout shipping options
exports.getCheckoutMethods = async (req, res) => {
  try {
    await ensureDefaultMethods();
    const methods = await ShippingMethod.findAll({
      where: { isActive: true },
      order: [['sortOrder', 'ASC'], ['id', 'ASC']],
    });
    res.json(methods);
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar métodos de entrega', error: err.message });
  }
};

// GET /shipping/methods/all — admin: list all (including inactive)
exports.getAllCheckoutMethods = async (req, res) => {
  try {
    await ensureDefaultMethods();
    const methods = await ShippingMethod.findAll({ order: [['sortOrder', 'ASC'], ['id', 'ASC']] });
    res.json(methods);
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar métodos de entrega', error: err.message });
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
    res.status(500).json({ message: 'Erro ao criar método de entrega', error: err.message });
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
    res.status(500).json({ message: 'Erro ao atualizar método de entrega', error: err.message });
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
    res.status(500).json({ message: 'Erro ao remover método de entrega', error: err.message });
  }
};
