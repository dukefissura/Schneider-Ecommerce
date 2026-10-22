import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowClockwise, CheckCircle, WarningCircle, XCircle } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Field';
import { toast } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import { formatarMoeda } from '../utils/format';
import './AdminStock.css';

const FILTROS = [
  { value: '', label: 'Todos' },
  { value: 'repor', label: 'Para repor' },
  { value: 'out', label: 'Esgotados' },
];

const TIPOS = [
  { value: 'in', label: 'Entrada (soma ao estoque)' },
  { value: 'out', label: 'Saída (tira do estoque)' },
  { value: 'adjustment', label: 'Contagem (define o valor exato)' },
];
const ROTULO_TIPO = { in: 'Entrada', out: 'Saída', adjustment: 'Contagem' };

/** Situação com ícone e texto — nunca só a cor. */
function Situacao({ estoque, minimo }) {
  if (estoque <= 0) return <span className="as-sit is-zero"><XCircle size={16} aria-hidden="true" /> Esgotado</span>;
  if (estoque <= minimo) return <span className="as-sit is-baixo"><WarningCircle size={16} aria-hidden="true" /> Repor</span>;
  return <span className="as-sit is-ok"><CheckCircle size={16} aria-hidden="true" /> Normal</span>;
}

/** Mínimo editável na própria linha: salva ao sair do campo ou no Enter. */
function CampoMinimo({ produto, padrao, onSalvo }) {
  const [valor, setValor] = useState(produto.minStock ?? '');
  const salvar = async () => {
    const novo = valor === '' ? null : Number(valor);
    if (novo === (produto.minStock ?? null)) return;
    try {
      const { data } = await api.patch(`/stock/${produto.id}/min`, { minStock: novo });
      onSalvo({ ...produto, minStock: data.minStock });
      toast.success(`Mínimo de “${produto.name}”: ${data.minStock ?? `padrão (${padrao})`}.`);
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar o mínimo.'));
      setValor(produto.minStock ?? '');
    }
  };
  return (
    <input
      className="as-minimo"
      type="number"
      inputMode="numeric"
      min="0"
      value={valor}
      placeholder={String(padrao)}
      onChange={(e) => setValor(e.target.value)}
      onBlur={salvar}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      aria-label={`Estoque mínimo de ${produto.name} (vazio usa o padrão, ${padrao})`}
    />
  );
}

function AjustarEstoque({ produto, onFechar, onFeito }) {
  const [form, setForm] = useState({ type: 'in', quantity: '', reason: '' });
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const qtd = Number(form.quantity);
  const resultado = form.quantity === '' || !Number.isInteger(qtd) || qtd < 0
    ? null
    : form.type === 'in' ? produto.stock + qtd : form.type === 'out' ? Math.max(0, produto.stock - qtd) : qtd;

  const salvar = async (e) => {
    e.preventDefault();
    if (resultado === null) { setErro('Informe uma quantidade inteira, zero ou maior.'); return; }
    setSalvando(true);
    try {
      await api.post('/stock/adjust', { productId: produto.id, type: form.type, quantity: qtd, reason: form.reason });
      toast.success(`Estoque de “${produto.name}”: ${resultado} un.`);
      onFeito();
    } catch (err) {
      setErro(mensagemDeErro(err, 'Não foi possível ajustar o estoque.'));
      setSalvando(false);
    }
  };

  return (
    <Modal
      open
      onClose={onFechar}
      size="sm"
      title={`Ajustar estoque — ${produto.name}`}
      description={`Estoque atual: ${produto.stock} un.`}
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar}>Cancelar</Button>
          <Button type="submit" form="as-ajuste" loading={salvando}>Confirmar</Button>
        </>
      )}
    >
      <form id="as-ajuste" className="as-form" onSubmit={salvar} noValidate>
        <Select label="Tipo" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} options={TIPOS} />
        <Input
          label="Quantidade"
          type="number"
          inputMode="numeric"
          min="0"
          value={form.quantity}
          onChange={(e) => { setForm((f) => ({ ...f, quantity: e.target.value })); setErro(''); }}
          error={erro || undefined}
          hint={resultado !== null ? `Fica com ${resultado} un.` : undefined}
        />
        <Input label="Motivo" optional placeholder="Recebimento de mercadoria, inventário…" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} />
      </form>
    </Modal>
  );
}

export default function AdminStock() {
  const [params, setParams] = useSearchParams();
  const filtro = FILTROS.some((f) => f.value === params.get('filtro')) ? params.get('filtro') : '';
  const aba = params.get('aba') === 'historico' ? 'historico' : 'estoque';
  const [estoque, setEstoque] = useState({ carregando: true, padrao: 5, produtos: [] });
  const [movimentos, setMovimentos] = useState({ carregando: false, lista: [] });
  const [ajustando, setAjustando] = useState(null);

  const mudar = (m) => setParams((atual) => {
    const p = new URLSearchParams(atual);
    Object.entries(m).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    return p;
  }, { replace: true });

  const carregarEstoque = useCallback(async () => {
    setEstoque((e) => ({ ...e, carregando: true }));
    try {
      const { data } = await api.get('/stock', { params: { filter: filtro || undefined } });
      setEstoque({ carregando: false, padrao: data.padrao, produtos: data.produtos || [] });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar o estoque.'));
      setEstoque((e) => ({ ...e, carregando: false }));
    }
  }, [filtro]);

  const carregarMovimentos = useCallback(async () => {
    setMovimentos((m) => ({ ...m, carregando: true }));
    try {
      const { data } = await api.get('/stock/movements', { params: { limit: 100 } });
      setMovimentos({ carregando: false, lista: Array.isArray(data) ? data : [] });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar o histórico.'));
      setMovimentos((m) => ({ ...m, carregando: false }));
    }
  }, []);

  useEffect(() => { if (aba === 'estoque') carregarEstoque(); }, [aba, carregarEstoque]);
  useEffect(() => { if (aba === 'historico') carregarMovimentos(); }, [aba, carregarMovimentos]);

  const atualizarProduto = (p) => setEstoque((e) => ({ ...e, produtos: e.produtos.map((x) => (x.id === p.id ? p : x)) }));

  const colunasEstoque = [
    { key: 'name', label: 'Produto', render: (p) => <span className="as-nome">{p.name}{!p.active && <small> · inativo</small>}<small>{p.sku || 'sem código'}</small></span> },
    { key: 'price', label: 'Preço', align: 'right', render: (p) => formatarMoeda(p.price) },
    { key: 'stock', label: 'Estoque', align: 'right', render: (p) => <strong className="as-qtd">{p.stock}</strong> },
    { key: 'minStock', label: 'Mínimo', align: 'right', render: (p) => <CampoMinimo produto={p} padrao={estoque.padrao} onSalvo={atualizarProduto} /> },
    { key: 'sit', label: 'Situação', render: (p) => <Situacao estoque={p.stock} minimo={p.minStock ?? estoque.padrao} /> },
    { key: 'acoes', label: '', render: (p) => <Button size="sm" variant="secondary" onClick={() => setAjustando(p)}>Ajustar</Button> },
  ];

  const colunasHistorico = [
    { key: 'data', label: 'Quando', render: (m) => new Date(m.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) },
    { key: 'produto', label: 'Produto', render: (m) => m.Product?.name || '—' },
    { key: 'tipo', label: 'Tipo', render: (m) => ROTULO_TIPO[m.type] || m.type },
    { key: 'qtd', label: 'Quantidade', align: 'right', render: (m) => (m.type === 'adjustment' ? `= ${m.quantity}` : `${m.type === 'out' ? '−' : '+'}${m.quantity}`) },
    { key: 'motivo', label: 'Motivo', render: (m) => m.reason || '—' },
  ];

  return (
    <AdminLayout title="Estoque">
      <div className="as-abas" role="tablist" aria-label="Estoque">
        <button type="button" role="tab" aria-selected={aba === 'estoque'} className={`as-aba${aba === 'estoque' ? ' is-active' : ''}`} onClick={() => mudar({ aba: '' })}>Estoque</button>
        <button type="button" role="tab" aria-selected={aba === 'historico'} className={`as-aba${aba === 'historico' ? ' is-active' : ''}`} onClick={() => mudar({ aba: 'historico' })}>Histórico</button>
      </div>

      {aba === 'estoque' ? (
        <section className="admin-section" aria-label="Produtos e estoque">
          <div className="as-barra">
            <div className="adm-filtros" role="group" aria-label="Filtrar">
              {FILTROS.map((f) => (
                <button key={f.value || 'todos'} type="button" className={`adm-filtro${filtro === f.value ? ' is-active' : ''}`} aria-pressed={filtro === f.value} onClick={() => mudar({ filtro: f.value })}>
                  {f.label}
                </button>
              ))}
            </div>
            <Button variant="secondary" size="sm" iconLeft={<ArrowClockwise size={16} />} onClick={carregarEstoque} loading={estoque.carregando}>Atualizar</Button>
          </div>
          <p className="as-nota">
            “Para repor” mostra os produtos ativos que chegaram ao mínimo. Mínimo vazio usa o padrão da loja ({estoque.padrao} un.).
            Os administradores recebem essa lista por e-mail uma vez por dia, quando ela não está vazia.
          </p>
          <DataTable
            caption="Estoque dos produtos"
            columns={colunasEstoque}
            rows={estoque.produtos}
            loading={estoque.carregando}
            empty={filtro === 'repor' ? 'Nada para repor agora.' : filtro === 'out' ? 'Nenhum produto esgotado.' : 'Nenhum produto cadastrado.'}
          />
        </section>
      ) : (
        <section className="admin-section" aria-label="Histórico de movimentações">
          <div className="as-barra">
            <span className="as-nota">As 100 movimentações mais recentes, inclusive vendas e cancelamentos.</span>
            <Button variant="secondary" size="sm" iconLeft={<ArrowClockwise size={16} />} onClick={carregarMovimentos} loading={movimentos.carregando}>Atualizar</Button>
          </div>
          <DataTable caption="Histórico de movimentações" columns={colunasHistorico} rows={movimentos.lista} loading={movimentos.carregando} empty="Nenhuma movimentação registrada." />
        </section>
      )}

      {ajustando && (
        <AjustarEstoque
          produto={ajustando}
          onFechar={() => setAjustando(null)}
          onFeito={() => { setAjustando(null); carregarEstoque(); }}
        />
      )}
    </AdminLayout>
  );
}
