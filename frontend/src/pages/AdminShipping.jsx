import { useCallback, useEffect, useState } from 'react';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import Button from '../components/admin/Botao';
import Modal from '../components/admin/Janela';
import { Input } from '../components/admin/Campo';
import { Checkbox } from '../components/admin/Escolha';
import { toast, confirmar } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import { formatarMoeda } from '../utils/format';
import { Switch } from '@/components/shadcn/switch';

/*
 * Só o que entra no valor cobrado: as opções de entrega (preço fixo por
 * pedido) e o limite de frete grátis — é o que OrderController.resolveShipping
 * e a cotação (ShippingService) usam. A tela antiga também editava "zonas por
 * CEP" e uma "taxa padrão" e dizia que "o sistema busca a primeira zona que
 * corresponde ao CEP do cliente": nada disso chegava ao pedido.
 */

const VAZIO = { name: '', estimatedDays: '', price: '', sortOrder: '0', isActive: true };

function FormMetodo({ metodo, onFechar, onSalvo }) {
  const editando = Boolean(metodo?.id);
  const [form, setForm] = useState(editando ? {
    name: metodo.name || '',
    estimatedDays: metodo.estimatedDays || metodo.description || '',
    price: metodo.price != null ? String(metodo.price) : '',
    sortOrder: String(metodo.sortOrder ?? 0),
    isActive: metodo.isActive !== false,
  } : VAZIO);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  const salvar = async (e) => {
    e.preventDefault();
    const preco = Number(String(form.price).replace(',', '.'));
    const novos = {};
    if (!form.name.trim()) novos.name = 'Informe o nome.';
    if (form.price === '' || !Number.isFinite(preco) || preco < 0) novos.price = 'Informe o preço (0 para grátis).';
    setErros(novos);
    if (Object.keys(novos).length) return;
    setSalvando(true);
    const corpo = { name: form.name.trim(), estimatedDays: form.estimatedDays.trim() || null, price: preco, sortOrder: parseInt(form.sortOrder, 10) || 0, isActive: form.isActive };
    try {
      if (editando) await api.put(`/shipping/methods/${metodo.id}`, corpo);
      else await api.post('/shipping/methods', corpo);
      toast.success(editando ? `“${corpo.name}” atualizada.` : `“${corpo.name}” criada.`);
      onSalvo();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar.'));
      setSalvando(false);
    }
  };

  return (
    <Modal
      open
      onClose={onFechar}
      size="sm"
      title={editando ? `Editar “${metodo.name}”` : 'Nova opção de entrega'}
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar}>Cancelar</Button>
          <Button type="submit" form="form-metodo" loading={salvando}>{editando ? 'Salvar' : 'Criar opção'}</Button>
        </>
      )}
    >
      <form id="form-metodo" className="adm-form" onSubmit={salvar} noValidate>
        <Input label="Nome" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} error={erros.name} placeholder="Entrega em Uruguaiana" required />
        <Input label="Prazo" optional value={form.estimatedDays} onChange={(e) => setForm((f) => ({ ...f, estimatedDays: e.target.value }))} placeholder="2 a 3 dias úteis" hint="Aparece para o cliente. Escreva só o prazo que a loja cumpre." />
        <Input label="Preço por pedido (R$)" type="number" step="0.01" min="0" inputMode="decimal" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} error={erros.price} hint="Valor fixo, cobrado uma vez por pedido." required />
        <Input label="Ordem na lista" type="number" step="1" inputMode="numeric" value={form.sortOrder} onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))} hint="Menor aparece primeiro." />
        <Checkbox label="Aparece no checkout" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
      </form>
    </Modal>
  );
}

export default function AdminShipping() {
  const [metodos, setMetodos] = useState({ carregando: true, lista: [] });
  const [limite, setLimite] = useState('');
  const [limiteSalvo, setLimiteSalvo] = useState('');
  const [salvandoLimite, setSalvandoLimite] = useState(false);
  const [editando, setEditando] = useState(null);

  const carregar = useCallback(async () => {
    setMetodos((m) => ({ ...m, carregando: true }));
    try {
      const [m, s] = await Promise.all([api.get('/shipping/methods/all'), api.get('/shipping/settings')]);
      setMetodos({ carregando: false, lista: Array.isArray(m.data) ? m.data : m.data?.data || [] });
      const valor = parseFloat(s.data?.free_shipping_threshold);
      const texto = Number.isFinite(valor) && valor > 0 ? String(valor) : '';
      setLimite(texto);
      setLimiteSalvo(texto);
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar o frete.'));
      setMetodos((m) => ({ ...m, carregando: false }));
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const salvarLimite = async (e) => {
    e.preventDefault();
    const valor = limite === '' ? 0 : Number(String(limite).replace(',', '.'));
    if (!Number.isFinite(valor) || valor < 0) { toast.error('Informe um valor válido ou deixe vazio.'); return; }
    setSalvandoLimite(true);
    try {
      await api.put('/shipping/settings', { free_shipping_threshold: valor });
      setLimiteSalvo(valor > 0 ? String(valor) : '');
      toast.success(valor > 0 ? `Frete grátis a partir de ${formatarMoeda(valor)} em produtos.` : 'Frete grátis desligado.');
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar.'));
    } finally {
      setSalvandoLimite(false);
    }
  };

  const alternar = async (m) => {
    try {
      await api.put(`/shipping/methods/${m.id}`, { isActive: !m.isActive });
      toast.success(m.isActive ? `“${m.name}” saiu do checkout.` : `“${m.name}” voltou ao checkout.`);
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar.'));
    }
  };

  const excluir = async (m) => {
    const ok = await confirmar({
      title: `Excluir a opção “${m.name}”?`,
      message: 'Ela some do checkout na hora. Pedidos já feitos não mudam. Para pausar, desligue em vez de excluir.',
      confirmLabel: 'Excluir opção',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/shipping/methods/${m.id}`);
      toast.success(`“${m.name}” excluída.`);
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir.'));
    }
  };

  const colunas = [
    { key: 'name', label: 'Opção', render: (m) => <span className="adm-pessoa"><strong>{m.name}</strong><small>{m.estimatedDays || m.description || 'sem prazo informado'}</small></span> },
    { key: 'price', label: 'Preço', align: 'right', render: (m) => (Number(m.price) > 0 ? formatarMoeda(m.price) : 'Grátis') },
    {
      key: 'ativo', label: 'No checkout', render: (m) => (
        <label className="adm-chave">
          <Switch checked={m.isActive} onCheckedChange={() => alternar(m)} aria-label={`${m.name} no checkout`} />
          <span aria-hidden="true">{m.isActive ? 'Sim' : 'Não'}</span>
        </label>
      ),
    },
    {
      key: 'acoes', label: '', render: (m) => (
        <span className="adm-acoes">
          <Button variant="ghost" size="icon" className="adm-icone" onClick={() => setEditando(m)} aria-label={`Editar ${m.name}`}><PencilSimple size={18} aria-hidden="true" /></Button>
          <Button variant="ghost" size="icon" className="adm-icone adm-perigo" onClick={() => excluir(m)} aria-label={`Excluir ${m.name}`}><Trash size={18} aria-hidden="true" /></Button>
        </span>
      ),
    },
  ];

  return (
    <AdminLayout title="Frete">
      <section className="admin-section" aria-labelledby="fr-opcoes">
        <div className="adm-barra">
          <h2 id="fr-opcoes" className="adm-titulo-secao adm-titulo-secao--solto">Opções de entrega</h2>
          <Button iconLeft={<Plus size={18} />} onClick={() => setEditando({})}>Nova opção</Button>
        </div>
        <p className="adm-nota">O cliente escolhe uma no checkout e paga o preço dela, uma vez por pedido. Retirada na loja aparece sempre, grátis.</p>
        <DataTable caption="Opções de entrega" columns={colunas} rows={metodos.lista} loading={metodos.carregando} empty="Nenhuma opção cadastrada: só a retirada na loja aparece no checkout." />
      </section>

      <section className="admin-section" aria-labelledby="fr-gratis">
        <h2 id="fr-gratis" className="adm-titulo-secao">Frete grátis</h2>
        <p className="adm-nota">
          {limiteSalvo
            ? `Ligado: pedidos com ${formatarMoeda(Number(limiteSalvo))} ou mais em produtos não pagam nenhuma opção de entrega.`
            : 'Desligado: todo pedido com entrega paga o preço da opção escolhida.'}
          {' '}A loja só mostra “frete grátis” ao cliente quando isto está ligado.
        </p>
        <form className="adm-barra" onSubmit={salvarLimite}>
          <Input
            label="Grátis a partir de (R$ em produtos)"
            optional
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            value={limite}
            onChange={(e) => setLimite(e.target.value)}
            hint="Vazio desliga. O cupom não conta para atingir o valor."
            className="adm-busca"
          />
          <Button type="submit" loading={salvandoLimite} disabled={limite === limiteSalvo}>Salvar</Button>
        </form>
      </section>

      {editando && <FormMetodo metodo={editando.id ? editando : null} onFechar={() => setEditando(null)} onSalvo={() => { setEditando(null); carregar(); }} />}
    </AdminLayout>
  );
}
