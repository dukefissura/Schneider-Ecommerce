export function getOptimizedImageUrl(url, { width, quality = 'auto', format = 'auto' } = {}) {
  if (!url || typeof url !== 'string') return url;

  // Only rewrite Cloudinary URLs.
  if (!/res\.cloudinary\.com/i.test(url) || !/\/upload\//i.test(url)) {
    return url;
  }

  const transforms = [`f_${format}`, `q_${quality}`, 'c_limit'];
  if (width && Number.isFinite(Number(width))) {
    transforms.push(`w_${Math.max(1, Math.round(Number(width)))}`);
  }

  return url.replace('/upload/', `/upload/${transforms.join(',')}/`);
}

export function getResponsiveSizes(type = 'default') {
  if (type === 'product-card') {
    return '(max-width: 480px) 45vw, (max-width: 1024px) 30vw, 220px';
  }
  if (type === 'hero-banner') {
    return '100vw';
  }
  if (type === 'thumb') {
    return '80px';
  }
  return '100vw';
}
