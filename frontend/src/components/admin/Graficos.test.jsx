import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarrasHorizontais, ColunasPorDia } from './Graficos';

const moeda = (v) => `R$ ${v}`;

describe('BarrasHorizontais', () => {
  it('mostra o total só quando recebe um', () => {
    const itens = [{ chave: 'a', nome: 'PIX', valor: 10 }];
    const { rerender } = render(<BarrasHorizontais itens={itens} formatarValor={moeda} />);
    expect(screen.queryByText('Total')).not.toBeInTheDocument();
    rerender(<BarrasHorizontais itens={itens} formatarValor={moeda} total={10} />);
    expect(screen.getByText('Total').closest('.gr-total')).toHaveTextContent('R$ 10');
  });

  it('não mostra total quando não há itens', () => {
    render(<BarrasHorizontais itens={[]} formatarValor={moeda} total={0} vazio="Nada." />);
    expect(screen.getByText('Nada.')).toBeInTheDocument();
    expect(screen.queryByText('Total')).not.toBeInTheDocument();
  });
});

describe('ColunasPorDia', () => {
  it('a tabela equivalente tem o valor de cada dia', () => {
    const dados = [{ dia: '2026-11-01', valor: 10, pedidos: 1 }, { dia: '2026-11-02', valor: 20, pedidos: 2 }];
    render(<ColunasPorDia dados={dados} formatarValor={moeda} rotulo="Vendas" />);
    expect(screen.getByText('R$ 10')).toBeInTheDocument();
    expect(screen.getByText('R$ 20')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Vendas/ })).toHaveAttribute('tabindex', '0');
  });

  it('o eixo escreve o valor exato da marca do meio', () => {
    render(<ColunasPorDia dados={[{ dia: '2026-11-01', valor: 2500, pedidos: 1 }]} formatarValor={moeda} rotulo="Vendas" />);
    expect(screen.getByText('1,25 mil')).toBeInTheDocument();
  });
});
