import { useEffect, useRef, useState } from 'react';
import { prefereMenosMovimento } from '../components/ui/a11y';

/**
 * Faz um numero "contar" ate o novo valor em ~300 ms (ease-out). Usado no
 * total do carrinho: quando a quantidade muda, o olho acompanha a mudanca
 * em vez de o valor so trocar. Com "reduzir movimento", troca na hora.
 */
export default function useAnimatedNumber(valor, duracao = 300) {
  const [mostrado, setMostrado] = useState(valor);
  const atual = useRef(valor);

  useEffect(() => {
    const de = atual.current;
    const para = Number(valor) || 0;
    if (de === para || prefereMenosMovimento()) {
      atual.current = para;
      setMostrado(para);
      return undefined;
    }
    const inicio = performance.now();
    let quadro;
    const passo = (agora) => {
      const t = Math.min(1, (agora - inicio) / duracao);
      const suave = 1 - (1 - t) ** 3;
      const v = de + (para - de) * suave;
      atual.current = v;
      setMostrado(v);
      if (t < 1) quadro = requestAnimationFrame(passo);
      else atual.current = para;
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [valor, duracao]);

  return mostrado;
}
