import { useEffect, useRef, useState } from 'react';

/**
 * Revela uma secao quando ela entra na tela, uma unica vez.
 *
 * So para conteudo ABAIXO da primeira dobra: esconder o que ja esta na tela
 * atrasaria o maior elemento visivel (LCP). Sem IntersectionObserver (ou
 * com "reduzir movimento", tratado no CSS), a secao ja nasce visivel.
 *
 * @returns {[React.RefObject, boolean]} ref para o elemento e se ja apareceu
 */
export default function useReveal({ threshold = 0.15 } = {}) {
  const ref = useRef(null);
  const [visivel, setVisivel] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (visivel || !ref.current) return undefined;
    const obs = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) {
        setVisivel(true);
        obs.disconnect();
      }
    }, { threshold, rootMargin: '0px 0px -40px 0px' });
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [visivel, threshold]);

  return [ref, visivel];
}
