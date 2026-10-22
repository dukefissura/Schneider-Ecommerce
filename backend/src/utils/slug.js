/**
 * Endereço do produto: /produto/torneira-gourmet-inox-123.
 *
 * O id vai no fim do slug: o endereço continua único e estável mesmo quando
 * o nome muda, e não precisa de coluna nova no banco — o servidor acha o
 * produto pelo número e redireciona (301) quando o texto está desatualizado.
 * Espelhado em frontend/src/utils/slug.js; os dois precisam gerar o mesmo.
 */
function slugify(texto) {
  return String(texto || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}

const caminhoDoProduto = (produto) => {
  const s = slugify(produto.name);
  return `/produto/${s ? `${s}-` : ''}${produto.id}`;
};

/** Id a partir de /produto/<slug>-<id> ou do formato antigo /products/<id>. */
function idDoCaminho(caminho) {
  const m = caminho.match(/^\/produto\/(?:[a-z0-9-]*-)?(\d+)$/) || caminho.match(/^\/products\/(\d+)$/);
  return m ? Number(m[1]) : null;
}

module.exports = { slugify, caminhoDoProduto, idDoCaminho };
