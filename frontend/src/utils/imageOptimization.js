function isCloudinaryUrl(url) {
  return typeof url === 'string' && /res\.cloudinary\.com/i.test(url) && /\/upload\//i.test(url);
}

export function getOptimizedImageUrl(url, { width, quality = 'auto', format = 'auto', dpr = true } = {}) {
  if (!url || typeof url !== 'string') return url;
  if (!isCloudinaryUrl(url)) return url;

  const transforms = [`f_${format}`, `q_${quality}`, ...(dpr ? ['dpr_auto'] : []), 'c_limit'];
  if (width && Number.isFinite(Number(width))) {
    transforms.push(`w_${Math.max(1, Math.round(Number(width)))}`);
  }

  return url.replace('/upload/', `/upload/${transforms.join(',')}/`);
}

/**
 * Gera URL de placeholder de baixa qualidade (LQIP) para Cloudinary.
 * Retorna null para URLs não-Cloudinary.
 * A imagem LQIP é ~1-3 KB e carrega em milissegundos.
 */
export function getLqipUrl(url) {
  if (!isCloudinaryUrl(url)) return null;
  return url.replace('/upload/', '/upload/f_auto,q_5,w_30,e_blur:800/');
}

/**
 * `srcset` em larguras do Cloudinary. Sem ele, o `sizes` que os componentes
 * já passavam não fazia nada: o celular baixava a foto de 1600px do banner.
 * Sem `dpr_auto` aqui — o descritor `w` já leva a densidade da tela em conta,
 * e os dois juntos dobrariam a imagem. Fora do Cloudinary, devolve undefined.
 */
export function getSrcSet(url, larguras) {
  if (!isCloudinaryUrl(url)) return undefined;
  return larguras.map((w) => `${getOptimizedImageUrl(url, { width: w, dpr: false })} ${w}w`).join(', ');
}

export function getResponsiveSizes(type = 'default') {
  if (type === 'product-card') {
    return '(max-width: 480px) 45vw, (max-width: 1024px) 30vw, 220px';
  }
  if (type === 'hero-banner') {
    return '100vw';
  }
  if (type === 'product-main') {
    return '(max-width: 768px) 100vw, 50vw';
  }
  if (type === 'thumb') {
    return '80px';
  }
  return '100vw';
}
