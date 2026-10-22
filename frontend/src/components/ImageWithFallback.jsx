import { useState, useEffect, useRef } from 'react';
import { getLqipUrl } from '../utils/imageOptimization';
import './ImageWithFallback.css';

const ImagePlaceholder = ({ width = 60, height = 60 }) => `
  <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${width}" height="${height}" fill="#f0ece5"/>
    <rect x="${width * 0.2}" y="${height * 0.15}" width="${width * 0.6}" height="${height * 0.5}" fill="#ddd8d0"/>
    <circle cx="${width * 0.7}" cy="${height * 0.25}" r="${width * 0.1}" fill="#ddd8d0"/>
    <line x1="${width * 0.15}" y1="${height * 0.85}" x2="${width * 0.85}" y2="${height * 0.85}" stroke="#ddd8d0" stroke-width="2"/>
  </svg>
`;

export default function ImageWithFallback({ 
  src, 
  alt, 
  width = 60, 
  height = 60, 
  className = '',
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  sizes,
  srcSet,
  style,
  onLoad,
  onError,
}) {
  const placeholderDataUrl = `data:image/svg+xml;base64,${btoa(ImagePlaceholder({ width, height }))}`;
  const lqip = getLqipUrl(src);

  // 'lqip'    — mostrando LQIP blurred (apenas Cloudinary)
  // 'loading' — aguardando imagem sem LQIP (local/outra fonte)
  // 'full'    — imagem completa visível
  // 'error'   — falhou
  const initialPhase = src ? (lqip ? 'lqip' : 'loading') : 'error';
  const [phase, setPhase] = useState(initialPhase);
  const [displaySrc, setDisplaySrc] = useState(src ? (lqip || src) : placeholderDataUrl);

  const prevSrcRef = useRef(src);
  useEffect(() => {
    if (prevSrcRef.current === src) return;
    prevSrcRef.current = src;
    if (!src) {
      setDisplaySrc(placeholderDataUrl);
      setPhase('error');
      return;
    }
    const newLqip = getLqipUrl(src);
    setDisplaySrc(newLqip || src);
    setPhase(newLqip ? 'lqip' : 'loading');
  }, [src, placeholderDataUrl]);

  const handleLoad = (event) => {
    if (phase === 'lqip') {
      // LQIP carregou — troca para resolução completa
      setPhase('full');
      setDisplaySrc(src);
    } else {
      setPhase('full');
      if (onLoad) onLoad(event);
    }
  };

  const handleError = (event) => {
    setDisplaySrc(placeholderDataUrl);
    setPhase('error');
    if (onError) onError(event);
  };

  const isLoading = phase === 'lqip' || phase === 'loading';
  const isBlurred  = phase === 'lqip';

  return (
    <img
      src={displaySrc}
      alt={alt}
      width={width}
      height={height}
      // img-shimmer: exibe background animado enquanto carrega —
      // background-color em <img> é visível antes do decode da imagem
      className={`${className}${isLoading ? ' img-shimmer' : ''}`}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      sizes={sizes}
      // Durante o LQIP o src é a miniatura borrada; com srcset o navegador
      // ignoraria esse src e baixaria a foto grande de cara.
      srcSet={phase === 'lqip' || phase === 'error' ? undefined : srcSet}
      onLoad={handleLoad}
      onError={handleError}
      style={{
        // "scale()" não é uma função válida de filter (era ignorado pelo
        // navegador, invalidando o blur inteiro). transform cuida do zoom.
        filter: isBlurred ? 'blur(8px)' : 'none',
        transform: isBlurred ? 'scale(1.08)' : 'none',
        transition: 'filter 0.35s ease',
        maxWidth: '100%',
        maxHeight: '100%',
        // Mantém compatibilidade com navegadores/telas onde o CSS externo
        // (ProductCard.css) ainda não carregou — evita que a imagem quebre
        // o layout do card antes do stylesheet aplicar width/height:auto.
        width: 'auto',
        height: 'auto',
        objectFit: 'contain',
        ...style,
      }}
    />
  );
}
