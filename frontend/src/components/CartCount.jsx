import { useEffect, useRef, useState } from 'react';

/**
 * Numero de itens do carrinho que "pula" quando muda (nao no primeiro
 * desenho da pagina). O texto acessivel fica no link que o envolve.
 */
export default function CartCount({ count, className }) {
  const anterior = useRef(count);
  const [pulando, setPulando] = useState(false);

  useEffect(() => {
    if (anterior.current === count) return undefined;
    anterior.current = count;
    setPulando(true);
    const t = setTimeout(() => setPulando(false), 320);
    return () => clearTimeout(t);
  }, [count]);

  if (!count) return null;
  return (
    <span className={`${className}${pulando ? ' motion-pop' : ''}`} aria-hidden="true">
      {count > 99 ? '99+' : count}
    </span>
  );
}
