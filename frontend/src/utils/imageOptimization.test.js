import { describe, it, expect } from 'vitest';
import { getLqipUrl, getOptimizedImageUrl, getSrcSet } from './imageOptimization';

const CLOUD = 'https://res.cloudinary.com/loja/image/upload/v1/produtos/torneira.jpg';

describe('imageOptimization', () => {
  it('Cloudinary ganha formato, qualidade e largura; outra origem fica igual', () => {
    expect(getOptimizedImageUrl(CLOUD, { width: 420 })).toBe('https://res.cloudinary.com/loja/image/upload/f_auto,q_auto,dpr_auto,c_limit,w_420/v1/produtos/torneira.jpg');
    expect(getOptimizedImageUrl('/images/placeholder.png', { width: 420 })).toBe('/images/placeholder.png');
    expect(getOptimizedImageUrl(null)).toBeNull();
  });

  it('srcset sem dpr_auto (o descritor w já cobre a densidade)', () => {
    const srcset = getSrcSet(CLOUD, [240, 480]);
    expect(srcset).toBe(
      'https://res.cloudinary.com/loja/image/upload/f_auto,q_auto,c_limit,w_240/v1/produtos/torneira.jpg 240w, '
      + 'https://res.cloudinary.com/loja/image/upload/f_auto,q_auto,c_limit,w_480/v1/produtos/torneira.jpg 480w',
    );
    expect(getSrcSet('/banners/banner1.png', [240])).toBeUndefined();
  });

  it('LQIP só para Cloudinary', () => {
    expect(getLqipUrl(CLOUD)).toContain('/upload/f_auto,q_5,w_30,e_blur:800/');
    expect(getLqipUrl('/x.png')).toBeNull();
  });
});
