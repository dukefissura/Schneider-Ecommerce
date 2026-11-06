/**
 * Baixa antes o código de uma rota que o cliente provavelmente vai abrir.
 *
 * Quem passa o mouse (ou o dedo) num card quase sempre clica em seguida: o
 * chunk da página de produto chega enquanto ele decide, e o clique abre sem
 * a tela de carregamento. Mesmo especificador do lazy() em App.jsx — o Vite
 * resolve os dois para o mesmo arquivo, então nada é baixado duas vezes.
 *
 * Com "economia de dados" ligada no celular, não antecipa nada.
 */
const ROTAS = {
  produto: () => import('../pages/ProductDetail'),
};

const pedidas = new Set();

export function prefetchRota(nome) {
  if (pedidas.has(nome) || !ROTAS[nome]) return;
  if (typeof navigator !== 'undefined' && navigator.connection?.saveData) return;
  pedidas.add(nome);
  // Falhou (rede caiu)? Libera para tentar de novo no próximo hover.
  ROTAS[nome]().catch(() => pedidas.delete(nome));
}
