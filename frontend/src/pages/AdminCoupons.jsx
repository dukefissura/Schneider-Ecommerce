import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import Button from '../components/admin/Botao';
import Modal from '../components/admin/Janela';
import { Input, Select } from '../components/admin/Campo';
import { Pagination } from '../components/admin/Paginacao';
import { toast, confirmar } from '../components/ui/feedback';
import { camposDoErro, mensagemDeErro } from '../utils/apiError';
import { formatarMoeda } from '../utils/format';
import './AdminCoupons.css';
import { Switch } from '@/components/shadcn/switch';
import { Toggle } from '@/components/shadcn/toggle';

const FILTROS = [
  { value: '', label: 'Todos' },
  { value: 'ativos', label: 'Valendo' },
  { value: 'inativos', label: 'Desativados' },
  { value: 'vencidos', label: 'Vencidos' },
];

// Datas do formulário são dias de Brasília: o início vale da 0h, o fim até
// 23h59. Mandar só "2026-10-31" virava 0h UTC — o cupom morria às 21h do dia 30.
const inicioDoDia = (d) => (d ? `${d}T00:00:00-03:00` : null);
const fimDoDia = (d) => (d ? `${d}T23:59:59-03:00` : null);
const diaLocal = (iso) => (iso ? new Date(new Date(iso).getTime() - 3 * 3600e3).toISOString().slice(0, 10) : '');

const hoje = () => diaLocal(new Date().toISOString());

const VAZIO = { code: '', description: '', discountType: 'percentage', discountValue: '', minOrderValue: '', maxUses: '', validFrom: '', validUntil: '' };

function FormCupom({ cupom, onFechar, onSalvo }) {
  const editando = Boolean(cupom?.id);
  const [form, setForm] = useState(() => (editando ? {
    code: cupom.code,
    description: cupom.description || '',
    discountType: cupom.discountType,
    discountValue: String(cupom.discountValue ?? ''),
    minOrderValue: Number(cupom.minOrderValue) > 0 ? String(cupom.minOrderValue) : '',
    maxUses: cupom.maxUses ? String(cupom.maxUses) : '',
    validFrom: diaLocal(cupom.validFrom),
    validUntil: diaLocal(cupom.validUntil),
  } : { ...VAZIO, validFrom: hoje() }));
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const mudar = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErros((x) => ({ ...x, [k]: undefined })); };

  const salvar = async (ev) => {
    ev.preventDefault();
    const e = {};
    const valor = Number(String(form.discountValue).replace(',', '.'));
    if (!/^[A-Z0-9_-]{3,30}$/i.test(form.code.trim())) e.code = 'De 3 a 30 letras, números, - ou _.';
    if (!Number.isFinite(valor) || valor <= 0) e.discountValue = 'Informe um desconto maior que zero.';
    else if (form.discountType === 'percentage' && valor > 100) e.discountValue = 'Percentual de no máximo 100%.';
    if (!form.validFrom) e.validFrom = 'Informe o início.';
    if (!form.validUntil) e.validUntil = 'Informe o fim.';
    else if (form.validFrom && form.validUntil < form.validFrom) e.validUntil = 'O fim precisa ser no início ou depois.';
    setErros(e);
    if (Object.keys(e).length) return;

    setSalvando(true);
    const corpo = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim() || null,
      discountType: form.discountType,
      discountValue: valor,
      minOrderValue: form.minOrderValue ? Number(String(form.minOrderValue).replace(',', '.')) : 0,
      maxUses: form.maxUses ? parseInt(form.maxUses, 10) : null,
      validFrom: inicioDoDia(form.validFrom),
      validUntil: fimDoDia(form.validUntil),
    };
    try {
      if (editando) await api.put(`/coupons/${cupom.id}`, corpo);
      else await api.post('/coupons', corpo);
      toast.success(editando ? `Cupom ${corpo.code} atualizado.` : `Cupom ${corpo.code} criado.`);
      onSalvo();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar o cupom.'));
      setErros(camposDoErro(err));
      setSalvando(false);
    }
  };

  return (
    <Modal
      open
      onClose={onFechar}
      size="md"
      title={editando ? `Editar cupom ${cupom.code}` : 'Novo cupom'}
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar}>Cancelar</Button>
          <Button type="submit" form="form-cupom" loading={salvando}>{editando ? 'Salvar' : 'Criar cupom'}</Button>
        </>
      )}
    >
      <form id="form-cupom" className="ac-form" onSubmit={salvar} noValidate>
        <Input label="Código" value={form.code} onChange={mudar('code')} error={erros.code} className="ac-codigo" autoCapitalize="characters" required />
        <Input label="Descrição interna" optional value={form.description} onChange={mudar('description')} hint="Só a loja vê." />
        <div className="ac-grid">
          <Select label="Tipo" value={form.discountType} onChange={mudar('discountType')} options={[{ value: 'percentage', label: 'Percentual (%)' }, { value: 'fixed', label: 'Valor fixo (R$)' }]} />
          <Input label={form.discountType === 'fixed' ? 'Desconto (R$)' : 'Desconto (%)'} type="number" step="0.01" min="0" inputMode="decimal" value={form.discountValue} onChange={mudar('discountValue')} error={erros.discountValue} required />
          <Input label="Pedido mínimo (R$)" optional type="number" step="0.01" min="0" inputMode="decimal" value={form.minOrderValue} onChange={mudar('minOrderValue')} hint="Conta só os produtos, antes do frete." />
          <Input label="Limite de usos" optional type="number" step="1" min="1" inputMode="numeric" value={form.maxUses} onChange={mudar('maxUses')} hint="Vazio = sem limite." />
          <Input label="Vale a partir de" type="date" value={form.validFrom} onChange={mudar('validFrom')} error={erros.validFrom} required />
          <Input label="Vale até (inclusive)" type="date" value={form.validUntil} onChange={mudar('validUntil')} error={erros.validUntil} required />
        </div>
      </form>
    </Modal>
  );
}

export default function AdminCoupons() {
  const [params, setParams] = useSearchParams();
  const filtro = FILTROS.some((f) => f.value === params.get('situacao')) ? params.get('situacao') : '';
  const pagina = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const [dados, setDados] = useState({ carregando: true, lista: [], paginas: 1, total: 0 });
  const [editando, setEditando] = useState(null);

  const carregar = useCallback(async () => {
    setDados((d) => ({ ...d, carregando: true }));
    try {
      const { data } = await api.get('/coupons', { params: { situacao: filtro || undefined, page: pagina } });
      setDados({ carregando: false, lista: data.data || [], paginas: data.pages || 1, total: data.total || 0 });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar os cupons.'));
      setDados((d) => ({ ...d, carregando: false }));
    }
  }, [filtro, pagina]);

  useEffect(() => { carregar(); }, [carregar]);

  const mudar = (m) => setParams((a) => {
    const p = new URLSearchParams(a);
    Object.entries(m).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!('page' in m)) p.delete('page');
    return p;
  }, { replace: true });

  const alternar = async (c) => {
    try {
      await api.put(`/coupons/${c.id}`, { isActive: !c.isActive });
      toast.success(c.isActive ? `Cupom ${c.code} desativado.` : `Cupom ${c.code} ativado.`);
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar o cupom.'));
    }
  };

  const excluir = async (c) => {
    const ok = await confirmar({
      title: `Excluir o cupom ${c.code}?`,
      message: `${c.currentUses ? `Ele já foi usado ${c.currentUses} ${c.currentUses === 1 ? 'vez' : 'vezes'}; os pedidos não mudam. ` : ''}Quem ainda não usou não vai conseguir mais. Não dá para desfazer — para pausar, desative.`,
      confirmLabel: 'Excluir cupom',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/coupons/${c.id}`);
      toast.success(`Cupom ${c.code} excluído.`);
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir o cupom.'));
    }
  };

  const agora = new Date();
  const colunas = [
    { key: 'code', label: 'Código', render: (c) => <span className="ac-cod">{c.code}{c.description && <small>{c.description}</small>}</span> },
    { key: 'desc', label: 'Desconto', render: (c) => (c.discountType === 'fixed' ? formatarMoeda(c.discountValue) : `${Number(c.discountValue).toLocaleString('pt-BR')}%`) },
    { key: 'min', label: 'Pedido mínimo', render: (c) => (Number(c.minOrderValue) > 0 ? formatarMoeda(c.minOrderValue) : '—') },
    { key: 'usos', label: 'Usos', align: 'right', render: (c) => `${c.currentUses || 0}${c.maxUses ? ` de ${c.maxUses}` : ''}` },
    {
      key: 'val', label: 'Validade', render: (c) => {
        const vencido = new Date(c.validUntil) < agora;
        return (
          <span className={vencido ? 'ac-vencido' : undefined}>
            {new Date(c.validFrom).toLocaleDateString('pt-BR')} a {new Date(c.validUntil).toLocaleDateString('pt-BR')}
            {vencido && <small> · vencido</small>}
          </span>
        );
      },
    },
    {
      key: 'ativo', label: 'Ativo', render: (c) => (
        <label className="adm-chave">
          <Switch checked={c.isActive} onCheckedChange={() => alternar(c)} aria-label={`Cupom ${c.code} ativo`} />
          <span aria-hidden="true">{c.isActive ? 'Sim' : 'Não'}</span>
        </label>
      ),
    },
    {
      key: 'acoes', label: '', render: (c) => (
        <span className="adm-acoes">
          <Button variant="ghost" size="icon" className="adm-icone" onClick={() => setEditando(c)} aria-label={`Editar cupom ${c.code}`}><PencilSimple size={18} aria-hidden="true" /></Button>
          <Button variant="ghost" size="icon" className="adm-icone adm-perigo" onClick={() => excluir(c)} aria-label={`Excluir cupom ${c.code}`}><Trash size={18} aria-hidden="true" /></Button>
        </span>
      ),
    },
  ];

  return (
    <AdminLayout title="Cupons de desconto">
      <section className="admin-section">
        <div className="ac-topo">
          <div className="adm-filtros" role="group" aria-label="Filtrar cupons">
            {FILTROS.map((f) => (
              <Toggle key={f.value || 'todos'} pressed={filtro === f.value} onPressedChange={() => mudar({ situacao: f.value })}>{f.label}</Toggle>
            ))}
          </div>
          <Button iconLeft={<Plus size={18} />} onClick={() => setEditando({})}>Novo cupom</Button>
        </div>
        <DataTable caption="Cupons" columns={colunas} rows={dados.lista} loading={dados.carregando} empty={filtro ? 'Nenhum cupom com esse filtro.' : 'Nenhum cupom cadastrado.'} />
        <div className="adm-rodape">
          {!(dados.carregando && dados.total === 0) && <span>{dados.total} {dados.total === 1 ? 'cupom' : 'cupons'}</span>}
          <Pagination page={pagina} totalPages={dados.paginas} onChange={(p) => mudar({ page: String(p) })} />
        </div>
      </section>
      {editando && <FormCupom cupom={editando.id ? editando : null} onFechar={() => setEditando(null)} onSalvo={() => { setEditando(null); carregar(); }} />}
    </AdminLayout>
  );
}
