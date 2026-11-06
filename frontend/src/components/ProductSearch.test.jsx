import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import ProductSearch from './ProductSearch';
import { destacarTermo } from '../utils/useProductSearch';
import api from '../services/api';

vi.mock('../services/api', () => ({ default: { get: vi.fn() } }));
vi.mock('../context/StoreSettingsContext', () => ({ useStoreSettings: () => ({ settings: {} }) }));

function Local() {
  const l = useLocation();
  return <output data-testid="local">{l.pathname + l.search}</output>;
}

const montar = () => render(
  <MemoryRouter>
    <ProductSearch />
    <Routes><Route path="*" element={<Local />} /></Routes>
  </MemoryRouter>,
);

beforeEach(() => vi.clearAllMocks());

describe('destacarTermo', () => {
  it('destaca ignorando acento e caixa, mantendo o texto original', () => {
    expect(destacarTermo('Registro Hidráulico 3/4', 'hidraul')).toEqual([
      { texto: 'Registro ', destaque: false },
      { texto: 'Hidrául', destaque: true },
      { texto: 'ico 3/4', destaque: false },
    ]);
  });

  it('sem termo devolve o texto inteiro', () => {
    expect(destacarTermo('Broca', '')).toEqual([{ texto: 'Broca', destaque: false }]);
  });
});

describe('ProductSearch', () => {
  it('mostra sugestões e abre o produto escolhido pelo teclado', async () => {
    api.get.mockResolvedValue({ data: { total: 12, data: [
      { id: 5, name: 'Torneira Gourmet', price: 129.9, image: null },
      { id: 6, name: 'Torneira Elétrica', price: 199.9, image: null },
    ] } });
    montar();
    const campo = screen.getByRole('combobox');

    fireEvent.change(campo, { target: { value: 'torn' } });
    await screen.findByText('Ver todos os 12 resultados para “torn”');
    expect(api.get).toHaveBeenCalledWith('/products/suggest', expect.objectContaining({ params: { q: 'torn' } }));

    fireEvent.keyDown(campo, { key: 'ArrowDown' });
    fireEvent.keyDown(campo, { key: 'ArrowDown' });
    expect(campo).toHaveAttribute('aria-activedescendant');
    fireEvent.keyDown(campo, { key: 'Enter' });

    expect(screen.getByTestId('local')).toHaveTextContent('/produto/torneira-eletrica-6');
  });

  it('Enter sem opção destacada busca o texto inteiro', async () => {
    api.get.mockResolvedValue({ data: { total: 0, data: [] } });
    montar();
    const campo = screen.getByRole('combobox');
    fireEvent.change(campo, { target: { value: 'cimento cola' } });
    fireEvent.submit(campo.closest('form'));
    expect(screen.getByTestId('local')).toHaveTextContent('/products?search=cimento%20cola');
  });

  it('busca sem resultado oferece o WhatsApp', async () => {
    api.get.mockResolvedValue({ data: { total: 0, data: [] } });
    montar();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'xyzw' } });
    await waitFor(() => expect(screen.getByText(/Nenhum produto com/)).toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'pergunte no WhatsApp' })).toHaveAttribute('href', expect.stringContaining('wa.me'));
  });

  it('Esc fecha a lista e, com ela fechada, limpa o campo', async () => {
    api.get.mockResolvedValue({ data: { total: 1, data: [{ id: 1, name: 'Broca', price: 10 }] } });
    montar();
    const campo = screen.getByRole('combobox');
    fireEvent.change(campo, { target: { value: 'bro' } });
    await screen.findByRole('listbox');

    fireEvent.keyDown(campo, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    fireEvent.keyDown(campo, { key: 'Escape' });
    expect(campo).toHaveValue('');
  });

  it('não chama a API com menos de 2 letras', async () => {
    montar();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 't' } });
    await new Promise((r) => setTimeout(r, 300));
    expect(api.get).not.toHaveBeenCalled();
  });
});
