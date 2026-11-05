import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminLayout from './AdminLayout';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));
vi.mock('../utils/useAvisoPedidoPago', () => ({ default: vi.fn(), atualizarTitulo: vi.fn(), marcarPedidosComoVistos: vi.fn() }));

const abrir = (rota = '/admin/orders') => render(
  <MemoryRouter initialEntries={[rota]}><AdminLayout title="Pedidos"><p>conteúdo</p></AdminLayout></MemoryRouter>,
);

const tela = (largura) => {
  window.innerWidth = largura;
  window.matchMedia = vi.fn().mockImplementation(() => ({ matches: largura <= 768, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
};

describe('AdminLayout', () => {
  beforeEach(() => tela(1366));

  it('agrupa os 15 itens em Vendas, Catálogo, Loja e Sistema', () => {
    abrir();
    ['Vendas', 'Catálogo', 'Loja', 'Sistema'].forEach((g) => expect(screen.getByRole('group', { name: g })).toBeInTheDocument());
    expect(within(screen.getByRole('navigation', { name: 'Menu do painel' })).getAllByRole('link')).toHaveLength(15);
  });

  it('marca o item ativo com aria-current', () => {
    abrir();
    expect(screen.getByRole('link', { name: 'Pedidos' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Produtos' })).not.toHaveAttribute('aria-current');
  });

  it('mantém o nome acessível dos itens com o menu recolhido', () => {
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Retrair menu' }));
    expect(screen.getByRole('link', { name: 'Pedidos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Expandir menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('fecha a gaveta com Esc, devolve o foco e libera o conteúdo', async () => {
    tela(390);
    abrir();
    const botao = screen.getByRole('button', { name: 'Abrir menu' });
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(botao);
    expect(botao).toHaveAttribute('aria-expanded', 'true');
    expect(document.querySelector('.admin-main')).toHaveAttribute('inert');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    expect(document.querySelector('.admin-main')).not.toHaveAttribute('inert');
    await waitFor(() => expect(botao).toHaveFocus());
  });

  it('na gaveta mostra os nomes mesmo se o menu estava recolhido', () => {
    tela(390);
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(within(screen.getByRole('navigation', { name: 'Menu do painel' })).getByText('Pedidos')).toBeInTheDocument();
  });
});
