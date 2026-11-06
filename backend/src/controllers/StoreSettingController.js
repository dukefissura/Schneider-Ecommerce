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
  // Estes textos sao promessas comerciais: so entram aqui os que o codigo
  // sustenta. 'Ate 10x sem juros' saiu porque o parcelamento e fixado em 12
  // no PaymentController e quem define juros e a configuracao da conta do
  // Mercado Pago — nao ha nada no servidor que garanta a ausencia deles.
  //
  // "Entrega garantida para todo o Brasil" e "Compra 100% segura" sairam
  // pelo mesmo motivo: nada no sistema garante entrega em todo o pais nem
  // seguranca "100%". Ficam fatos que o codigo cumpre.
  trust_strip_items: JSON.stringify([
    'Retire grátis na loja em Uruguaiana',
    'Parcele no cartão em até 12x',
    'Desconto no PIX',
    'Pagamento pelo Mercado Pago',
  ]),
  // Titulo da secao com os produtos fixados pelo admin (as novidades tem
  // titulo proprio). "PROMOÇÕES" anunciava desconto que nao existia.
  home_promo_title: 'Destaques da loja',
  home_departments_title: 'Departamentos',
  home_cta_title: 'Não achou o que procura?',
  home_cta_text: 'Use a busca ou escolha um departamento. Se mesmo assim não encontrar, pergunte no WhatsApp se temos na loja.',
  // Os cards dividem as secoes de produto da home: 4 pequenos numa fileira e
  // 4 medios em grade 2x2. A auditoria de 10/2026 tirou os que tinham
  // promessa (entrega, atendimento, retirada em 1 hora) e o dono da loja
  // pediu de volta: sem eles a home ficou com linhas pela metade. A frase de
  // cada um e decisao comercial dele; os textos alt repetem a imagem.
  home_mini_banners: JSON.stringify([
    { title: 'Torneiras & Duchas', link: '/products', slides: [{ image: '/banners/banner-torneiras-duchas.png', alt: 'Torneiras e duchas' }] },
    { title: 'Tomadas & Interruptores', link: '/products', slides: [{ image: '/banners/banner-interruptores.png', alt: 'Tomadas e interruptores' }] },
    { title: 'Ofertas Especiais', link: '/products', slides: [{ image: '/banners/banner-ofertas-especiais.png', alt: 'Ofertas especiais' }] },
    { title: 'Novidades', link: '/products', slides: [{ image: '/banners/banner-novidades.png', alt: 'Novidades' }] },
  ]),
  home_medium_banners: JSON.stringify([
    { id: 1, image: '/banners/prancheta-1.png', alt: 'Compre no site e retire na loja em até uma hora', link: '/products' },
    { id: 2, image: '/banners/prancheta-2.png', alt: 'Parcele suas compras em até 12x nos cartões', link: '/products' },
    { id: 3, image: '/banners/prancheta-3.png', alt: 'Entrega rápida e flexível', link: '/products' },
    { id: 4, image: '/banners/prancheta-4.png', alt: 'Atendimento humanizado', link: '/products' },
  ]),
  trust_indicators: JSON.stringify([
    // Sem promessa de frete gratis enquanto o limite nao for definido: o
    // pedido cobra o preco cheio do metodo escolhido.
    // Garantia e arrependimento citam o que a lei ja assegura (CDC arts. 26
    // e 49), em vez de "garantia do fornecedor" e "troca facil", que
    // dependem de cada fabricante e de politica que a loja nao publicou.
    { icon: 'truck',    text: 'Entrega ou retirada na loja' },
    { icon: 'lock',     text: 'Pagamento pelo Mercado Pago' },
    { icon: 'check',    text: 'Garantia legal de 90 dias' },
    { icon: 'exchange', text: 'Desistência em até 7 dias na compra online' },
  ]),
  pixDiscount: '5',
  installmentDivider: '65',
  // Sem "modo manutencao": era gravado e nenhuma tela lia — o admin ligava
  // achando que a loja fechava e ela seguia vendendo. Fora daqui, a chave
  // deixa de ser servida e aceita.
  quick_category_ids: JSON.stringify([]),
  home_featured_product_ids: JSON.stringify([]),
};

async function ensureDefaults() {
  for (const [key, value] of Object.entries(DEFAULTS)) {
    await StoreSetting.findOrCreate({ where: { key }, defaults: { value } });
  }
}

/* Cache em memoria da leitura publica.
   `getSettings` chamava `ensureDefaults()` a CADA requisicao: sao ~40
   findOrCreate, ou seja ~40 SELECTs, numa rota que todo carregamento de
   pagina do site aciona (o StoreSettingsContext busca no mount). O seed
   passou para o boot; aqui fica so a leitura, cacheada por um minuto.

   Por processo e proposital: o TTL curto ja cobre a propagacao entre
   instancias, e `updateSettings` invalida o cache local para o admin ver a
   propria alteracao imediatamente. */
const CACHE_TTL_MS = 60 * 1000;
let cache = null;
let cacheAt = 0;

const invalidarCache = () => { cache = null; cacheAt = 0; };

exports.getSettings = async (req, res) => {
  try {
    if (cache && Date.now() - cacheAt < CACHE_TTL_MS) {
      return res.json(cache);
    }

    const rows = await StoreSetting.findAll();

    /* Filtra pelas mesmas chaves que a escrita aceita. Esta rota e publica e
       devolvia a tabela inteira: as chaves de hoje sao todas dados publicos
       da loja, mas qualquer linha que entrasse ali depois (migracao, feature
       nova guardando um token) passaria a ser servida para anonimos sem
       ninguem perceber. A escrita ja era allowlisted; a leitura nao era. */
    const publicKeys = new Set(Object.keys(DEFAULTS));
    const out = {};
    rows.forEach(r => { if (publicKeys.has(r.key)) out[r.key] = r.value; });

    cache = out;
    cacheAt = Date.now();
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar configurações', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};

// Entram no valor cobrado (PaymentController.resolvePixAmount) e no que a
// loja anuncia (utils/pricing.js): fora da faixa, nao grava. Um desconto de
// 120% geraria PIX negativo.
const NUMERICAS = {
  pixDiscount: { min: 0, max: 50, msg: 'O desconto no PIX vai de 0 a 50%.' },
  installmentDivider: { min: 0, max: 100000, msg: 'O valor da parcela precisa ser zero ou maior.' },
};

exports.updateSettings = async (req, res) => {
  try {
    for (const [key, { min, max, msg }] of Object.entries(NUMERICAS)) {
      if (req.body[key] === undefined) continue;
      const n = parseFloat(String(req.body[key]).replace(',', '.'));
      if (!Number.isFinite(n) || n < min || n > max) return res.status(400).json({ message: msg });
      req.body[key] = String(n);
    }
    const allowed = Object.keys(DEFAULTS);
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        await StoreSetting.upsert({ key, value: String(req.body[key]) });
      }
    }
    invalidarCache(); // o admin precisa ver a própria alteração na hora
    res.json({ message: 'Configurações salvas' });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao salvar configurações', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};

// Semeadura no boot (ver server.js). Sai do caminho da requisição: eram ~40
// findOrCreate por page load do site.
exports.ensureDefaults = ensureDefaults;
exports.DEFAULTS = DEFAULTS;
