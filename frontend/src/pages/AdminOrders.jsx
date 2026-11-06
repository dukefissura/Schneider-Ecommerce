import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowClockwise, Check, Clock, Package, Printer, Storefront, Truck, X } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import Selo, { SeletorComSelo } from '../components/admin/Selo';
import Button from '../components/admin/Botao';
import Modal from '../components/admin/Janela';
import { Input, Textarea } from '../components/admin/Campo';
import { Pagination } from '../components/admin/Paginacao';
import { toast, confirmar } from '../components/ui/feedback';
import { printInvoice } from '../components/PrintInvoice';
import { mensagemDeErro } from '../utils/apiError';
import { formatarMoeda } from '../utils/format';
import { eRetirada } from '../utils/pedidos';
import './AdminOrders.css';
import { NativeSelect } from '@/components/shadcn/native-select';

const POR_PAGINA = 20;

const STATUS = [
  { value: 'pending', label: 'Pendente', tone: 'warning', Icone: Clock },
  { value: 'processing', label: 'Em separação', tone: 'info', Icone: Package },
  { value: 'ready_for_pickup', label: 'Pronto para retirada', tone: 'primary', Icone: Storefront },
  { value: 'shipped', label: 'Enviado', tone: 'primary', Icone: Truck },
  { value: 'delivered', label: 'Entregue', tone: 'success', Icone: Check },
  { value: 'cancelled', label: 'Cancelado', tone: 'danger', Icone: X },
];
const deStatus = (v) => STATUS.find((s) => s.value === v);
const rotulo = (v) => deStatus(v)?.label || v;

const PAGAMENTO = [
  { value: 'pending', label: 'Aguardando', tone: 'warning', Icone: Clock },
  { value: 'completed', label: 'Pago', tone: 'success', Icone: Check },
  { value: 'failed', label: 'Falhou', tone: 'danger', Icone: X },
];
const dePagamento = (v) => PAGAMENTO.find((p) => p.value === v);

// O que o cliente recebe em cada mudança (OrderController.updateOrderStatus).
const AVISO_AO_CLIENTE = {
  ready_for_pickup: 'O cliente recebe um e-mail avisando que pode retirar, com o endereço da loja.',
  shipped: 'O cliente recebe um e-mail de envio com o código de rastreio.',
  delivered: 'O cliente recebe um e-mail de entrega com o convite para avaliar.',
  cancelled: 'Os produtos voltam ao estoque e o cliente recebe um e-mail de cancelamento. O pedido não pode ser reaberto depois.',
};

function DetalheDoPedido({ pedido, onFechar, onSalvo }) {
  const [rastreio, setRastreio] = useState({ trackingCode: pedido.trackingCode || '', trackingUrl: pedido.trackingUrl || '', notes: pedido.notes || '' });
  const [salvando, setSalvando] = useState(false);
  const itens = pedido.OrderItems || [];

  const salvar = async () => {
    setSalvando(true);
    try {
      await api.put(`/orders/${pedido.id}/tracking`, rastreio);
      onSalvo({ ...pedido, ...rastreio });
      toast.success('Rastreio e observações salvos.');
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      open
      onClose={onFechar}
      size="lg"
      title={`Pedido #${pedido.orderNumber || pedido.id}`}
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar}>Fechar</Button>
          <Button variant="secondary" iconLeft={<Printer size={18} />} onClick={() => printInvoice(pedido)}>Imprimir</Button>
        </>
      )}
    >
      <dl className="ao-resumo">
        <div><dt>Cliente</dt><dd>{pedido.User?.name || '—'}<small>{pedido.User?.email}</small></dd></div>
        <div><dt>Feito em</dt><dd>{new Date(pedido.createdAt).toLocaleString('pt-BR')}</dd></div>
        <div><dt>Situação</dt><dd><Selo tone={deStatus(pedido.status)?.tone} Icone={deStatus(pedido.status)?.Icone}>{rotulo(pedido.status)}</Selo></dd></div>
        <div><dt>Pagamento</dt><dd><Selo tone={dePagamento(pedido.paymentStatus)?.tone} Icone={dePagamento(pedido.paymentStatus)?.Icone}>{dePagamento(pedido.paymentStatus)?.label}</Selo>{pedido.paymentMethod ? ` · ${pedido.paymentMethod}` : ''}</dd></div>
        <div className="ao-resumo-largo"><dt>{eRetirada(pedido) ? 'Retirada' : 'Entregar em'}</dt><dd>{pedido.shippingAddress}</dd></div>
      </dl>

      <table className="ao-itens">
        <thead><tr><th scope="col">Produto</th><th scope="col" className="is-right">Qtd.</th><th scope="col" className="is-right">Unitário</th><th scope="col" className="is-right">Subtotal</th></tr></thead>
        <tbody>
          {itens.map((item) => (
            <tr key={item.id}>
              <td>{item.Product?.name || 'Produto removido'}{item.Product?.sku && <small> · {item.Product.sku}</small>}</td>
              <td className="is-right">{item.quantity}</td>
              <td className="is-right">{formatarMoeda(item.price)}</td>
              <td className="is-right">{formatarMoeda(item.subtotal ?? Number(item.price) * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {Number(pedido.discount) > 0 && <tr><td colSpan={3}>Cupom</td><td className="is-right">−{formatarMoeda(pedido.discount)}</td></tr>}
          <tr><td colSpan={3}>Frete</td><td className="is-right">{Number(pedido.shippingCost) > 0 ? formatarMoeda(pedido.shippingCost) : 'Grátis'}</td></tr>
          <tr className="is-total"><td colSpan={3}>Total</td><td className="is-right">{formatarMoeda(pedido.totalPrice)}</td></tr>
          {pedido.amountCharged && Number(pedido.amountCharged) !== Number(pedido.totalPrice) && (
            <tr><td colSpan={3}>Cobrado no pagamento</td><td className="is-right">{formatarMoeda(pedido.amountCharged)}</td></tr>
          )}
        </tfoot>
      </table>

      <fieldset className="ao-rastreio">
        <legend>Rastreio e observações</legend>
        <div className="ao-grid-2">
          <Input label="Código de rastreio" value={rastreio.trackingCode} onChange={(e) => setRastreio((r) => ({ ...r, trackingCode: e.target.value }))} placeholder="BR123456789BR" />
          <Input label="Link de rastreio" type="url" value={rastreio.trackingUrl} onChange={(e) => setRastreio((r) => ({ ...r, trackingUrl: e.target.value }))} placeholder="https://" />
        </div>
        <Textarea label="Observações internas" hint="Só a loja vê. O cliente não recebe este texto." value={rastreio.notes} onChange={(e) => setRastreio((r) => ({ ...r, notes: e.target.value }))} />
        <div><Button onClick={salvar} loading={salvando}>Salvar</Button></div>
      </fieldset>
    </Modal>
  );
}

function MudarStatus({ alvo, onFechar, onFeito }) {
  const { pedido, status } = alvo;
  const [envio, setEnvio] = useState({ trackingNumber: pedido.trackingCode || '', carrier: '', estimatedDelivery: '' });
  const [salvando, setSalvando] = useState(false);

  const confirmarMudanca = async () => {
    setSalvando(true);
    try {
      await api.put(`/orders/${pedido.id}/status`, { status, ...(status === 'shipped' ? envio : {}) });
      toast.success(`Pedido #${pedido.orderNumber || pedido.id}: ${rotulo(status)}.`);
      onFeito();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar o pedido.'));
      setSalvando(false);
    }
  };

  return (
    <Modal
      open
      onClose={onFechar}
      size="sm"
      title={`Mudar para “${rotulo(status)}”?`}
      description={`Pedido #${pedido.orderNumber || pedido.id}, de ${pedido.User?.name || 'cliente'}.`}
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar}>Cancelar</Button>
          <Button variant={status === 'cancelled' ? 'danger' : 'primary'} onClick={confirmarMudanca} loading={salvando}>
            Confirmar
          </Button>
        </>
      )}
    >
      {AVISO_AO_CLIENTE[status] && <p className="ao-aviso">{AVISO_AO_CLIENTE[status]}</p>}
      {status === 'cancelled' && pedido.paymentStatus === 'completed' && (
        <p className="ao-aviso ao-aviso--alerta">Este pedido já foi pago: faça o estorno no Mercado Pago. Cancelar aqui não devolve o dinheiro.</p>
      )}
      {status === 'ready_for_pickup' && !eRetirada(pedido) && (
        <p className="ao-aviso ao-aviso--alerta">Este pedido é de entrega, não de retirada.</p>
      )}
      {status === 'shipped' && (
        <div className="ao-form">
          <Input label="Código de rastreio" value={envio.trackingNumber} onChange={(e) => setEnvio((v) => ({ ...v, trackingNumber: e.target.value }))} placeholder="BR123456789BR" />
          <Input label="Transportadora" optional value={envio.carrier} onChange={(e) => setEnvio((v) => ({ ...v, carrier: e.target.value }))} placeholder="Correios, Jadlog…" />
          <Input label="Previsão de entrega" optional type="date" value={envio.estimatedDelivery} onChange={(e) => setEnvio((v) => ({ ...v, estimatedDelivery: e.target.value }))} />
        </div>
      )}
    </Modal>
  );
}

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const pagamento = params.get('pagamento') || '';
  const busca = params.get('q') || '';
  const pagina = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const [termo, setTermo] = useState(busca);
  const [dados, setDados] = useState({ carregando: true, erro: '', pedidos: [], total: 0, paginas: 1, porStatus: {} });
  const [detalhe, setDetalhe] = useState(null);
  const [mudanca, setMudanca] = useState(null);

  const mudar = useCallback((mudancas) => {
    setParams((atual) => {
      const p = new URLSearchParams(atual);
      Object.entries(mudancas).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
      if (!('page' in mudancas)) p.delete('page');
      return p;
    }, { replace: true });
  }, [setParams]);

  // Busca vai ao servidor 400ms depois da última tecla.
  useEffect(() => {
    if (termo === busca) return undefined;
    const t = setTimeout(() => mudar({ q: termo.trim() }), 400);
    return () => clearTimeout(t);
  }, [termo, busca, mudar]);

  const carregar = useCallback(async () => {
    setDados((d) => ({ ...d, carregando: true, erro: '' }));
    try {
      const { data } = await api.get('/orders', {
        params: { page: pagina, limit: POR_PAGINA, status: status || undefined, paymentStatus: pagamento || undefined, q: busca || undefined },
      });
      setDados({ carregando: false, erro: '', pedidos: data.data || [], total: data.total || 0, paginas: data.pages || 1, porStatus: data.porStatus || {} });
    } catch (err) {
      setDados((d) => ({ ...d, carregando: false, erro: mensagemDeErro(err, 'Não foi possível carregar os pedidos.') }));
    }
  }, [pagina, status, pagamento, busca]);

  useEffect(() => { carregar(); }, [carregar]);

  const mudarPagamento = async (pedido, novo) => {
    const ok = await confirmar({
      title: `Marcar o pagamento do pedido #${pedido.orderNumber || pedido.id} como “${PAGAMENTO.find((p) => p.value === novo)?.label}”?`,
      message: 'Use só para pagamento conferido fora do sistema (no balcão, por exemplo). Pagamentos pelo site são atualizados sozinhos pelo Mercado Pago.',
      confirmLabel: 'Alterar pagamento',
    });
    if (!ok) return;
    try {
      await api.put(`/orders/${pedido.id}/payment-status`, { paymentStatus: novo });
      toast.success('Pagamento atualizado.');
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar o pagamento.'));
    }
  };

  const totalGeral = Object.values(dados.porStatus).reduce((s, n) => s + n, 0);
  const colunas = [
    {
      key: 'pedido', label: 'Pedido', render: (o) => (
        <button type="button" className="ao-link" onClick={() => setDetalhe(o)}>
          #{o.orderNumber || o.id}
          <small>{new Date(o.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small>
        </button>
      ),
    },
    { key: 'cliente', label: 'Cliente', render: (o) => <span className="ao-cliente">{o.User?.name || '—'}<small>{o.User?.email}</small></span> },
    {
      key: 'entrega', label: 'Entrega', render: (o) => (eRetirada(o)
        ? <span className="ao-entrega"><Storefront size={16} aria-hidden="true" /> Retirada</span>
        : <span className="ao-entrega"><Truck size={16} aria-hidden="true" /> {o.shippingMethod || 'Entrega'}</span>),
    },
    { key: 'total', label: 'Total', align: 'right', render: (o) => formatarMoeda(o.totalPrice) },
    {
      key: 'pagamento', label: 'Pagamento', render: (o) => (
        <SeletorComSelo
          value={o.paymentStatus || 'pending'}
          onChange={(e) => mudarPagamento(o, e.target.value)}
          aria-label={`Pagamento do pedido ${o.orderNumber || o.id}`}
          tone={dePagamento(o.paymentStatus)?.tone || 'warning'}
          Icone={dePagamento(o.paymentStatus)?.Icone || Clock}
        >
          {PAGAMENTO.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </SeletorComSelo>
      ),
    },
    {
      key: 'status', label: 'Situação', render: (o) => (
        <SeletorComSelo
          value={o.status || 'pending'}
          onChange={(e) => setMudanca({ pedido: o, status: e.target.value })}
          // Cancelado não reabre (o estoque já voltou); o servidor também recusa.
          disabled={o.status === 'cancelled'}
          aria-label={`Situação do pedido ${o.orderNumber || o.id}`}
          tone={deStatus(o.status)?.tone || 'neutral'}
          Icone={deStatus(o.status)?.Icone || Clock}
        >
          {STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </SeletorComSelo>
      ),
    },
    {
      key: 'acoes', label: '', render: (o) => (
        <button type="button" className="ao-icone" onClick={() => printInvoice(o)} aria-label={`Imprimir pedido ${o.orderNumber || o.id}`}>
          <Printer size={18} aria-hidden="true" />
        </button>
      ),
    },
  ];

  return (
    <AdminLayout title="Pedidos">
      <section className="admin-section ao">
        <nav className="ao-abas" aria-label="Filtrar por situação">
          {[{ value: '', label: 'Todos', n: totalGeral }, ...STATUS.map((s) => ({ ...s, n: dados.porStatus[s.value] || 0 }))].map((s) => (
            <button
              key={s.value || 'todos'}
              type="button"
              className={`ao-aba${status === s.value ? ' is-active' : ''}`}
              aria-pressed={status === s.value}
              onClick={() => mudar({ status: s.value })}
            >
              {s.label} <span className="ao-aba-n">{s.n}</span>
            </button>
          ))}
        </nav>

        <div className="ao-filtros">
          <Input
            label="Buscar"
            type="search"
            placeholder="Número do pedido, nome ou e-mail"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            className="ao-busca"
          />
          <label className="ao-filtro-pag">
            <span>Pagamento</span>
            <NativeSelect variante="campo" value={pagamento} onChange={(e) => mudar({ pagamento: e.target.value })}>
              <option value="">Todos</option>
              {PAGAMENTO.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </NativeSelect>
          </label>
          <Button variant="secondary" iconLeft={<ArrowClockwise size={18} />} onClick={carregar} loading={dados.carregando}>Atualizar</Button>
        </div>

        {dados.erro ? (
          <p className="ao-erro" role="alert">{dados.erro} <Button size="sm" variant="secondary" onClick={carregar}>Tentar de novo</Button></p>
        ) : (
          <DataTable
            caption="Pedidos"
            columns={colunas}
            rows={dados.pedidos}
            loading={dados.carregando}
            empty={busca || status || pagamento ? 'Nenhum pedido com esses filtros.' : 'Nenhum pedido ainda.'}
          />
        )}

        <div className="ao-rodape">
          {!(dados.carregando && dados.total === 0) && <span>{dados.total} {dados.total === 1 ? 'pedido' : 'pedidos'}</span>}
          <Pagination page={pagina} totalPages={dados.paginas} onChange={(p) => mudar({ page: String(p) })} />
        </div>
      </section>

      {detalhe && (
        <DetalheDoPedido
          pedido={detalhe}
          onFechar={() => setDetalhe(null)}
          onSalvo={(p) => { setDetalhe(p); setDados((d) => ({ ...d, pedidos: d.pedidos.map((o) => (o.id === p.id ? p : o)) })); }}
        />
      )}
      {mudanca && (
        <MudarStatus
          alvo={mudanca}
          onFechar={() => setMudanca(null)}
          onFeito={() => { setMudanca(null); carregar(); }}
        />
      )}
    </AdminLayout>
  );
}
