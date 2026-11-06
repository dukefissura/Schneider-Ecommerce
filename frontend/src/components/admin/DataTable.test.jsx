import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DataTable from './DataTable';

const colunas = [{ key: 'nome', label: 'Nome', sortable: true }, { key: 'preco', label: 'Preço', align: 'right' }];
const linhas = [{ id: 1, nome: 'Parafuso', preco: '4,00' }];

describe('DataTable', () => {
  it('mostra skeleton, sem spinner, no primeiro carregamento', () => {
    const { container } = render(<DataTable columns={colunas} rows={[]} loading caption="Teste" />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando');
    expect(container.querySelectorAll('.dt-esqueleto').length).toBeGreaterThan(0);
    expect(container.querySelector('.ui-spinner')).toBeNull();
  });

  it('mantém as linhas ao recarregar e grava data-label para o celular', () => {
    const { container } = render(<DataTable columns={colunas} rows={linhas} loading caption="Teste" />);
    expect(container.querySelector('.dt-esqueleto')).toBeNull();
    expect(screen.getByText('Parafuso')).toHaveAttribute('data-label', 'Nome');
  });

  it('mostra o estado vazio', () => {
    render(<DataTable columns={colunas} rows={[]} empty="Nada aqui." caption="Teste" />);
    expect(screen.getByText('Nada aqui.')).toBeInTheDocument();
  });

  it('avisa ordenação e seleção', () => {
    const aoOrdenar = vi.fn();
    const aoSelecionar = vi.fn();
    render(<DataTable columns={colunas} rows={linhas} sort={{ key: 'nome', dir: 'asc' }} onSort={aoOrdenar} selected={new Set()} onSelectionChange={aoSelecionar} rowLabel={(r) => r.nome} caption="Teste" />);
    fireEvent.click(screen.getByRole('button', { name: 'Nome' }));
    expect(aoOrdenar).toHaveBeenCalledWith({ key: 'nome', dir: 'desc' });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Parafuso' }));
    expect(aoSelecionar.mock.calls[0][0].has(1)).toBe(true);
  });

  it('marca "alguns selecionados" no cabeçalho, como o input nativo fazia', () => {
    const duas = [...linhas, { id: 2, nome: 'Broca', preco: '9,00' }];
    render(<DataTable columns={colunas} rows={duas} selected={new Set([1])} onSelectionChange={() => {}} caption="Teste" />);
    expect(screen.getByRole('checkbox', { name: 'Selecionar todos desta página' })).toHaveAttribute('aria-checked', 'mixed');
  });

  it('marcar todos com parte marcada completa a página, e com tudo marcado limpa', () => {
    const duas = [...linhas, { id: 2, nome: 'Broca', preco: '9,00' }];
    const aoSelecionar = vi.fn();
    const { rerender } = render(<DataTable columns={colunas} rows={duas} selected={new Set([1])} onSelectionChange={aoSelecionar} caption="Teste" />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar todos desta página' }));
    expect([...aoSelecionar.mock.calls[0][0]].sort()).toEqual([1, 2]);
    rerender(<DataTable columns={colunas} rows={duas} selected={new Set([1, 2])} onSelectionChange={aoSelecionar} caption="Teste" />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar todos desta página' }));
    expect(aoSelecionar.mock.calls[1][0].size).toBe(0);
  });
});
