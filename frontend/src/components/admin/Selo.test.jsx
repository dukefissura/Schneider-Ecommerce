import { fireEvent, render, screen } from '@testing-library/react';
import { Clock } from '@phosphor-icons/react';
import { describe, expect, it, vi } from 'vitest';
import Selo, { SeletorComSelo } from './Selo';

describe('Selo', () => {
  it('mostra texto e ícone escondido do leitor de tela', () => {
    const { container } = render(<Selo tone="warning" Icone={Clock}>Pendente</Selo>);
    expect(screen.getByText('Pendente')).toHaveAttribute('data-tone', 'warning');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('o seletor continua um select nativo editável', () => {
    const aoMudar = vi.fn();
    render(
      <SeletorComSelo tone="info" Icone={Clock} aria-label="Situação" value="a" onChange={aoMudar}>
        <option value="a">A</option><option value="b">B</option>
      </SeletorComSelo>,
    );
    fireEvent.change(screen.getByLabelText('Situação'), { target: { value: 'b' } });
    expect(aoMudar).toHaveBeenCalledOnce();
  });

  it('o seletor bloqueado continua bloqueado', () => {
    render(
      <SeletorComSelo tone="danger" aria-label="Situação" value="a" onChange={() => {}} disabled>
        <option value="a">A</option>
      </SeletorComSelo>,
    );
    expect(screen.getByLabelText('Situação')).toBeDisabled();
  });
});
