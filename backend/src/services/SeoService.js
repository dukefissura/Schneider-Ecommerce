const { Op } = require('sequelize');
const { Product, Category, StoreSetting } = require('../models');
const { caminhoDoProduto, idDoCaminho } = require('../utils/slug');

/**
 * Metadados de SEO injetados no HTML PELO SERVIDOR.
 *
 * O catch-all servia o mesmo `index.html` vazio para toda rota: o Google
 * indexava um `<div id="root">` sem conteudo em todos os produtos, e o preview
 * de link no WhatsApp — principal canal de compartilhamento da loja — nao
 * mostrava nada.
 *
 * A metadata do React 19 resolveria o caso do Google, que executa JS, mas nao
 * o do WhatsApp e do Facebook: os crawlers de rede social NAO rodam JavaScript,
 * entao uma tag Open Graph renderizada pelo React nunca chega neles. Por isso a
 * injecao acontece aqui, no HTML que sai do Express, sem SSR e sem mudar a SPA.
 */

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapa para uso dentro de atributo HTML. Nome de produto vem do admin. */
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

/**
 * Transforma a descricao (HTML do editor) em texto corrido para a meta
 * description. Entidades comuns viram o caractere real para nao vazar "&amp;"
 * no snippet do Google.
 */
function toPlainText(html, maxLen = 155) {
  const texto = String(html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();

  if (texto.length <= maxLen) return texto;
  // Corta na ultima palavra inteira para nao terminar no meio de uma.
  return texto.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
}

/* Cache das configuracoes usadas nas tags. Sao lidas em toda navegacao de
   produto; o TTL curto evita transformar cada pageview em query. */
const SETTINGS_TTL_MS = 5 * 60 * 1000;
let settingsCache = null;
let settingsAt = 0;

async function getStoreInfo() {
  if (settingsCache && Date.now() - settingsAt < SETTINGS_TTL_MS) return settingsCache;

  const rows = await StoreSetting.findAll({
    where: { key: { [Op.in]: ['store_name', 'store_description', 'header_logo_url'] } },
  });
  const mapa = {};
  rows.forEach((r) => { mapa[r.key] = r.value; });

  settingsCache = {
    nome: mapa.store_name || 'Ferragem Schneider',
    descricao: mapa.store_description || 'Ferragens e materiais de construção em Uruguaiana.',
    logo: mapa.header_logo_url || '/logo-ferragem-schneider.png',
  };
  settingsAt = Date.now();
  return settingsCache;
}

const absolutizar = (baseUrl, caminho) => {
  if (!caminho) return null;
  if (/^https?:\/\//i.test(caminho)) return caminho;
  return `${baseUrl}${caminho.startsWith('/') ? '' : '/'}${caminho}`;
};

/** Monta as tags comuns a qualquer pagina. */
function tagsBase({ titulo, descricao, url, imagem, tipo = 'website', nomeLoja }) {
  const t = escapeHtml(titulo);
  const d = escapeHtml(descricao);
  const u = escapeHtml(url);

  const linhas = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<link rel="canonical" href="${u}" />`,
    `<meta property="og:type" content="${tipo}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${u}" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:site_name" content="${escapeHtml(nomeLoja)}" />`,
    `<meta name="twitter:card" content="${imagem ? 'summary_large_image' : 'summary'}" />`,
  ];

  if (imagem) {
    linhas.push(`<meta property="og:image" content="${escapeHtml(imagem)}" />`);
    linhas.push(`<meta name="twitter:image" content="${escapeHtml(imagem)}" />`);
  }

  return linhas;
}

/** Bloco JSON-LD. O conteudo vai escapado para nao quebrar o `</script>`. */
const jsonLd = (objeto) =>
  `<script type="application/ld+json">${JSON.stringify(objeto).replace(/</g, '\\u003c')}</script>`;

/**
 * Tags de uma pagina de produto: Open Graph do tipo `product` mais
 * Schema.org Product/Offer e a trilha de navegacao.
 */
async function tagsDeProduto(product, baseUrl) {
  const loja = await getStoreInfo();
  const url = `${baseUrl}${caminhoDoProduto(product)}`;
  const imagem = absolutizar(baseUrl, product.image);
  const preco = Number(parseFloat(product.price) || 0).toFixed(2);
  const descricao = toPlainText(product.description) || `${product.name} na ${loja.nome}.`;
  const categoria = product.Category ? product.Category.name : null;

  const linhas = tagsBase({
    titulo: `${product.name} | ${loja.nome}`,
    descricao,
    url,
    imagem,
    tipo: 'product',
    nomeLoja: loja.nome,
  });

  linhas.push(jsonLd({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: descricao,
    ...(imagem ? { image: [imagem] } : {}),
    ...(product.sku ? { sku: product.sku } : {}),
    ...(categoria ? { category: categoria } : {}),
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'BRL',
      price: preco,
      // O Google exige o formato ItemAvailability completo, nao "InStock" solto.
      availability: product.stock > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: loja.nome },
    },
  }));

  linhas.push(jsonLd({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'Produtos', item: `${baseUrl}/products` },
      ...(categoria
        ? [{ '@type': 'ListItem', position: 3, name: categoria, item: `${baseUrl}/products?categoryId=${product.categoryId}` }]
        : []),
      { '@type': 'ListItem', position: categoria ? 4 : 3, name: product.name, item: url },
    ],
  }));

  return linhas;
}

/**
 * Tags das demais rotas publicas. A home leva o LocalBusiness — a loja e
 * fisica, em Uruguaiana, e isso e o que aparece na busca local.
 */
async function tagsPadrao(caminho, baseUrl) {
  const loja = await getStoreInfo();
  const url = `${baseUrl}${caminho === '/' ? '' : caminho}`;

  const porRota = {
    '/': { titulo: `${loja.nome} — Ferragens e Material de Construção`, descricao: loja.descricao },
    '/products': { titulo: `Produtos | ${loja.nome}`, descricao: `Catálogo completo de ferragens e materiais de construção da ${loja.nome}.` },
    '/sobre': { titulo: `Sobre nós | ${loja.nome}`, descricao: `Conheça a ${loja.nome}, em Uruguaiana — RS.` },
  };

  const meta = porRota[caminho] || {
    titulo: `${loja.nome} — Ferragens e Material de Construção`,
    descricao: loja.descricao,
  };

  const linhas = tagsBase({
    ...meta,
    url,
    imagem: absolutizar(baseUrl, loja.logo),
    nomeLoja: loja.nome,
  });

  if (caminho === '/') {
    linhas.push(jsonLd({
      '@context': 'https://schema.org',
      '@type': 'HardwareStore',
      name: loja.nome,
      description: loja.descricao,
      url: baseUrl,
      image: absolutizar(baseUrl, loja.logo),
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Rua Cabo Luís Quevedo, 4475',
        addressLocality: 'Uruguaiana',
        addressRegion: 'RS',
        addressCountry: 'BR',
      },
    }));
  }

  return linhas;
}

// Rotas de area logada e de checkout: nao ha o que indexar, e o robots.txt
// sozinho nao impede que uma URL compartilhada apareca na busca.
const PREFIXOS_PRIVADOS = ['/admin', '/checkout', '/profile', '/my-orders', '/orders', '/order-confirmation', '/reset-password', '/verify-email'];

/* Rotas publicas que a SPA conhece (App.jsx). Qualquer outro caminho cai na
   pagina NotFound do React — e precisa sair com HTTP 404, nao 200: uma
   resposta 200 com "pagina nao encontrada" e soft-404 para o Google, que a
   indexa e conta contra o site. Rota nova na SPA = uma linha aqui. */
const ROTAS_PUBLICAS = new Set([
  '/', '/home', '/products', '/cart', '/login', '/register', '/forgot-password',
  '/sobre', '/politica-de-privacidade', '/termos-de-uso', '/politica-de-cookies',
]);

const TAG_NOINDEX = '<meta name="robots" content="noindex" />';

/** Normaliza a barra final: "/sobre/" e "/sobre" sao a mesma pagina. */
const semBarraFinal = (caminho) => (caminho.length > 1 ? caminho.replace(/\/+$/, '') : caminho);

/**
 * Resolve status HTTP e tags da rota pedida.
 *
 * @returns {Promise<{status: number, tags: string[]}>}
 */
async function resolverRota(caminhoBruto, baseUrl) {
  const caminho = semBarraFinal(caminhoBruto);

  if (PREFIXOS_PRIVADOS.some((p) => caminho === p || caminho.startsWith(`${p}/`))) {
    return { status: 200, tags: ['<meta name="robots" content="noindex, nofollow" />'] };
  }

  const idProduto = idDoCaminho(caminho);
  if (idProduto) {
    const product = await Product.findByPk(idProduto, {
      include: [{ model: Category, attributes: ['id', 'name'] }],
    });

    /* Produto inexistente ou desativado: 404 + noindex. Com 200 a URL de um
       produto apagado continuava no indice apontando para uma pagina vazia. */
    if (!product || !product.active) {
      return { status: 404, tags: [TAG_NOINDEX] };
    }

    // Endereço antigo (/products/12) ou com o nome desatualizado: 301 para
    // o atual, e o Google transfere o histórico em vez de ver duas páginas.
    const canonico = caminhoDoProduto(product);
    if (caminho !== canonico) return { status: 301, redirecionar: canonico, tags: [] };

    return { status: 200, tags: await tagsDeProduto(product, baseUrl) };
  }

  if (ROTAS_PUBLICAS.has(caminho)) {
    return { status: 200, tags: await tagsPadrao(caminho, baseUrl) };
  }

  const loja = await getStoreInfo();
  return {
    status: 404,
    tags: [`<title>Página não encontrada | ${escapeHtml(loja.nome)}</title>`, TAG_NOINDEX],
  };
}

/** Compatibilidade: so as tags da rota (usado pelos testes antigos). */
async function tagsParaRota(caminho, baseUrl) {
  return (await resolverRota(caminho, baseUrl)).tags;
}

/**
 * Insere as tags antes de `</head>`, removendo antes o `<title>` e a
 * `<meta name="description">` estaticos do index.html.
 *
 * Os dois precisam sair: o index.html traz um titulo e uma description de
 * fallback (usados pelo `npm run dev`, onde o Vite serve o arquivo direto).
 * Mantidos, a pagina sai com duas descriptions e o Google escolhe qual usar —
 * geralmente a generica, nao a do produto.
 */
function injetarNoHead(html, linhas) {
  if (!linhas || linhas.length === 0) return html;

  const limpo = html
    .replace(/<title>.*?<\/title>/is, '')
    .replace(/<meta\s+name=["']description["'][^>]*>/gi, '');

  return limpo.replace('</head>', `${linhas.join('')}</head>`);
}

/**
 * sitemap.xml montado a partir do banco. Sem ele o Google depende de achar os
 * produtos navegando — e a navegacao e client-side.
 */
async function gerarSitemap(baseUrl) {
  const [produtos, categorias] = await Promise.all([
    Product.findAll({ where: { active: true }, attributes: ['id', 'name', 'updatedAt'], order: [['updatedAt', 'DESC']], limit: 5000 }),
    Category.findAll({ attributes: ['id'] }),
  ]);

  const entrada = (loc, prioridade, lastmod) => [
    '  <url>',
    `    <loc>${escapeHtml(loc)}</loc>`,
    ...(lastmod ? [`    <lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod>`] : []),
    `    <priority>${prioridade}</priority>`,
    '  </url>',
  ].join('\n');

  const urls = [
    entrada(baseUrl, '1.0'),
    entrada(`${baseUrl}/products`, '0.9'),
    entrada(`${baseUrl}/sobre`, '0.4'),
    entrada(`${baseUrl}/politica-de-privacidade`, '0.2'),
    entrada(`${baseUrl}/termos-de-uso`, '0.2'),
    entrada(`${baseUrl}/politica-de-cookies`, '0.2'),
    ...categorias.map((c) => entrada(`${baseUrl}/products?categoryId=${c.id}`, '0.7')),
    ...produtos.map((p) => entrada(`${baseUrl}${caminhoDoProduto(p)}`, '0.8', p.updatedAt)),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;
}

module.exports = { resolverRota, tagsParaRota, injetarNoHead, gerarSitemap, toPlainText, escapeHtml };
