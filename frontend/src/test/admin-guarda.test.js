import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { describe, expect, it } from 'vitest';

/*
 * O redesign do admin só pode mudar a aparência. O admin não tem teste de
 * tela, então esta trava lê o código: se uma chamada de API, rota, modal,
 * paginação ou upload sumir, ela acusa. Mudou de propósito? Atualize aqui,
 * no mesmo commit, dizendo por quê.
 */
const SRC = join(process.cwd(), 'src');
const ler = (arquivo) => readFileSync(join(SRC, arquivo), 'utf8');
const chamadas = (texto) => [...new Set(
  [...texto.matchAll(/api\.(get|post|put|patch|delete)\(\s*[`']([^`']+)[`']/g)].map((m) => `${m[1]} ${m[2]}`),
)].sort();
const conta = (texto, padrao) => (texto.match(padrao) || []).length;

const API = {
  'pages/AdminDashboard.jsx': ['get /reports/painel'],
  'pages/AdminOrders.jsx': ['get /orders', 'put /orders/${pedido.id}/payment-status', 'put /orders/${pedido.id}/status', 'put /orders/${pedido.id}/tracking'],
  'pages/AdminProducts.jsx': ['delete /products/${p.id}', 'get /categories', 'get /products/admin', 'get /products/admin/export.csv', 'get /store-settings', 'post /products/${p.id}/duplicate', 'post /products/bulk', 'post /products/import', 'put /products/${p.id}', 'put /store-settings'],
  'pages/AdminCategories.jsx': ['delete /categories/${c.id}', 'get /categories', 'post /categories', 'put /categories/${categoria.id}'],
  'pages/AdminCustomers.jsx': ['delete /users/${c.id}', 'get /users'],
  'pages/AdminCoupons.jsx': ['delete /coupons/${c.id}', 'get /coupons', 'post /coupons', 'put /coupons/${c.id}', 'put /coupons/${cupom.id}'],
  'pages/AdminShipping.jsx': ['delete /shipping/methods/${m.id}', 'get /shipping/methods/all', 'get /shipping/settings', 'post /shipping/methods', 'put /shipping/methods/${m.id}', 'put /shipping/methods/${metodo.id}', 'put /shipping/settings'],
  'pages/AdminStock.jsx': ['get /stock', 'get /stock/movements', 'patch /stock/${produto.id}/min', 'post /stock/adjust'],
  'pages/AdminBanners.jsx': ['delete /banners/${b.id}', 'get /banners', 'post /banners', 'put /banners/${b.id}', 'put /banners/${banner.id}'],
  'pages/AdminReviews.jsx': ['delete /reviews/${r.id}', 'get /reviews', 'patch /reviews/${r.id}/approval'],
  'pages/AdminReports.jsx': ['get /reports/relatorio'],
  'pages/AdminSettings.jsx': ['get /categories', 'get /products', 'get /store-settings', 'put /store-settings'],
  'pages/AdminManagers.jsx': ['get /users', 'patch /users/${u.id}/role'],
  'pages/AdminActivity.jsx': ['get /activity-logs'],
  'components/admin/FormularioProduto.jsx': ['delete /products/${id}/images/${f.id}', 'get /products/${produto.id}/images', 'post /products', 'post /products/${id}/images', 'post /products/${id}/images/reorder', 'put /products/${produto.id}'],
  'components/admin/CampoImagem.jsx': ['post /upload/image'],
  'components/admin/BuscaGlobal.jsx': ['get /admin/search'],
};

// [modais, confirmações, paginações, impressões]
const RECURSOS = {
  'pages/AdminOrders.jsx': [2, 1, 1, 2],
  'pages/AdminProducts.jsx': [2, 1, 1, 0],
  'pages/AdminCategories.jsx': [1, 1, 0, 0],
  'pages/AdminCustomers.jsx': [0, 1, 1, 0],
  'pages/AdminCoupons.jsx': [1, 1, 1, 0],
  'pages/AdminShipping.jsx': [1, 1, 0, 0],
  'pages/AdminStock.jsx': [1, 0, 0, 0],
  'pages/AdminBanners.jsx': [1, 1, 0, 0],
  'pages/AdminReviews.jsx': [0, 1, 1, 0],
  'pages/AdminManagers.jsx': [0, 1, 0, 0],
  'pages/AdminActivity.jsx': [0, 0, 1, 0],
};

describe('recursos do admin', () => {
  it.each(Object.entries(API))('%s mantém as chamadas de API', (arquivo, esperado) => {
    expect(chamadas(ler(arquivo))).toEqual([...esperado].sort());
  });

  it.each(Object.entries(RECURSOS))('%s mantém modais, confirmações, paginação e impressão', (arquivo, esperado) => {
    const t = ler(arquivo);
    expect([conta(t, /<Modal\b/g), conta(t, /confirmar\(/g), conta(t, /<Pagination\b/g), conta(t, /printInvoice\(/g)]).toEqual(esperado);
  });

  it('uploads continuam nos três pontos de entrada de arquivo', () => {
    expect(ler('pages/AdminProducts.jsx')).toMatch(/type="file"/);
    expect(ler('components/admin/GerenciadorDeFotos.jsx')).toMatch(/type="file"/);
    expect(ler('components/admin/CampoImagem.jsx')).toMatch(/type="file"/);
  });

  it('as 15 rotas seguem protegidas por papel de admin', () => {
    const rotas = [...ler('App.jsx').matchAll(/<Route path="(\/admin[^"]*)" element=\{<PrivateRoute requiredRole="admin">/g)].map((m) => m[1]);
    expect(rotas).toHaveLength(15);
  });
});

const cssDoAdmin = () => [
  'components/AdminLayout.css',
  'components/shadcn/tema.css',
  ...readdirSync(join(SRC, 'components/admin')).filter((f) => f.endsWith('.css')).map((f) => `components/admin/${f}`),
  ...readdirSync(join(SRC, 'pages')).filter((f) => /^Admin.*\.css$/.test(f)).map((f) => `pages/${f}`),
];

describe('cores do admin', () => {
  it.each(cssDoAdmin())('%s só usa tokens', (arquivo) => {
    const css = ler(arquivo).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgba?|hsla?)\(/);
    expect(css).not.toMatch(/Segoe UI/);
  });
});

const jsxDoShadcn = () => readdirSync(join(SRC, 'components/shadcn')).filter((f) => f.endsWith('.jsx')).map((f) => `components/shadcn/${f}`);

// O `npx shadcn add` traz de volta tudo isto; a guarda avisa antes do commit.
describe('shadcn dentro das regras do projeto', () => {
  it.each(jsxDoShadcn())('%s não traz o que o projeto recusa', (arquivo) => {
    const jsx = ler(arquivo);
    expect(jsx).not.toMatch(/lucide-react/);
    expect(jsx).not.toMatch(/from ['"]cn['"]/);
    expect(jsx).not.toMatch(/document\.cookie\s*=/);
    expect(jsx).not.toMatch(/sh:dark:/);
    expect(jsx).not.toMatch(/sh:[\w:\-[\]=&>]*shadow-(?:2?xs|sm|md|lg|xl)/);
    // Opacidade sobre cor cria um tom que não existe nos tokens.
    expect(jsx).not.toMatch(/sh:[\w:\-[\]=&>]*(?:bg|text|border|ring|fill|outline)-[a-z-]+\/\d+/);
  });

  // A janela do Radix trava o que está fora dela: um Modal ou uma confirmação da
  // loja aberta por cima ficaria sem clique e sem foco. A vitrine /admin/ui fica
  // de fora porque mostra justamente os componentes da loja.
  it('as telas do admin usam os adaptadores, não os controles da loja', () => {
    const doAdmin = [
      'components/AdminLayout.jsx',
      ...readdirSync(join(SRC, 'components/admin')).filter((f) => f.endsWith('.jsx') && !f.includes('.test.')).map((f) => `components/admin/${f}`),
      ...readdirSync(join(SRC, 'pages')).filter((f) => /^Admin.*\.jsx$/.test(f) && f !== 'AdminUI.jsx').map((f) => `pages/${f}`),
    ];
    const proibido = /from ['"][^'"]*ui\/(Button|Modal|Field|Choice|ConfirmHost)['"]/;
    expect(doAdmin.filter((f) => proibido.test(ler(f)))).toEqual([]);
    expect(doAdmin.filter((f) => /ui-(input|select|field)/.test(ler(f)))).toEqual([]);
  });

  it('só o host da loja fora do admin: dois responderiam à mesma confirmação', () => {
    expect(ler('App.jsx')).toMatch(/\{!isAdmin && <Suspense fallback=\{null\}><ConfirmHost \/>/);
    expect(ler('components/AdminLayout.jsx')).toMatch(/<Confirmacao \/>/);
  });

  it('o tema não traz o reset global do Tailwind', () => {
    expect(ler('components/shadcn/tema.css')).not.toMatch(/@import ['"]tailwindcss(?:['"]|\/preflight)/);
  });

  it('só o admin usa o shadcn, para o Tailwind não entrar na loja', () => {
    const arquivos = readdirSync(SRC, { recursive: true }).map((f) => String(f).replace(/\\/g, '/')).filter((f) => /\.jsx?$/.test(f));
    const doAdmin = (f) => /^(components\/shadcn\/|components\/admin\/|components\/AdminLayout|pages\/Admin|test\/)/.test(f);
    const fora = arquivos.filter((f) => !doAdmin(f) && /shadcn\//.test(ler(f)));
    expect(fora).toEqual([]);
  });
});
