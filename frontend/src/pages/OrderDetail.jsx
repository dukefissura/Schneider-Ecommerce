import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowCounterClockwise, Check, MapPin, Package, Printer, Storefront, Truck, X } from '@phosphor-icons/react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { ListSkeleton } from '../components/PageSkeletons';
import PagarPedido from '../components/PagarPedido';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Breadcrumb } from '../components/ui/Navigation';
import { confirmar, toast } from '../components/ui/feedback';
import { getOptimizedImageUrl } from '../utils/imageOptimization';
import { formatarMoeda, plural } from '../utils/format';
import { whatsappLink } from '../utils/whatsapp';
import useDocumentTitle from '../utils/useDocumentTitle';
import { STATUS_PEDIDO, aguardandoPagamento, eRetirada, etapasDoPedido } from '../utils/pedidos';
import { caminhoDoProduto } from '../utils/slug';
import './OrderDetail.css';

// So http(s): o link de rastreio vem de um campo de texto livre do admin.
const linkSeguro = (url) => (/^https?:\/\//i.test(url || '') ? url : null);

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { settings } = useStoreSettings();
  const [order, setOrder] = useState(null);
  const [estado, setEstado] = useState('carregando');
  const [cancelando, setCancelando] = useState(false);

  useDocumentTitle(order ? `Pedido #${order.orderNumber || order.id}` : 'Pedido');

  const carregar = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data);
      setEstado('ok');
    } catch (err) {
      setEstado([403, 404].includes(err.response?.status) ? 'nao-encontrado' : 'erro');
    }
  }, [id]);

  useEffect(() => { carregar(); }, [carregar]);

  if (estado === 'carregando') return <div className="container page-skeleton"><ListSkeleton rows={4} label="Carregando pedido" /></div>;

  if (estado !== 'ok') {
    return (
      <div className="od-page">
        <div className="od-container">
          {estado === 'erro' ? (
            <EmptyState tone="error" title="Não foi possível carregar o pedido" action={<Button onClick={carregar}>Tentar de novo</Button>}>
              Verifique sua conexão e tente outra vez.
            </EmptyState>
          ) : (
            <EmptyState icon={<Package size={40} />} title="Pedido não encontrado" action={<Button as={Link} to="/my-orders">Ver meus pedidos</Button>} />
          )}
        </div>
      </div>
    );
  }

  const numero = order.orderNumber || order.id;
  const itens = order.OrderItems || [];
  const cancelado = order.status === 'cancelled';
  const pendente = aguardandoPagamento(order);
  const retirada = eRetirada(order);
  const st = STATUS_PEDIDO[order.status] || STATUS_PEDIDO.pending;
  const etapas = etapasDoPedido(order);
  const rastreio = linkSeguro(order.trackingUrl);
  const subtotal = parseFloat(order.subtotal) || itens.reduce((s, i) => s + (parseFloat(i.subtotal) || 0), 0);
  const desconto = parseFloat(order.discount) || 0;
  const frete = parseFloat(order.shippingCost) || 0;
  const descontoPix = order.paymentStatus === 'completed' ? parseFloat(order.pixDiscount) || 0 : 0;
  const total = parseFloat(order.totalPrice) || 0;
  const cobrado = order.paymentStatus === 'completed' && order.amountCharged ? parseFloat(order.amountCharged) : null;

  // Recoloca no carrinho o que ainda esta a venda, com preco e estoque de
  // hoje (o carrinho le o catalogo) — nao o preco do pedido antigo.
  const comprarDeNovo = () => {
    let entraram = 0;
    let fora = 0;
    itens.forEach((item) => {
      const p = item.Product;
      if (!p || p.active === false) { fora += 1; return; }
      if (addToCart(p, item.quantity) > 0) entraram += 1; else fora += 1;
    });
    if (entraram === 0) {
      toast.warning('Nenhum produto deste pedido está disponível agora.');
      return;
    }
    if (fora > 0) toast.info(`${plural(fora, 'produto não entrou', 'produtos não entraram')} por falta de estoque ou por ter saído do catálogo.`);
    navigate('/cart');
  };

  const cancelar = async () => {
    const ok = await confirmar({
      title: `Cancelar o pedido #${numero}?`,
      message: 'Os produtos voltam para o estoque e o pedido não pode ser reaberto.',
      confirmLabel: 'Cancelar pedido',
      cancelLabel: 'Manter pedido',
      danger: true,
    });
    if (!ok) return;
    setCancelando(true);
    try {
      await api.put(`/orders/${order.id}/cancel`);
      toast.success(`Pedido #${numero} cancelado.`);
      await carregar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Não foi possível cancelar. Fale com a loja.');
    } finally {
      setCancelando(false);
    }
  };

  return (
    <div className="od-page">
      <div className="od-container">
        <Breadcrumb items={[{ label: 'Meus pedidos', to: '/my-orders' }, { label: `Pedido #${numero}` }]} />

        <header className="od-header">
          <div>
            <h1 className="od-title">Pedido #{numero}</h1>
            <p className="od-date">
              Feito em {new Date(order.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
            </p>
          </div>
          {pendente && !cancelado
            ? <Badge tone="warning">Aguardando pagamento</Badge>
            : <Badge tone={st.tone}>{st.label}</Badge>}
        </header>

        <div className="od-actions">
          {itens.length > 0 && (
            <Button variant="secondary" iconLeft={<ArrowCounterClockwise size={18} />} onClick={comprarDeNovo}>
              Comprar de novo
            </Button>
          )}
          <Button variant="ghost" iconLeft={<Printer size={18} />} onClick={() => window.print()}>
            Imprimir
          </Button>
          {/* Cancelar so antes de pagar: depois disso o estorno passa pela loja. */}
          {order.status === 'pending' && pendente && (
            <Button variant="ghost" className="od-cancel" iconLeft={<X size={18} />} onClick={cancelar} loading={cancelando}>
              Cancelar pedido
            </Button>
          )}
        </div>

        {pendente && !cancelado && (
          <section className="od-card od-pay" id="pagar" aria-labelledby="od-pagar">
            <h2 id="od-pagar">Pagar agora</h2>
            <p className="od-muted">O pedido só é separado depois que o pagamento é confirmado.</p>
            <PagarPedido pedido={order} />
          </section>
        )}

        {cancelado ? (
          <p className="od-cancelled" role="status">
            <X size={18} aria-hidden="true" /> Este pedido foi cancelado.
            {order.paymentStatus === 'completed' && ' O pagamento tinha sido confirmado: o estorno é feito pela loja — fale conosco pelo WhatsApp.'}
          </p>
        ) : (
          <section className="od-card" aria-labelledby="od-acompanhamento">
            <h2 id="od-acompanhamento">Acompanhamento</h2>
            <ol className="od-timeline">
              {etapas.map((e) => (
                <li key={e.id} className={e.feita ? 'is-done' : ''}>
                  <span className="od-timeline-dot" aria-hidden="true">{e.feita && <Check size={12} weight="bold" />}</span>
                  <span className="od-timeline-label">
                    {e.label}
                    <span className="visually-hidden">{e.feita ? ' — concluído' : ' — pendente'}</span>
                  </span>
                  {e.data && (
                    <span className="od-timeline-date">
                      {new Date(e.data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </li>
              ))}
            </ol>
            {order.trackingCode && (
              <p className="od-tracking">
                <Truck size={18} aria-hidden="true" />
                <span>Código de rastreio: <strong>{order.trackingCode}</strong></span>
                {rastreio && <a href={rastreio} target="_blank" rel="noopener noreferrer">Rastrear entrega</a>}
              </p>
            )}
          </section>
        )}

        <div className="od-grid">
          <section className="od-card" aria-labelledby="od-itens">
            <h2 id="od-itens">Itens ({plural(itens.reduce((s, i) => s + i.quantity, 0), 'unidade')})</h2>
            <ul className="od-items">
              {itens.map((item) => (
                <li key={item.id} className="od-item">
                  <span className="od-item-img">
                    {item.Product?.image
                      ? <img src={getOptimizedImageUrl(item.Product.image, { width: 120 })} alt="" width={56} height={56} loading="lazy" />
                      : <Package size={22} aria-hidden="true" />}
                  </span>
                  <span className="od-item-info">
                    {item.Product && item.Product.active !== false
                      ? <Link to={caminhoDoProduto(item.Product)} className="od-item-name">{item.Product.name}</Link>
                      : <span className="od-item-name">{item.Product?.name || 'Produto fora do catálogo'}</span>}
                    <small>{item.quantity} × {formatarMoeda(item.price)}</small>
                  </span>
                  <span className="od-item-price">{formatarMoeda(item.subtotal)}</span>
                </li>
              ))}
            </ul>

            <dl className="od-totals">
              <div><dt>Subtotal</dt><dd>{formatarMoeda(subtotal)}</dd></div>
              {desconto > 0 && <div className="is-discount"><dt>Cupom</dt><dd>−{formatarMoeda(desconto)}</dd></div>}
              <div><dt>{retirada ? 'Retirada na loja' : 'Entrega'}</dt><dd>{frete > 0 ? formatarMoeda(frete) : 'Grátis'}</dd></div>
              <div className="is-total"><dt>Total</dt><dd>{formatarMoeda(total)}</dd></div>
              {cobrado !== null && Math.abs(cobrado - total) >= 0.01 && (
                <div className="is-discount">
                  <dt>Pago{descontoPix > 0 ? ' no PIX (com desconto)' : ''}</dt>
                  <dd>{formatarMoeda(cobrado)}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="od-card" aria-labelledby="od-entrega">
            <h2 id="od-entrega">{retirada ? 'Retirada' : 'Entrega'}</h2>
            <p className="od-address">
              {retirada ? <Storefront size={20} aria-hidden="true" /> : <MapPin size={20} aria-hidden="true" />}
              <span>{order.shippingAddress}</span>
            </p>
            <p className="od-muted">
              Dúvida sobre o pedido?{' '}
              <a href={whatsappLink(settings, `Olá! Tenho uma dúvida sobre o pedido #${numero}.`)} target="_blank" rel="noopener noreferrer">
                Fale com a loja pelo WhatsApp
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
