import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Botao from './Botao';
import { Input } from './Campo';
import { Checkbox } from './Escolha';
import Janela from './Janela';
import Confirmacao from './Confirmacao';
import { Pagination } from './Paginacao';
import Toaster from '../ui/Toaster';
import { confirmar } from '../ui/feedback';

function Exemplo({ aoFechar = () => {}, ...resto }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberta(true)}>Abrir</button>
      <Janela open={aberta} onClose={() => { setAberta(false); aoFechar(); }} title="Editar" footer={<Botao>Salvar</Botao>} {...resto}>
        <Input label="Nome" />
      </Janela>
    </>
  );
}

const abrir = () => {
  const gatilho = screen.getByRole('button', { name: 'Abrir' });
  gatilho.focus();
  fireEvent.click(gatilho);
  return gatilho;
};

describe('Janela', () => {
  it('é modal com nome e cala os atalhos do admin por aria-modal', () => {
    render(<Exemplo />);
    abrir();
    const janela = screen.getByRole('dialog', { name: 'Editar' });
    expect(janela).toHaveAttribute('aria-modal', 'true');
    expect(document.querySelector('[aria-modal="true"]')).toBe(janela);
  });

  it('fecha com Esc e devolve o foco a quem abriu', async () => {
    const aoFechar = vi.fn();
    render(<Exemplo aoFechar={aoFechar} />);
    const gatilho = abrir();
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    expect(aoFechar).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(gatilho).toHaveFocus());
  });

  it('o botão Fechar fecha', () => {
    const aoFechar = vi.fn();
    render(<Exemplo aoFechar={aoFechar} />);
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it('o leitor de tela continua ouvindo os avisos com a janela aberta', () => {
    render(<><Toaster /><Exemplo /></>);
    abrir();
    expect(screen.getByText('Abrir').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(document.querySelector('.ui-toaster').closest('[aria-hidden="true"]')).toBeNull();
  });

  // O Radix só passa a ouvir cliques fora depois de um tique: sem esperar, os
  // testes abaixo passariam sem exercitar nada.
  const cliqueForaLigado = () => act(() => new Promise((r) => { setTimeout(r, 10); }));

  it('um aviso na tela não fecha a janela; só o fundo fecha', async () => {
    const aoFechar = vi.fn();
    render(<><Toaster /><Exemplo aoFechar={aoFechar} /></>);
    abrir();
    await cliqueForaLigado();
    fireEvent.pointerDown(document.querySelector('.ui-toaster'));
    expect(aoFechar).not.toHaveBeenCalled();
    fireEvent.pointerDown(document.querySelector('[data-slot="dialog-overlay"]'));
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it('closeOnBackdrop falso mantém a janela aberta ao clicar no fundo', async () => {
    const aoFechar = vi.fn();
    render(<Exemplo aoFechar={aoFechar} closeOnBackdrop={false} />);
    abrir();
    await cliqueForaLigado();
    fireEvent.pointerDown(document.querySelector('[data-slot="dialog-overlay"]'));
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it('o rótulo continua ligado ao campo dentro da janela', () => {
    render(<Exemplo />);
    abrir();
    expect(screen.getByLabelText('Nome')).toHaveAttribute('data-slot', 'input');
  });
});

describe('Confirmacao', () => {
  it('resolve com a resposta e começa em Cancelar', async () => {
    render(<Confirmacao />);
    let resposta;
    act(() => { confirmar({ title: 'Excluir o cupom X?', message: 'Não dá para desfazer.', confirmLabel: 'Excluir', danger: true }).then((v) => { resposta = v; }); });
    const janela = await screen.findByRole('alertdialog', { name: 'Excluir o cupom X?' });
    expect(janela).toHaveAttribute('aria-modal', 'true');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus());
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(resposta).toBe(true));
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('Esc cancela', async () => {
    render(<Confirmacao />);
    let resposta;
    act(() => { confirmar({ title: 'Sair?', message: 'Sem volta.' }).then((v) => { resposta = v; }); });
    await screen.findByRole('alertdialog');
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    await waitFor(() => expect(resposta).toBe(false));
  });

  it('clicar no fundo cancela, como na confirmação da loja', async () => {
    render(<Confirmacao />);
    let resposta;
    act(() => { confirmar({ title: 'Sair?', message: 'Sem volta.' }).then((v) => { resposta = v; }); });
    await screen.findByRole('alertdialog');
    fireEvent.click(document.querySelector('[data-slot="alert-dialog-overlay"]'));
    await waitFor(() => expect(resposta).toBe(false));
  });
});

describe('peças da tela', () => {
  it('Botao carregando bloqueia o clique, sem mudar o nome', () => {
    const clique = vi.fn();
    render(<Botao loading onClick={clique}>Salvar</Botao>);
    const botao = screen.getByRole('button', { name: 'Salvar' });
    expect(botao).toBeDisabled();
    expect(botao).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(botao);
    expect(clique).not.toHaveBeenCalled();
  });

  it('Botao é type=button por padrão, para não enviar formulário sem querer', () => {
    render(<Botao>Cancelar</Botao>);
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveAttribute('type', 'button');
  });

  it('Input liga erro e dica ao controle', () => {
    render(<Input label="Preço" hint="Em reais" error="Informe o preço." required />);
    const campo = screen.getByLabelText(/Preço/);
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toBeRequired();
    expect(screen.getByRole('alert')).toHaveTextContent('Informe o preço.');
    expect(campo.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    expect(screen.queryByText('Em reais')).toBeNull();
  });

  it('Checkbox entrega e.target.checked, como o input nativo', () => {
    const mudou = vi.fn();
    render(<Checkbox label="Aparece na loja" checked={false} onChange={mudou} />);
    fireEvent.click(screen.getByText('Aparece na loja'));
    expect(mudou.mock.calls[0][0].target.checked).toBe(true);
  });

  it('Paginação marca a atual, avisa a escolhida e some com uma página só', () => {
    const mudou = vi.fn();
    const { rerender, container } = render(<Pagination page={1} totalPages={3} onChange={mudou} />);
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
    expect(mudou).toHaveBeenCalledWith(2);
    fireEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
    expect(mudou).toHaveBeenLastCalledWith(2);
    rerender(<Pagination page={1} totalPages={1} onChange={mudou} />);
    expect(container.firstChild).toBeNull();
  });
});
