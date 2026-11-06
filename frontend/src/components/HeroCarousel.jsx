import { useEffect, useId, useRef, useState } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { getOptimizedImageUrl, getResponsiveSizes, getSrcSet } from '../utils/imageOptimization';
import useSwipe from '../utils/useSwipe';
import { prefereMenosMovimento } from './ui/a11y';
import './HeroCarousel.css';

const INTERVALO_MS = 6000;

/**
 * Carrossel de banners da home.
 *
 * Sem barra de pausa e indicadores sobre a imagem: o dono da loja pediu para
 * tirar, porque cobria o banner. A pausa continua, sem botao:
 * - para no hover, no foco do teclado e com a aba oculta; volta sozinho depois;
 * - com "reduzir movimento" nao anda sozinho;
 * - swipe em tela de toque e setas com nome acessivel;
 * - so o banner visivel fica na ordem do Tab (os outros sao inert).
 *
 * @param {Array<{id:any, image:string, alt:string, href:string}>} slides
 */
export default function HeroCarousel({ slides }) {
  const [atual, setAtual] = useState(0);
  const [pausadoPeloCliente] = useState(() => prefereMenosMovimento());
  const [emPausaTemporaria, setEmPausaTemporaria] = useState(false);
  const [abaOculta, setAbaOculta] = useState(false);
  const raizRef = useRef(null);
  const id = useId();
  const total = slides.length;

  const ir = (indice) => setAtual(((indice % total) + total) % total);
  const proximo = () => ir(atual + 1);
  const anterior = () => ir(atual - 1);
  const swipe = useSwipe({ onSwipeLeft: proximo, onSwipeRight: anterior });

  // Lista mudou de tamanho: mantem o indice valido.
  useEffect(() => { if (atual >= total) setAtual(0); }, [atual, total]);

  useEffect(() => {
    const aoMudar = () => setAbaOculta(document.hidden);
    document.addEventListener('visibilitychange', aoMudar);
    return () => document.removeEventListener('visibilitychange', aoMudar);
  }, []);

  const rodando = total > 1 && !pausadoPeloCliente && !emPausaTemporaria && !abaOculta;
  useEffect(() => {
    if (!rodando) return undefined;
    const t = setTimeout(() => setAtual((i) => (i + 1) % total), INTERVALO_MS);
    return () => clearTimeout(t);
  }, [rodando, atual, total]);

  if (total === 0) return null;

  return (
    <section
      ref={raizRef}
      className="hero-carousel"
      aria-roledescription="carrossel"
      aria-label="Destaques da loja"
      onMouseEnter={() => setEmPausaTemporaria(true)}
      onMouseLeave={() => setEmPausaTemporaria(false)}
      onFocus={() => setEmPausaTemporaria(true)}
      onBlur={(e) => { if (!raizRef.current?.contains(e.relatedTarget)) setEmPausaTemporaria(false); }}
    >
      <div className="hero-carousel-viewport" {...(total > 1 ? swipe : {})}>
        <div className="hero-carousel-track" style={{ transform: `translateX(-${atual * 100}%)` }}>
          {slides.map((s, i) => (
            <div
              key={s.id ?? i}
              className="hero-carousel-slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${total}`}
              inert={i !== atual}
              id={`${id}-slide-${i}`}
            >
              <a href={s.href}>
                <img
                  src={getOptimizedImageUrl(s.image, { width: 1600 })}
                  alt={s.alt}
                  className="hero-carousel-img"
                  sizes={getResponsiveSizes('hero-banner')}
                  srcSet={getSrcSet(s.image, [768, 1200, 1600, 2400])}
                  width="1600"
                  height="350"
                  // O primeiro banner e o maior elemento da primeira dobra
                  // (LCP): carrega antes de tudo.
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'low'}
                  decoding="async"
                />
              </a>
            </div>
          ))}
        </div>
      </div>

      {total > 1 && (
        <>
          <button type="button" className="hero-carousel-arrow is-prev" onClick={anterior} aria-label="Banner anterior">
            <CaretLeft weight="bold" aria-hidden="true" />
          </button>
          <button type="button" className="hero-carousel-arrow is-next" onClick={proximo} aria-label="Próximo banner">
            <CaretRight weight="bold" aria-hidden="true" />
          </button>
        </>
      )}
    </section>
  );
}
