const { Product, Category, StoreSetting, Review } = require('../../models');
const SeoService = require('../SeoService');

jest.mock('../../models', () => ({
  Product: { findByPk: jest.fn(), findAll: jest.fn() },
  Category: { findAll: jest.fn(), findByPk: jest.fn() },
  StoreSetting: { findAll: jest.fn() },
  Review: { findOne: jest.fn(), sequelize: { fn: jest.fn(), col: jest.fn() } },
}));

const BASE = 'https://ferragemschneider.com.br';

const html = (extra = '') =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8" /><title>Ferragem Schneider</title>${extra}</head><body><div id="root"></div></body></html>`;

beforeEach(() => {
  StoreSetting.findAll.mockResolvedValue([
    { key: 'store_name', value: 'Ferragem Schneider' },
    { key: 'store_description', value: 'Ferragens em Uruguaiana.' },
  ]);
});

describe('SeoService — listagens, notas e índice', () => {
  it('nota média só com avaliação publicada', async () => {
    Product.findByPk.mockResolvedValue({ id: 12, name: 'Furadeira', description: '', price: '10.00', stock: 1, active: true, Category: null });
    Review.findOne.mockResolvedValueOnce({ total: 3, media: '4.333' });
    const com = (await SeoService.tagsParaRota('/produto/furadeira-12', BASE)).join('');
    expect(com).toContain('"aggregateRating":{"@type":"AggregateRating","ratingValue":4.3,"reviewCount":3');

    Review.findOne.mockResolvedValueOnce({ total: 0, media: null });
    expect((await SeoService.tagsParaRota('/produto/furadeira-12', BASE)).join('')).not.toContain('aggregateRating');
  });

  it('imagem do Cloudinary sai em 1200×630 para o compartilhamento', async () => {
    Product.findByPk.mockResolvedValue({ id: 12, name: 'Furadeira', description: '', price: '10.00', stock: 1, active: true, Category: null, image: 'https://res.cloudinary.com/x/image/upload/v1/f.jpg' });
    Review.findOne.mockResolvedValue({ total: 0 });
    const tags = (await SeoService.tagsParaRota('/produto/furadeira-12', BASE)).join('');
    expect(tags).toContain('og:image" content="https://res.cloudinary.com/x/image/upload/c_pad,w_1200,h_630,b_white,f_jpg,q_auto/v1/f.jpg"');
  });

  it('departamento tem título e canonical próprios; ordenação aponta para ele; busca não indexa', async () => {
    Category.findByPk.mockResolvedValue({ id: 2, name: 'Ferramentas', description: null, image: null });
    const cat = (await SeoService.resolverRota('/products', BASE, { categoryId: '2', sortBy: 'price-asc', page: '3' })).tags.join('');
    expect(cat).toContain('<title>Ferramentas | Ferragem Schneider</title>');
    expect(cat).toContain(`<link rel="canonical" href="${BASE}/products?categoryId=2" />`);

    const busca = (await SeoService.resolverRota('/products', BASE, { search: 'torneira' })).tags.join('');
    expect(busca).toContain('noindex, follow');
  });

  it('carrinho e telas de conta: 200 com noindex', async () => {
    for (const rota of ['/cart', '/login', '/register', '/forgot-password']) {
      const { status, tags } = await SeoService.resolverRota(rota, BASE);
      expect(status).toBe(200);
      expect(tags.join('')).toContain('noindex');
    }
  });
});

describe('SeoService', () => {
  describe('toPlainText', () => {
    it('remove marcação e entidades da descrição do editor', () => {
      const entrada = '<p>Furadeira <strong>de&nbsp;impacto</strong> &amp; acessórios</p>';
      expect(SeoService.toPlainText(entrada)).toBe('Furadeira de impacto & acessórios');
    });

    it('corta na palavra inteira ao passar do limite', () => {
      const texto = SeoService.toPlainText('palavra '.repeat(40), 50);
      expect(texto.length).toBeLessThanOrEqual(51); // 50 + reticências
      expect(texto).toMatch(/…$/);
      expect(texto).not.toMatch(/palav…$/); // não corta no meio da palavra
    });
  });

  describe('escapeHtml', () => {
    it('neutraliza aspas e sinais que quebrariam o atributo', () => {
      // Nome de produto vem do admin e vai parar dentro de content="...".
      const escapado = SeoService.escapeHtml('Cano 3" <script>alert(1)</script> & cia');
      expect(escapado).not.toMatch(/[<>"]/);
      expect(escapado).toContain('&quot;');
      expect(escapado).toContain('&lt;script&gt;');
    });
  });

  describe('injetarNoHead', () => {
    it('substitui o título estático em vez de duplicá-lo', () => {
      const saida = SeoService.injetarNoHead(html(), ['<title>Novo</title>']);
      expect(saida.match(/<title>/g)).toHaveLength(1);
      expect(saida).toContain('<title>Novo</title>');
      expect(saida).not.toContain('<title>Ferragem Schneider</title>');
    });

    it('remove a description de fallback do index.html', () => {
      // O index.html traz uma description genérica para o `npm run dev`.
      // Mantida, a página sai com duas e o Google escolhe qual usar —
      // normalmente a genérica, não a do produto.
      const base = html('<meta name="description" content="fallback genérico" />');
      const saida = SeoService.injetarNoHead(base, ['<meta name="description" content="específica" />']);

      expect(saida.match(/name="description"/g)).toHaveLength(1);
      expect(saida).toContain('content="específica"');
      expect(saida).not.toContain('fallback genérico');
    });

    it('devolve o HTML intacto quando não há tags', () => {
      expect(SeoService.injetarNoHead(html(), [])).toBe(html());
    });
  });

  describe('tagsParaRota', () => {
    it('monta Open Graph e JSON-LD de produto com preço e disponibilidade', async () => {
      Product.findByPk.mockResolvedValue({
        id: 12,
        name: 'Furadeira de Impacto',
        description: '<p>Potente e leve</p>',
        price: '199.90',
        image: '/images/furadeira.png',
        sku: 'SKU-12',
        stock: 5,
        active: true,
        categoryId: 3,
        Category: { id: 3, name: 'Ferramentas' },
      });

      const tags = (await SeoService.tagsParaRota('/produto/furadeira-de-impacto-12', BASE)).join('');

      expect(tags).toContain('<title>Furadeira de Impacto | Ferragem Schneider</title>');
      expect(tags).toContain(`<link rel="canonical" href="${BASE}/produto/furadeira-de-impacto-12" />`);
      expect(tags).toContain('property="og:type" content="product"');
      // Imagem relativa precisa virar absoluta: crawler não resolve caminho.
      expect(tags).toContain(`content="${BASE}/images/furadeira.png"`);

      const ld = JSON.parse(tags.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
      expect(ld['@type']).toBe('Product');
      expect(ld.offers.price).toBe('199.90');
      expect(ld.offers.priceCurrency).toBe('BRL');
      expect(ld.offers.availability).toBe('https://schema.org/InStock');
    });

    it('marca produto sem estoque como OutOfStock', async () => {
      Product.findByPk.mockResolvedValue({
        id: 12, name: 'Esgotado', description: '', price: '10.00',
        stock: 0, active: true, categoryId: null, Category: null,
      });

      const tags = (await SeoService.tagsParaRota('/produto/esgotado-12', BASE)).join('');
      expect(tags).toContain('https://schema.org/OutOfStock');
    });

    it('endereço antigo e nome desatualizado redirecionam (301) para o atual', async () => {
      Product.findByPk.mockResolvedValue({ id: 12, name: 'Torneira Gourmet Inox', active: true, price: '10' });
      expect(await SeoService.resolverRota('/products/12', BASE)).toEqual({ status: 301, redirecionar: '/produto/torneira-gourmet-inox-12', tags: [] });
      expect((await SeoService.resolverRota('/produto/nome-velho-12', BASE)).redirecionar).toBe('/produto/torneira-gourmet-inox-12');
      expect(Product.findByPk).toHaveBeenLastCalledWith(12, expect.anything());
    });

    it('não indexa produto inexistente ou desativado', async () => {
      // A SPA responde "não encontrado" com HTTP 200; sem noindex o Google
      // trata como soft-404 e conta contra o site.
      Product.findByPk.mockResolvedValue(null);
      expect((await SeoService.tagsParaRota('/products/999', BASE)).join(''))
        .toBe('<meta name="robots" content="noindex" />');

      Product.findByPk.mockResolvedValue({ id: 1, active: false });
      expect((await SeoService.tagsParaRota('/products/1', BASE)).join(''))
        .toContain('noindex');
    });

    it('marca rotas de área logada como noindex', async () => {
      for (const rota of ['/admin', '/admin/products', '/checkout', '/my-orders', '/orders/5']) {
        const tags = (await SeoService.tagsParaRota(rota, BASE)).join('');
        expect(tags).toContain('noindex, nofollow');
      }
      expect(Product.findByPk).not.toHaveBeenCalled();
    });

    it('inclui LocalBusiness apenas na home', async () => {
      const home = (await SeoService.tagsParaRota('/', BASE)).join('');
      expect(home).toContain('HardwareStore');
      expect(home).toContain('Uruguaiana');

      const lista = (await SeoService.tagsParaRota('/products', BASE)).join('');
      expect(lista).not.toContain('HardwareStore');
      expect(lista).toContain(`<link rel="canonical" href="${BASE}/products" />`);
    });
  });

  describe('resolverRota', () => {
    it('responde 404 para caminho que a SPA não conhece', async () => {
      // Com 200 a página "não encontrada" vira soft-404 no Google.
      const { status, tags } = await SeoService.resolverRota('/pagina-que-nao-existe', BASE);
      expect(status).toBe(404);
      expect(tags.join('')).toContain('noindex');
      expect(tags.join('')).toContain('Página não encontrada');
    });

    it('responde 404 para produto inexistente', async () => {
      Product.findByPk.mockResolvedValue(null);
      expect((await SeoService.resolverRota('/products/999', BASE)).status).toBe(404);
    });

    it('responde 200 para rotas conhecidas, com ou sem barra final', async () => {
      for (const rota of ['/', '/products', '/sobre/', '/cart', '/login', '/termos-de-uso']) {
        expect((await SeoService.resolverRota(rota, BASE)).status).toBe(200);
      }
    });

    it('não devolve 404 em área logada, que a SPA protege sozinha', async () => {
      expect((await SeoService.resolverRota('/orders/5', BASE)).status).toBe(200);
      expect((await SeoService.resolverRota('/admin/products', BASE)).status).toBe(200);
    });
  });
});
