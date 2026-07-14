import { useState, useEffect, useRef } from 'react';
import { getLqipUrl } from '../utils/imageOptimization';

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
  style,
  onLoad,
  onError,
}) {
  const placeholderDataUrl = `data:image/svg+xml;base64,${btoa(ImagePlaceholder({ width, height }))}`;
  const lqip = getLqipUrl(src);

  // 'lqip'    — mostrando placeholder de baixa qualidade (blurred)
  // 'loading' — sem lqip, aguardando imagem full
  // 'full'    — imagem completa carregada com sucesso
  // 'error'   — falhou, mostrando placeholder SVG
  const initialPhase = src ? (lqip ? 'lqip' : 'loading') : 'error';
  const [phase, setPhase] = useState(initialPhase);
  const [displaySrc, setDisplaySrc] = useState(src ? (lqip || src) : placeholderDataUrl);

  // Garante reset de estado quando a URL da imagem muda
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
  }, [src]);

  const handleLoad = (event) => {
    if (phase === 'lqip') {
      // LQIP carregou — troca para a imagem em resolução completa
      setPhase('full');
      setDisplaySrc(src);
    } else {
      // Imagem completa carregada
      setPhase('full');
      if (onLoad) onLoad(event);
    }
  };

  const handleError = (event) => {
    setDisplaySrc(placeholderDataUrl);
    setPhase('error');
    if (onError) onError(event);
  };

  const isBlurred = phase === 'lqip';
  const isInvisible = phase === 'loading'; // sem lqip: esconde até carregar

  return (
    <img
      src={displaySrc}
      alt={alt}
      width={width}
      height={height}
      className={className}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      sizes={sizes}
      onLoad={handleLoad}
      onError={handleError}
      style={{
        filter: isBlurred ? 'blur(8px) scale(1.08)' : 'none',
        opacity: isInvisible ? 0 : 1,
        transition: 'filter 0.35s ease, opacity 0.25s ease',
        maxWidth: '100%',
        maxHeight: '100%',
        objectFit: 'contain',
        ...style,
      }}
    />
  );
}
