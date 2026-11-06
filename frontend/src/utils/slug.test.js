import { describe, it, expect } from 'vitest';
import { caminhoDoProduto, idDoSlug, slugify } from './slug';

// Mesmos casos de backend/src/utils/__tests__/slug.test.js: os dois lados
// precisam gerar o mesmo endereço, senão o servidor redireciona todo clique.
describe('slug do produto', () => {
  it('igual ao do servidor', () => {
    expect(slugify('Torneira Gourmet Monocomando — Inox 1/2"')).toBe('torneira-gourmet-monocomando-inox-1-2');
    expect(caminhoDoProduto({ id: 7, name: 'Cimento CP-II 50kg' })).toBe('/produto/cimento-cp-ii-50kg-7');
    expect(caminhoDoProduto({ id: 8, name: '***' })).toBe('/produto/8');
  });

  it('id a partir do parâmetro da rota', () => {
    expect(idDoSlug('cimento-cp-ii-50kg-7')).toBe('7');
    expect(idDoSlug('7')).toBe('7');
    expect(idDoSlug('sem-id')).toBeNull();
  });
});
