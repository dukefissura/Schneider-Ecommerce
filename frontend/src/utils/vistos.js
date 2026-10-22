/**
 * Produtos vistos neste aparelho. Só os ids, só no navegador (localStorage
 * `vistos`): nada vai para o servidor, e o preço mostrado é sempre o atual
 * — guardar nome e preço exibiria valor velho. Listado na Política de
 * Cookies; o botão "Limpar" na própria seção apaga.
 */
const CHAVE = 'vistos';
const MAXIMO = 12;

export function lerVistos() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    return Array.isArray(lista) ? lista.filter((n) => Number.isInteger(n) && n > 0).slice(0, MAXIMO) : [];
  } catch {
    return [];
  }
}

/** Põe o produto no topo da lista (sem repetir). */
export function registrarVisto(id) {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return;
  try {
    localStorage.setItem(CHAVE, JSON.stringify([n, ...lerVistos().filter((x) => x !== n)].slice(0, MAXIMO)));
  } catch { /* armazenamento cheio ou bloqueado: a seção só não aparece */ }
}

export function limparVistos() {
  try { localStorage.removeItem(CHAVE); } catch { /* idem */ }
}
