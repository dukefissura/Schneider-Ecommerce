import { useRef } from 'react';

/* Distancia minima, em px, para o movimento contar como swipe. */
const DEFAULT_THRESHOLD = 45;

/* Antes de andar isto, o gesto ainda nao tem eixo definido. Depois de passar,
   o eixo fica travado ate o dedo sair: sem isto, uma rolagem vertical com uma
   leve inclinacao acabaria trocando a imagem no fim do movimento. */
const DIRECTION_SLOP = 10;

/**
 * Decide o eixo de um gesto a partir do deslocamento acumulado.
 *
 * Vive aqui, e nao dentro do hook, porque o arrasto do MobileDrawer aplica
 * exatamente a mesma regra com codigo proprio — ele precisa da posicao a cada
 * frame, nao de um callback no fim, entao nao consegue usar o hook. Antes a
 * regra estava escrita nos dois lugares, presa apenas por um comentario
 * dizendo que os numeros precisavam andar juntos.
 *
 * @param {number} dx deslocamento horizontal desde o inicio do gesto
 * @param {number} dy deslocamento vertical desde o inicio do gesto
 * @returns {'x' | 'y' | null} null enquanto o gesto for curto demais para decidir
 */
export const resolveAxis = (dx, dy) => {
  if (Math.hypot(dx, dy) < DIRECTION_SLOP) return null;
  return Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
};

/**
 * Swipe horizontal simples. Devolve os handlers para espalhar no elemento.
 *
 * O elemento precisa de `touch-action: pan-y` no CSS: e o que impede o
 * navegador de rolar a pagina na horizontal durante o gesto. Nao da para
 * resolver isso com preventDefault aqui, porque o React registra onTouchMove
 * como listener passivo.
 */
export default function useSwipe({ onSwipeLeft, onSwipeRight, threshold = DEFAULT_THRESHOLD }) {
  const gesture = useRef(null);

  const onTouchStart = e => {
    /* Dois dedos e pinca de zoom, nao swipe. */
    if (e.touches.length !== 1) {
      gesture.current = null;
      return;
    }
    const touch = e.touches[0];
    gesture.current = { startX: touch.clientX, startY: touch.clientY, dx: 0, axis: null };
  };

  const onTouchMove = e => {
    const g = gesture.current;
    if (!g || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - g.startX;
    const dy = touch.clientY - g.startY;

    if (g.axis === null) g.axis = resolveAxis(dx, dy);
    g.dx = dx;
  };

  const onTouchEnd = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.axis !== 'x') return;

    if (g.dx <= -threshold) onSwipeLeft?.();
    else if (g.dx >= threshold) onSwipeRight?.();
  };

  /* Cancelamento (ligacao, notificacao, gesto do sistema) descarta o gesto
     sem disparar nada. */
  const onTouchCancel = () => { gesture.current = null; };

  return { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel };
}
