import { prefereMenosMovimento } from '../components/ui/a11y';

/**
 * Leva uma copia da miniatura do produto ate o icone do carrinho.
 *
 * Mostra ONDE o item foi parar — no celular o carrinho fica na dock de
 * baixo, longe do botao. Usa a Web Animations API (so transform e opacity)
 * e nao faz nada com "reduzir movimento" ou se o alvo nao estiver na tela.
 *
 * O alvo e qualquer elemento visivel com `data-cart-target` (o link do
 * carrinho no cabecalho e o item da dock).
 */
export function flyToCart(origem) {
  if (!origem || prefereMenosMovimento() || typeof origem.getBoundingClientRect !== 'function') return;

  const alvo = [...document.querySelectorAll('[data-cart-target]')]
    .find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  if (!alvo) return;

  const de = origem.getBoundingClientRect();
  const para = alvo.getBoundingClientRect();
  if (de.width === 0) return;

  const copia = document.createElement('img');
  copia.src = origem.currentSrc || origem.src;
  copia.alt = '';
  copia.setAttribute('aria-hidden', 'true');
  Object.assign(copia.style, {
    position: 'fixed',
    left: `${de.left}px`,
    top: `${de.top}px`,
    width: `${de.width}px`,
    height: `${de.height}px`,
    objectFit: 'contain',
    borderRadius: '12px',
    pointerEvents: 'none',
    zIndex: 'var(--z-toast)',
    willChange: 'transform, opacity',
  });
  document.body.appendChild(copia);

  const dx = para.left + para.width / 2 - (de.left + de.width / 2);
  const dy = para.top + para.height / 2 - (de.top + de.height / 2);
  const escala = Math.max(0.08, 32 / de.width);

  const animacao = copia.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 0.9 },
      { transform: `translate(${dx}px, ${dy}px) scale(${escala})`, opacity: 0.35 },
    ],
    // ease-in: o objeto acelera "em direcao" ao carrinho.
    { duration: 560, easing: 'cubic-bezier(0.55, 0, 0.75, 0.2)', fill: 'forwards' },
  );
  const limpar = () => copia.remove();
  animacao.onfinish = limpar;
  animacao.oncancel = limpar;
}
