import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import useAddToCart from './useAddToCart';
import { toast } from '../components/ui/feedback';

const addToCart = vi.fn();
vi.mock('../context/CartContext', () => ({ useCart: () => ({ addToCart }) }));
vi.mock('../components/ui/feedback', () => {
  const t = vi.fn();
  t.success = vi.fn();
  t.warning = vi.fn();
  return { toast: t };
});

const montar = () => renderHook(() => useAddToCart(), { wrapper: MemoryRouter }).result.current;
const torneira = { id: 1, name: 'Torneira' };

beforeEach(() => vi.clearAllMocks());

describe('useAddToCart', () => {
  it('confirma com "Ver carrinho" quando entra tudo', () => {
    addToCart.mockReturnValue(2);
    expect(montar()(torneira, 2)).toBe(2);
    expect(toast.success).toHaveBeenCalledWith('2x Torneira no carrinho.', expect.objectContaining({
      action: expect.objectContaining({ label: 'Ver carrinho' }),
    }));
  });

  it('diz quantas entraram quando o estoque limita', () => {
    addToCart.mockReturnValue(1);
    montar()(torneira, 3);
    expect(toast.success.mock.calls[0][0]).toBe('Só havia 1 em estoque: 1x Torneira no carrinho.');
  });

  it('não finge que adicionou quando o estoque já está todo no carrinho', () => {
    addToCart.mockReturnValue(0);
    expect(montar()(torneira, 1)).toBe(0);
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.warning).toHaveBeenCalledWith('Você já tem no carrinho todo o estoque de Torneira.', expect.anything());
  });
});
