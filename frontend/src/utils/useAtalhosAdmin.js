import { useEffect, useRef } from 'react';

/** Alvo de digitação: atalho de uma letra ali dentro atrapalharia escrever. */
const digitando = (el) => el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

/**
 * Atalhos do admin:
 *   /      foca a busca
 *   n      novo produto
 *   g p    pedidos · g d painel · g e estoque · g r produtos
 *   ?      mostra a lista de atalhos
 * Ignorados enquanto se digita num campo ou com Ctrl/Cmd/Alt apertado.
 */
export const ATALHOS = [
  { teclas: '/', faz: 'Buscar produto, pedido ou cliente' },
  { teclas: 'n', faz: 'Novo produto' },
  { teclas: 'g p', faz: 'Ir para pedidos' },
  { teclas: 'g r', faz: 'Ir para produtos' },
  { teclas: 'g e', faz: 'Ir para estoque' },
  { teclas: 'g d', faz: 'Ir para o painel' },
  { teclas: '?', faz: 'Mostrar esta lista' },
];

const DESTINOS_G = { p: '/admin/orders', r: '/admin/products', e: '/admin/stock', d: '/admin' };

export default function useAtalhosAdmin({ focarBusca, navegar, mostrarAjuda }) {
  const prefixoG = useRef(0);

  useEffect(() => {
    const aoTeclar = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || digitando(e.target)) return;
      // Dentro de modal aberto, os atalhos ficam quietos.
      if (document.querySelector('[aria-modal="true"]')) return;

      if (Date.now() - prefixoG.current < 1200 && DESTINOS_G[e.key]) {
        e.preventDefault();
        prefixoG.current = 0;
        navegar(DESTINOS_G[e.key]);
        return;
      }
      if (e.key === 'g') { prefixoG.current = Date.now(); return; }
      if (e.key === '/') { e.preventDefault(); focarBusca(); return; }
      if (e.key === 'n') { e.preventDefault(); navegar('/admin/products?novo=1'); return; }
      if (e.key === '?') { e.preventDefault(); mostrarAjuda(); }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [focarBusca, navegar, mostrarAjuda]);
}
