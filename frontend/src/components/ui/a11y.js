import { useEffect, useRef } from 'react';

const FOCAVEIS = [
  'a[href]', 'area[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',');

// `offsetParent` daria null para elementos dentro de position:fixed (o
// proprio modal); o filtro olha atributos e o estilo computado.
export const focaveisDe = (raiz) =>
  raiz
    ? [...raiz.querySelectorAll(FOCAVEIS)].filter((el) =>
      !el.closest('[inert], [hidden]') && getComputedStyle(el).visibility !== 'hidden')
    : [];

/**
 * Prende o Tab dentro de `ref` enquanto `ativo`, fecha com Esc e devolve o
 * foco a quem abriu ao desativar. Sem isso, o Tab num modal aberto andava
 * pela pagina por baixo dele, e ao fechar o foco caia no inicio do documento.
 */
export function useFocusTrap(ref, ativo, { aoEsc, focoInicial } = {}) {
  const aoEscRef = useRef(aoEsc);
  aoEscRef.current = aoEsc;

  useEffect(() => {
    if (!ativo) return undefined;
    const anterior = document.activeElement;
    const raiz = ref.current;

    // Foco inicial: o elemento pedido, senao o primeiro focavel, senao o
    // proprio container (que precisa de tabIndex=-1).
    const alvo = (focoInicial && focoInicial.current) || focaveisDe(raiz)[0] || raiz;
    alvo?.focus({ preventScroll: true });

    const teclar = (e) => {
      if (e.key === 'Escape' && aoEscRef.current) {
        e.stopPropagation();
        aoEscRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const lista = focaveisDe(raiz);
      if (lista.length === 0) {
        e.preventDefault();
        return;
      }
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };

    raiz?.addEventListener('keydown', teclar);
    return () => {
      raiz?.removeEventListener('keydown', teclar);
      if (anterior && typeof anterior.focus === 'function' && document.contains(anterior)) {
        anterior.focus({ preventScroll: true });
      }
    };
  }, [ativo, ref, focoInicial]);
}

let travas = 0;
let overflowAnterior = '';

/**
 * Trava a rolagem do body enquanto `ativo`. Contada: dois modais abertos
 * (ex.: confirmacao sobre um formulario) nao destravam um ao outro.
 */
export function useScrollLock(ativo) {
  useEffect(() => {
    if (!ativo) return undefined;
    if (travas === 0) {
      overflowAnterior = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    travas += 1;
    return () => {
      travas -= 1;
      if (travas === 0) document.body.style.overflow = overflowAnterior;
    };
  }, [ativo]);
}

/** Respeita "reduzir movimento" do sistema (para animacoes feitas em JS). */
export const prefereMenosMovimento = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
