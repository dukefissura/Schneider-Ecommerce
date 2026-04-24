import { useState } from 'react';

const ImagePlaceholder = ({ width = 60, height = 60 }) => `
  <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${width}" height="${height}" fill="#e0e0e0"/>
    <rect x="${width * 0.2}" y="${height * 0.15}" width="${width * 0.6}" height="${height * 0.5}" fill="#9e9e9e"/>
    <circle cx="${width * 0.7}" cy="${height * 0.25}" r="${width * 0.1}" fill="#9e9e9e"/>
    <line x1="${width * 0.15}" y1="${height * 0.85}" x2="${width * 0.85}" y2="${height * 0.85}" stroke="#9e9e9e" stroke-width="2"/>
  </svg>
`;

export default function ImageWithFallback({ 
  src, 
  alt, 
  width = 60, 
  height = 60, 
  className = '' 
}) {
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const placeholderDataUrl = `data:image/svg+xml;base64,${btoa(ImagePlaceholder({ width, height }))}`;

  return (
    <img
      src={error || !src ? placeholderDataUrl : src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      onError={() => setError(true)}
      onLoad={() => setLoading(false)}
      style={{
        opacity: loading ? 0.6 : 1,
        transition: 'opacity 0.3s',
        maxWidth: '100%',
        maxHeight: '100%',
        objectFit: 'contain',
        width: 'auto',
        height: 'auto'
      }}
    />
  );
}
