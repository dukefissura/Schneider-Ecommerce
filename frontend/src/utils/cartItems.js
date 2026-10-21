/**
 * Regras do carrinho, sem React — para poderem ser testadas sozinhas.
 *
 * O carrinho guarda uma copia dos dados do produto para desenhar a tela sem
 * esperar a rede. Essa copia envelhece: o preco que vale e sempre o do
 * servidor, que o CartContext reaplica com `aplicarCatalogo` ao carregar.
 */

/** Teto por linha, igual ao do servidor (CartController.MAX_QUANTIDADE). */
export const MAX_QUANTIDADE = 999;

/** Estoque como limite; sem estoque informado, sem limite. */
export function limiteDeEstoque(item) {
  const stock = Number(item?.stock);
  return Number.isFinite(stock) && stock >= 0 ? stock : Infinity;
}

const limitar = (quantidade, item) =>
  Math.max(0, Math.min(quantidade, limiteDeEstoque(item), MAX_QUANTIDADE));

/**
 * Copia so os campos que o carrinho usa. Antes o produto inteiro (descricao
 * HTML inclusa) ia para o localStorage em cada item.
 */
export function normalizarItem(produto, quantidade = 1) {
  const price = parseFloat(produto?.price) || 0;
  return {
    id: produto.id,
    name: produto.name,
    price,
    image: produto.image || null,
    stock: produto.stock,
    compareAtPrice: produto.compareAtPrice ?? null,
    pixDiscountPercent: produto.pixDiscountPercent ?? null,
    maxInstallments: produto.maxInstallments ?? null,
    installmentFeePercent: produto.installmentFeePercent ?? null,
    // Preco visto quando o item entrou no carrinho, para avisar se mudou.
    priceAtAdd: produto.priceAtAdd ?? price,
    quantity: quantidade,
  };
}

/**
 * Adiciona `quantidade` unidades de um produto.
 *
 * @returns {{ items: Array, added: number }} `added` pode ser menor que o
 *          pedido (ou zero) quando o estoque limita — a tela usa isso para
 *          avisar em vez de fingir que adicionou.
 */
export function adicionarItem(items, produto, quantidade = 1) {
  if (!produto || !produto.id) return { items, added: 0 };
  const pedido = Math.max(1, parseInt(quantidade, 10) || 1);
  const existente = items.find((i) => i.id === produto.id);

  if (existente) {
    // Dados novos do produto (preco, estoque) substituem os antigos, mas o
    // preco de quando entrou no carrinho se mantem.
    const atualizado = { ...normalizarItem(produto), priceAtAdd: existente.priceAtAdd ?? existente.price };
    const nova = limitar(existente.quantity + pedido, atualizado);
    return {
      items: items.map((i) => (i.id === produto.id ? { ...atualizado, quantity: nova } : i)),
      added: Math.max(0, nova - existente.quantity),
    };
  }

  const item = normalizarItem(produto);
  const inicial = limitar(pedido, item);
  if (inicial <= 0) return { items, added: 0 };
  return { items: [...items, { ...item, quantity: inicial }], added: inicial };
}

/** Define a quantidade de uma linha; zero ou menos remove. */
export function definirQuantidade(items, id, quantidade) {
  const q = parseInt(quantidade, 10) || 0;
  if (q <= 0) return items.filter((i) => i.id !== id);
  return items.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, limitar(q, i)) } : i));
}

/**
 * Soma duas listas: usado ao logar, para juntar o carrinho de visitante ao
 * da conta. Quantidades se somam e respeitam o estoque; os dados do produto
 * vem da lista `base` (a do servidor, mais nova) quando existirem nas duas.
 */
export function mesclarCarrinhos(base, extra) {
  const resultado = base.map((i) => ({ ...i }));
  for (const item of extra) {
    const atual = resultado.find((i) => i.id === item.id);
    if (atual) {
      atual.quantity = Math.max(1, limitar(atual.quantity + item.quantity, atual));
    } else {
      const quantidade = limitar(item.quantity, item);
      if (quantidade > 0) resultado.push({ ...item, quantity: quantidade });
    }
  }
  return resultado;
}

/**
 * Reaplica os dados do catalogo (preco, estoque, nome) vindos do servidor,
 * preservando `priceAtAdd`. Itens que o servidor nao devolveu (produto
 * apagado ou desativado) saem.
 *
 * Produto que esgotou FICA, com quantidade 1: some da lista sem aviso e o
 * cliente acha que o site perdeu o item. A tela marca como esgotado e o
 * checkout o deixa de fora (`itensCompraveis`).
 */
export function aplicarCatalogo(items, doServidor) {
  const porId = new Map(doServidor.map((p) => [p.id, p]));
  return items
    .filter((i) => porId.has(i.id))
    .map((i) => {
      const p = porId.get(i.id);
      const atualizado = { ...normalizarItem(p), priceAtAdd: i.priceAtAdd ?? i.price };
      return { ...atualizado, quantity: Math.max(1, limitar(i.quantity, atualizado)) };
    });
}

export const estaEsgotado = (item) => limiteDeEstoque(item) <= 0;

/** Itens que podem ir para o pedido (os esgotados ficam no carrinho, fora do checkout). */
export const itensCompraveis = (items) => items.filter((i) => !estaEsgotado(i));

/** O preco subiu ou caiu desde que o item entrou no carrinho? */
export const precoMudou = (item) =>
  item.priceAtAdd !== undefined && item.priceAtAdd !== null &&
  Math.abs((parseFloat(item.priceAtAdd) || 0) - (parseFloat(item.price) || 0)) >= 0.01;

/** Lista no formato que o servidor aceita: so id e quantidade. */
export const paraServidor = (items) => items.map((i) => ({ productId: i.id, quantity: i.quantity }));

export const contarItens = (items) => items.reduce((n, i) => n + (parseInt(i.quantity, 10) || 0), 0);

export const subtotal = (items) =>
  Math.round(items.reduce((s, i) => s + Math.round((parseFloat(i.price) || 0) * i.quantity * 100), 0)) / 100;
