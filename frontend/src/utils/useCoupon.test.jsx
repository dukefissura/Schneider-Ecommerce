import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import useCoupon from './useCoupon';
import api from '../services/api';

vi.mock('../services/api', () => ({ default: { post: vi.fn() } }));

const cupom = (discount) => ({ data: { coupon: { id: 7, code: 'OBRA10', discount } } });

beforeEach(() => vi.clearAllMocks());

describe('useCoupon', () => {
  it('valida mandando os itens, nunca um total calculado no navegador', async () => {
    api.post.mockResolvedValue(cupom(38.9));
    const { result } = renderHook(() => useCoupon([{ id: 3, quantity: 1, price: 0.01 }]));

    act(() => result.current.setCodigo('obra10'));
    await act(() => result.current.aplicar());

    expect(api.post).toHaveBeenCalledWith(
      '/coupons/validate',
      { code: 'OBRA10', items: [{ productId: 3, quantity: 1 }] },
      expect.anything(),
    );
    expect(result.current.desconto).toBe(38.9);
  });

  it('revalida quando o carrinho muda e tira o cupom que deixou de valer', async () => {
    api.post.mockResolvedValueOnce(cupom(38.9));
    const { result, rerender } = renderHook(({ itens }) => useCoupon(itens), {
      initialProps: { itens: [{ id: 3, quantity: 1 }] },
    });
    act(() => result.current.setCodigo('OBRA10'));
    await act(() => result.current.aplicar());

    api.post.mockRejectedValueOnce({ response: { data: { message: 'Este cupom vale para compras a partir de R$ 100,00.' } } });
    rerender({ itens: [{ id: 4, quantity: 1 }] });

    await waitFor(() => expect(result.current.aplicado).toBeNull());
    expect(result.current.desconto).toBe(0);
    expect(result.current.erro).toMatch(/R\$ 100,00/);
  });

  it('aplica sozinho o cupom que veio do carrinho', async () => {
    api.post.mockResolvedValue(cupom(10));
    const { result } = renderHook(() => useCoupon([{ id: 3, quantity: 1 }], 'OBRA10'));
    await waitFor(() => expect(result.current.aplicado?.code).toBe('OBRA10'));
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('visitante: guarda o código sem chamar o servidor (validação exige login)', async () => {
    const { result } = renderHook(() => useCoupon([{ id: 3, quantity: 1 }], '', { podeValidar: false }));
    act(() => result.current.setCodigo('obra10'));
    await act(() => result.current.aplicar());
    expect(api.post).not.toHaveBeenCalled();
    expect(result.current.pendente).toBe('OBRA10');
    expect(result.current.desconto).toBe(0);
  });
});
