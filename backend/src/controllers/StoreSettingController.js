const { StoreSetting } = require('../models');

const DEFAULTS = {
  store_name: 'Ferragens Schneider',
  store_cnpj: '14.654.331/0001-50',
  store_email: 'ecommerce@ferragemschneider.com',
  store_phone: '(55) 3412-2982',
  store_phone_link: '55999668178',
  store_address: 'Rua Cabo Luís Quevedo, 4475, Uruguaiana — RS',
  store_whatsapp: '5599966-8178',
  store_instagram: '',
  store_facebook: '',
  store_description: 'Sua loja de ferragens e materiais de construção em Uruguaiana.',
  header_logo_url: '/logo-ferragem-schneider.png',
  footer_logo_url: '/logo-ferragem-schneider.png',
  trust_strip_items: JSON.stringify([
    'Entrega garantida para todo o Brasil',
    'Até 10x sem juros no cartão',
    '5% OFF no PIX',
    'Compra 100% segura',
  ]),
  home_promo_title: 'PROMOÇÕES',
  home_departments_title: 'DEPARTAMENTOS',
  home_cta_title: 'Procurando algo especial?',
  home_cta_text: 'Navegue por nossas categorias ou use a busca para encontrar exatamente o que você precisa',
  home_cta_button_text: 'Ver Todos os Produtos',
  home_mini_banners: JSON.stringify([
    { title: 'Torneiras & Duchas', link: '/products', slides: [{ image: '/banners/banner-torneiras-duchas.png', alt: 'Torneiras & Duchas' }] },
    { title: 'Tomadas & Interruptores', link: '/products', slides: [{ image: '/banners/banner-interruptores.png', alt: 'Tomadas & Interruptores' }] },
    { title: 'Ofertas Especiais', link: '/products', slides: [{ image: '/banners/banner-ofertas-especiais.png', alt: 'Ofertas Especiais' }] },
    { title: 'Novidades', link: '/products', slides: [{ image: '/banners/banner-novidades.png', alt: 'Novidades' }] },
  ]),
  home_medium_banners: JSON.stringify([
    { id: 1, image: '/banners/prancheta-1.png', alt: 'Compre no site e retire na loja', link: '/products' },
    { id: 2, image: '/banners/prancheta-2.png', alt: 'Parcele suas compras', link: '/products' },
    { id: 3, image: '/banners/prancheta-3.png', alt: 'Entrega rápida e flexível', link: '/products' },
    { id: 4, image: '/banners/prancheta-4.png', alt: 'Atendimento 100% humanizado', link: '/products' },
  ]),
  trust_indicators: JSON.stringify([
    { icon: 'truck',    text: 'Frete grátis acima de R$ 100' },
    { icon: 'lock',     text: 'Compra 100% segura' },
    { icon: 'check',    text: 'Garantia do fornecedor' },
    { icon: 'exchange', text: 'Troca fácil em 7 dias' },
  ]),
  pixDiscount: '5',
  installmentDivider: '65',
  maintenance_mode: 'false',
  maintenance_message: 'Estamos em manutenção. Voltamos em breve!',
  quick_category_ids: JSON.stringify([]),
  home_featured_product_ids: JSON.stringify([]),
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

    /* Filtra pelas mesmas chaves que a escrita aceita. Esta rota e publica e
       devolvia a tabela inteira: as chaves de hoje sao todas dados publicos
       da loja, mas qualquer linha que entrasse ali depois (migracao, feature
       nova guardando um token) passaria a ser servida para anonimos sem
       ninguem perceber. A escrita ja era allowlisted; a leitura nao era. */
    const publicKeys = new Set(Object.keys(DEFAULTS));
    const out = {};
    rows.forEach(r => { if (publicKeys.has(r.key)) out[r.key] = r.value; });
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
