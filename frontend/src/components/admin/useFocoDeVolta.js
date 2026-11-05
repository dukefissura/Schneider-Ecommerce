import { useRef } from 'react';

/**
 * Devolve o foco a quem abriu a janela. Sem gatilho do próprio Radix (aqui a
 * janela abre por estado, de uma linha da tabela ou de um atalho), ele não sabe
 * para onde voltar, e o foco cairia no início da página.
 *
 * Ligar `guardar` em onOpenAutoFocus, que roda antes de o foco entrar na janela,
 * e `devolver` em onCloseAutoFocus.
 */
export default function useFocoDeVolta() {
  const anterior = useRef(null);
  return {
    guardar: () => { anterior.current = document.activeElement; },
    devolver: (evento) => {
      evento.preventDefault();
      if (anterior.current?.isConnected) anterior.current.focus({ preventScroll: true });
    },
  };
}
