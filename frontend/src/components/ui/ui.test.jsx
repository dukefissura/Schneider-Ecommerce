import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import Button from './Button';
import { Input } from './Field';
import { RadioGroup } from './Choice';
import Modal, { Drawer } from './Modal';
import Toaster from './Toaster';
import ConfirmHost from './ConfirmHost';
import QuantityStepper from './QuantityStepper';
import Rating from './Rating';
import { Pagination, paginasVisiveis } from './Navigation';
import { toast, confirmar } from './feedback';

describe('Button', () => {
  it('em carregamento fica ocupado, desabilitado e mantém o texto no layout', () => {
    const clique = vi.fn();
    render(<Button loading onClick={clique}>Salvar</Button>);
    const botao = screen.getByRole('button', { name: /Salvar/ });
    expect(botao).toHaveAttribute('aria-busy', 'true');
    expect(botao).toBeDisabled();
    fireEvent.click(botao);
    expect(clique).not.toHaveBeenCalled();
    expect(screen.getByText('Salvar')).toBeInTheDocument();
  });

  it('renderiza como link mantendo o visual', () => {
    render(<MemoryRouter><Button as="a" href="/x">Ir</Button></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Ir' })).toHaveClass('ui-btn');
  });
});

describe('Input', () => {
  it('associa rótulo e erro ao campo', () => {
    render(<Input label="E-mail" error="Informe um e-mail válido" />);
    const campo = screen.getByLabelText('E-mail');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription('Informe um e-mail válido');
  });

  it('a máscara de CEP formata e abre o teclado numérico', () => {
    function Campo() {
      const [v, setV] = useState('');
      return <Input label="CEP" mask="cep" value={v} onChange={(e) => setV(e.target.value)} />;
    }
    render(<Campo />);
    const campo = screen.getByLabelText('CEP');
    fireEvent.change(campo, { target: { value: '97500000' } });
    expect(campo).toHaveValue('97500-000');
    expect(campo).toHaveAttribute('inputmode', 'numeric');
    expect(campo).toHaveAttribute('autocomplete', 'postal-code');
  });
});

describe('RadioGroup', () => {
  it('agrupa as opções com a pergunta como legenda', () => {
    const mudar = vi.fn();
    render(<RadioGroup legend="Entrega" name="e" value="a" onChange={mudar}
      options={[{ value: 'a', label: 'Retirar' }, { value: 'b', label: 'Entregar' }]} />);
    expect(screen.getByRole('group', { name: 'Entrega' })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Entregar'));
    expect(mudar).toHaveBeenCalledWith('b');
  });
});

describe('Modal', () => {
  it('foca dentro, fecha com Esc e devolve o foco a quem abriu', async () => {
    function Tela() {
      const [aberto, setAberto] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setAberto(true)}>Abrir</button>
          <Modal open={aberto} onClose={() => setAberto(false)} title="Detalhes">
            <button type="button">Dentro</button>
          </Modal>
        </>
      );
    }
    render(<Tela />);
    const abrir = screen.getByRole('button', { name: 'Abrir' });
    abrir.focus();
    fireEvent.click(abrir);

    const dialogo = await screen.findByRole('dialog', { name: 'Detalhes' });
    expect(dialogo).toHaveAttribute('aria-modal', 'true');
    expect(dialogo.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(dialogo, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(document.activeElement).toBe(abrir);
    expect(document.body.style.overflow).toBe('');
  });
});

describe('confirmar + ConfirmHost', () => {
  it('resolve true ao confirmar e põe o foco em Cancelar se for destrutivo', async () => {
    render(<ConfirmHost />);
    let promessa;
    act(() => { promessa = confirmar({ title: 'Excluir o produto Torneira X?', danger: true, confirmLabel: 'Excluir' }); });

    const janela = await screen.findByRole('alertdialog', { name: 'Excluir o produto Torneira X?' });
    expect(document.activeElement).toHaveTextContent('Cancelar');
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    await expect(promessa).resolves.toBe(true);
    expect(janela).toBeDefined();
  });

  it('Esc cancela (resolve false)', async () => {
    render(<ConfirmHost />);
    let promessa;
    act(() => { promessa = confirmar({ title: 'Sair?' }); });
    const janela = await screen.findByRole('alertdialog');
    fireEvent.keyDown(janela, { key: 'Escape' });
    await expect(promessa).resolves.toBe(false);
  });
});

describe('Toaster', () => {
  it('mostra o aviso, executa a ação e some', async () => {
    const desfazer = vi.fn();
    render(<Toaster />);
    act(() => { toast.success('Item removido', { action: { label: 'Desfazer', onClick: desfazer } }); });
    expect(await screen.findByRole('status')).toHaveTextContent('Item removido');
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(desfazer).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText('Item removido')).not.toBeInTheDocument());
  });

  it('erro usa role=alert', async () => {
    render(<Toaster />);
    act(() => { toast.error('Não foi possível salvar'); });
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar');
  });
});

describe('QuantityStepper', () => {
  it('respeita o máximo e só confirma a digitação no blur', () => {
    const mudar = vi.fn();
    render(<QuantityStepper value={2} max={5} onChange={mudar} />);
    const campo = screen.getByRole('textbox', { name: 'Quantidade' });
    fireEvent.change(campo, { target: { value: '9' } });
    expect(mudar).not.toHaveBeenCalled();
    fireEvent.blur(campo);
    expect(mudar).toHaveBeenCalledWith(5);
  });
});

describe('Rating', () => {
  it('anuncia a nota por extenso', () => {
    render(<Rating value={4.5} count={12} />);
    expect(screen.getByRole('img', { name: '4,5 de 5 estrelas, 12 avaliações' })).toBeInTheDocument();
  });
});

describe('Pagination', () => {
  it('mostra vizinhas e reticências', () => {
    expect(paginasVisiveis(5, 10)).toEqual([1, '…', 4, 5, 6, '…', 10]);
    render(<Pagination page={1} totalPages={3} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('Drawer — gesto de fechar', () => {
  const toque = (y, x = 100) => ({ touches: [{ clientX: x, clientY: y }], changedTouches: [{ clientX: x, clientY: y }] });

  it('a gaveta de baixo fecha puxando o cabeçalho para baixo', () => {
    const onClose = vi.fn();
    render(<Drawer side="bottom" open onClose={onClose} title="Filtros">conteúdo</Drawer>);
    const cabecalho = screen.getByText('Filtros').closest('header');
    fireEvent.touchStart(cabecalho, toque(100));
    fireEvent.touchEnd(cabecalho, toque(130));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.touchStart(cabecalho, toque(100));
    fireEvent.touchEnd(cabecalho, toque(200));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a gaveta da direita fecha deslizando para a direita', () => {
    const onClose = vi.fn();
    render(<Drawer side="right" open onClose={onClose} title="Menu">conteúdo</Drawer>);
    const painel = screen.getByRole('dialog');
    fireEvent.touchStart(painel, toque(100, 50));
    fireEvent.touchMove(painel, toque(100, 150));
    fireEvent.touchEnd(painel, toque(100, 150));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
