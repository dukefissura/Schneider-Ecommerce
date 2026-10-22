/**
 * Endereço do produto: /produto/torneira-gourmet-inox-123. O id no fim
 * mantém o endereço único mesmo se o nome mudar; o servidor redireciona o
 * texto desatualizado. Espelho de backend/src/utils/slug.js — os dois
 * precisam gerar o mesmo.
 */
export function slugify(texto) {
  return String(texto || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}

export const caminhoDoProduto = (produto) => {
  const s = slugify(produto?.name);
  return `/produto/${s ? `${s}-` : ''}${produto?.id}`;
};

/** Id a partir do parâmetro da rota (`torneira-inox-123` ou só `123`). */
export const idDoSlug = (param) => {
  const m = String(param || '').match(/(\d+)$/);
  return m ? m[1] : null;
};
