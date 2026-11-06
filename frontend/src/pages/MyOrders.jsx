import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CaretRight, Package, ShoppingBag } from '@phosphor-icons/react';
import api from '../services/api';
import { ListSkeleton } from '../components/PageSkeletons';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Navigation';
import { getOptimizedImageUrl } from '../utils/imageOptimization';
import { formatarMoeda, plural } from '../utils/format';
import useDocumentTitle from '../utils/useDocumentTitle';
import { FILTROS_STATUS, STATUS_PEDIDO, aguardandoPagamento } from '../utils/pedidos';
import './MyOrders.css';

const MINIATURAS = 3;

export default function MyOrders() {
  const [searchParams] = useSearchParams();
  const status = FILTROS_STATUS.some((f) => f.id === searchParams.get('status')) ? searchParams.get('status') : '';
  const page = Math.max(1, parseInt(searchParams.get('page'), 10) || 1);
  const [estado, setEstado] = useState({ carregando: true, erro: false, pedidos: [], total: 0, paginas: 1 });
  const [tentativa, setTentativa] = useState(0);

  useDocumentTitle('Meus pedidos');

  useEffect(() => {
    let ativo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: false }));
    api.get('/orders/my-orders', { params: { page, ...(status && { status }) } })
      .then(({ data }) => {
        if (!ativo) return;
        setEstado({ carregando: false, erro: false, pedidos: data?.data ?? [], total: data?.total ?? 0, paginas: data?.pages || 1 });
      })
      .catch(() => ativo && setEstado((e) => ({ ...e, carregando: false, erro: true })));
    return () => { ativo = false; };
  }, [page, status, tentativa]);

  const hrefPara = (mudancas) => {
    const p = new URLSearchParams({ ...(status && { status }), page: String(page), ...mudancas });
    if (!p.get('status')) p.delete('status');
    if (p.get('page') === '1') p.delete('page');
    const q = p.toString();
    return q ? `/my-orders?${q}` : '/my-orders';
  };

  const { carregando, erro, pedidos, total, paginas } = estado;

  return (
    <div className="mo-page">
      <div className="mo-container">
        <div className="mo-header">
          <h1 className="mo-title">Meus pedidos</h1>
          {!carregando && !erro && <span className="mo-count">{plural(total, 'pedido')}</span>}
        </div>

        <nav className="mo-filters" aria-label="Filtrar pedidos por situação">
          {FILTROS_STATUS.map((f) => (
            <Link
              key={f.id || 'todos'}
              to={hrefPara({ status: f.id, page: '1' })}
              className={`mo-filter${status === f.id ? ' is-active' : ''}`}
              aria-current={status === f.id ? 'page' : undefined}
            >
              {f.label}
            </Link>
          ))}
        </nav>

        {carregando ? (
          <ListSkeleton rows={4} label="Carregando pedidos" />
        ) : erro ? (
          <EmptyState
            tone="error"
            title="Não foi possível carregar seus pedidos"
            action={<Button onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</Button>}
          >
            Verifique sua conexão e tente outra vez.
          </EmptyState>
        ) : pedidos.length === 0 ? (
          status ? (
            <EmptyState icon={<Package size={40} />} title="Nenhum pedido nesta situação" action={<Button as={Link} to="/my-orders" variant="secondary">Ver todos</Button>} />
          ) : (
            <EmptyState
              icon={<ShoppingBag size={40} />}
              title="Nenhum pedido ainda"
              action={<Button as={Link} to="/products">Ver produtos</Button>}
            >
              Quando você comprar, seus pedidos aparecem aqui.
            </EmptyState>
          )
        ) : (
          <>
            <ul className="mo-list">
              {pedidos.map((order) => {
                const st = STATUS_PEDIDO[order.status] || STATUS_PEDIDO.pending;
                const itens = order.OrderItems || [];
                const pendente = aguardandoPagamento(order);
                const qtd = itens.reduce((s, i) => s + (i.quantity || 0), 0);
                return (
                  <li key={order.id} className="mo-card">
                    <div className="mo-thumbs" aria-hidden="true">
                      {itens.slice(0, MINIATURAS).map((item) => (
                        <span key={item.id} className="mo-thumb">
                          {item.Product?.image
                            ? <img src={getOptimizedImageUrl(item.Product.image, { width: 96 })} alt="" width={48} height={48} loading="lazy" />
                            : <Package size={20} />}
                        </span>
                      ))}
                      {itens.length > MINIATURAS && <span className="mo-thumb mo-thumb-more">+{itens.length - MINIATURAS}</span>}
                    </div>

                    <div className="mo-info">
                      <Link to={`/orders/${order.id}`} className="mo-order-num">
                        Pedido #{order.orderNumber || order.id}
                        <span className="mo-card-link" aria-hidden="true" />
                      </Link>
                      <span className="mo-order-meta">
                        {new Date(order.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                        {' · '}{plural(qtd, 'item', 'itens')}
                      </span>
                    </div>

                    <div className="mo-right">
                      {/* Pago: o que foi cobrado (o PIX tem desconto). Pendente: o
                          total do pedido — amountCharged e so a ultima tentativa. */}
                      <span className="mo-price">
                        {formatarMoeda(order.paymentStatus === 'completed' && order.amountCharged ? order.amountCharged : order.totalPrice)}
                      </span>
                      {pendente
                        ? <Badge tone="warning">Aguardando pagamento</Badge>
                        : <Badge tone={st.tone}>{st.label}</Badge>}
                    </div>

                    <CaretRight className="mo-arrow" size={18} aria-hidden="true" />
                  </li>
                );
              })}
            </ul>

            <Pagination page={page} totalPages={paginas} hrefFor={(p) => hrefPara({ page: String(p) })} />
          </>
        )}
      </div>
    </div>
  );
}
