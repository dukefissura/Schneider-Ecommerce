import { useCallback } from 'react';

/**
 * Teclado de menu suspenso (padrao de "disclosure" com lista de links):
 * - seta para baixo no gatilho abre e vai ao primeiro item;
 * - setas, Home e End andam entre os itens;
 * - Esc fecha e devolve o foco ao gatilho;
 * - Tab segue o fluxo normal (sai do menu), e o menu fecha.
 *
 * @returns {(e: KeyboardEvent) => void} handler para o onKeyDown do container
 */
export default function useMenuKeyboard({ aberto, abrir, fechar, gatilhoRef, menuRef }) {
  return useCallback((e) => {
    const itens = () => [...(menuRef.current?.querySelectorAll('a[href], button:not([disabled])') || [])];
    const noGatilho = e.target === gatilhoRef.current;

    if (e.key === 'Escape' && aberto) {
      e.preventDefault();
      fechar();
      gatilhoRef.current?.focus();
      return;
    }

    if (noGatilho && e.key === 'ArrowDown') {
      e.preventDefault();
      if (!aberto) abrir();
      // O menu acabou de abrir: espera ele existir no DOM.
      requestAnimationFrame(() => itens()[0]?.focus());
      return;
    }

    if (!aberto || noGatilho) return;
    const lista = itens();
    const atual = lista.indexOf(document.activeElement);
    const destino = {
      ArrowDown: atual < lista.length - 1 ? atual + 1 : 0,
      ArrowUp: atual > 0 ? atual - 1 : lista.length - 1,
      Home: 0,
      End: lista.length - 1,
    }[e.key];
    if (destino !== undefined && lista.length) {
      e.preventDefault();
      lista[destino].focus();
    } else if (e.key === 'Tab') {
      fechar();
    }
  }, [aberto, abrir, fechar, gatilhoRef, menuRef]);
}
