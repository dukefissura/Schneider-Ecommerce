const { StoreSetting } = require('../models');

const DEFAULTS = {
  store_name: 'Ferragens Schneider',
  store_cnpj: '14.654.331/0001-50',
  store_email: 'ecommerce@ferragemschneider.com',
  store_phone: '(55) 3412-2982',
  store_address: 'Rua Cabo Luís Quevedo, 4475, Uruguaiana — RS',
  store_whatsapp: '5555341229820',
  store_instagram: '',
  store_facebook: '',
  store_description: 'Sua loja de ferragens e materiais de construção em Uruguaiana.',
  maintenance_mode: 'false',
  maintenance_message: 'Estamos em manutenção. Voltamos em breve!',
};

async function ensureDefaults() {
  for (const [key, value] of Object.entries(DEFAULTS)) {
    await StoreSetting.findOrCreate({ where: { key }, defaults: { value } });
  }
}

exports.getSettings = async (req, res) => {
  try {
    await ensureDefaults();
    const rows = await StoreSetting.findAll();
    const out = {};
    rows.forEach(r => { out[r.key] = r.value; });
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar configurações', error: err.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const allowed = Object.keys(DEFAULTS);
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        await StoreSetting.upsert({ key, value: String(req.body[key]) });
      }
    }
    res.json({ message: 'Configurações salvas' });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao salvar configurações', error: err.message });
  }
};
