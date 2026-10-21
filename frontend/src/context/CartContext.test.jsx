import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, act, waitFor } from '@testing-library/react';
import { AuthContext } from './AuthContext';
import { CartProvider, useCart } from './CartContext';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), put: vi.fn(), post: vi.fn() },
}));

const torneira = { id: 1, name: 'Torneira', price: 89.9, stock: 5 };
const broca = { id: 2, name: 'Broca', price: 10, stock: 100 };

// Expõe o contexto para o teste sem montar páginas inteiras.
let carrinho;
function Espiao() {
  carrinho = useCart();
  return null;
}

function montar(auth) {
  const ui = (valor) => (
    <AuthContext.Provider value={valor}>
      <CartProvider><Espiao /></CartProvider>
    </AuthContext.Provider>
  );
  const r = render(ui(auth));
  return { trocarAuth: (novo) => r.rerender(ui(novo)) };
}

const visitante = { user: null, loading: false };
const logado = { user: { id: 7 }, loading: false };

beforeEach(() => {
  vi.clearAllMocks();
  api.post.mockResolvedValue({ data: { items: [], unavailable: [] } });
  api.put.mockImplementation((url, body) => Promise.resolve({ data: { items: body.items, unavailable: [] } }));
});

describe('CartContext', () => {
  it('visitante consegue adicionar e o carrinho vai para o localStorage', async () => {
    montar(visitante);
    await waitFor(() => expect(carrinho).toBeDefined());

    let adicionados;
    act(() => { adicionados = carrinho.addToCart(torneira, 2); });

    expect(adicionados).toBe(2);
    expect(carrinho.getItemCount()).toBe(2);
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('cart_guest'))[0]).toMatchObject({ id: 1, quantity: 2 });
    });
  });

  it('avisa quando o estoque limita a quantidade', async () => {
    montar(visitante);
    await waitFor(() => expect(carrinho).toBeDefined());
    let adicionados;
    act(() => { carrinho.addToCart(torneira, 4); });
    act(() => { adicionados = carrinho.addToCart(torneira, 4); });
    expect(adicionados).toBe(1);
    expect(carrinho.getItemCount()).toBe(5);
  });

  it('ao logar soma o carrinho de visitante ao da conta e apaga o de visitante', async () => {
    api.get.mockResolvedValue({ data: { items: [{ ...torneira, quantity: 1 }], unavailable: [] } });
    const { trocarAuth } = montar(visitante);
    await waitFor(() => expect(carrinho).toBeDefined());
    act(() => { carrinho.addToCart(torneira, 2); carrinho.addToCart(broca, 1); });

    trocarAuth(logado);

    await waitFor(() => expect(api.put).toHaveBeenCalled());
    expect(api.put).toHaveBeenCalledWith('/cart', {
      items: [{ productId: 1, quantity: 3 }, { productId: 2, quantity: 1 }],
    });
    await waitFor(() => expect(localStorage.getItem('cart_guest')).toBeNull());
    expect(carrinho.getItemCount()).toBe(4);
  });

  it('se o servidor falhar no login, o carrinho de visitante não se perde', async () => {
    api.get.mockRejectedValue(new Error('offline'));
    const { trocarAuth } = montar(visitante);
    await waitFor(() => expect(carrinho).toBeDefined());
    act(() => { carrinho.addToCart(broca, 2); });
    await waitFor(() => expect(localStorage.getItem('cart_guest')).not.toBeNull());

    trocarAuth(logado);

    await waitFor(() => expect(carrinho.isSynced).toBe(true));
    expect(carrinho.getItemCount()).toBe(2);
    expect(localStorage.getItem('cart_guest')).not.toBeNull();
    expect(localStorage.getItem('cart_pending_7')).toBe('1');
  });

  it('ao sair, a tela volta para o carrinho de visitante (vazio)', async () => {
    api.get.mockResolvedValue({ data: { items: [{ ...broca, quantity: 3 }], unavailable: [] } });
    const { trocarAuth } = montar(logado);
    await waitFor(() => expect(carrinho.getItemCount()).toBe(3));

    trocarAuth(visitante);

    await waitFor(() => expect(carrinho.getItemCount()).toBe(0));
  });

  it('não decide nada enquanto a autenticação ainda carrega', async () => {
    montar({ user: null, loading: true });
    await waitFor(() => expect(carrinho).toBeDefined());
    expect(api.get).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });
});
