const ShippingZone = require('../models/ShippingZone');
const ShippingSetting = require('../models/ShippingSetting');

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
