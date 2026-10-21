import React, { useState, useEffect } from 'react';
import { ListSkeleton } from '../components/PageSkeletons';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import './OrderDetail.css';
import { ArrowLeft, CheckCircle, Clock, CreditCard, MapPin, Package, Truck, X } from '@phosphor-icons/react';

const STATUS_MAP = {
  pending:    { label: 'Pendente',     color: '#f59e0b', bg: '#fef3c7', icon: <Clock /> },
  processing: { label: 'Processando',  color: '#3b82f6', bg: '#dbeafe', icon: <Package /> },
  shipped:    { label: 'Enviado',      color: '#8b5cf6', bg: '#ede9fe', icon: <Truck /> },
  delivered:  { label: 'Entregue',     color: '#10b981', bg: '#d1fae5', icon: <CheckCircle /> },
  cancelled:  { label: 'Cancelado',    color: '#ef4444', bg: '#fee2e2', icon: <X /> },
};

const PAYMENT_MAP = {
  pending:   { label: 'Aguardando pagamento', color: '#f59e0b', bg: '#fef3c7' },
  completed: { label: 'Pago',                 color: '#10b981', bg: '#d1fae5' },
  failed:    { label: 'Falhou',               color: '#ef4444', bg: '#fee2e2' },
};

const STEPS = ['pending', 'processing', 'shipped', 'delivered'];

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const response = await api.get(`/orders/${id}`);
        setOrder(response.data);
      } catch (error) {
        console.error('Failed to fetch order:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id]);

  if (loading) return <div className="container page-skeleton"><ListSkeleton rows={4} label="Carregando pedidos" /></div>;
  if (!order) return <div className="od-not-found">Pedido não encontrado</div>;

  const status   = STATUS_MAP[order.status]  || STATUS_MAP.pending;
  const payment  = PAYMENT_MAP[order.paymentStatus] || PAYMENT_MAP.pending;
  const stepIdx  = STEPS.indexOf(order.status);
  const isCancelled = order.status === 'cancelled';

  return (
    <div className="od-page">
      <div className="od-container">

        {/* Header */}
        <div className="od-header">
          <button className="od-back" onClick={() => navigate(-1)}>
            <ArrowLeft /> Voltar
          </button>
          <div className="od-title-row">
            <div>
              <h1 className="od-title">Pedido #{order.orderNumber || order.id}</h1>
              <span className="od-date">{new Date(order.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
            </div>
            <span className="od-status-badge" style={{ color: status.color, background: status.bg }}>
              {status.icon}&nbsp; {status.label}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        {!isCancelled && (
          <div className="od-progress">
            {STEPS.map((s, i) => {
              const done = stepIdx >= i;
              const active = stepIdx === i;
              return (
                <React.Fragment key={s}>
                  <div className={`od-step ${done ? 'od-step--done' : ''} ${active ? 'od-step--active' : ''}`}>
                    <div className="od-step-dot">{done ? '✓' : i + 1}</div>
                    <span className="od-step-label">{STATUS_MAP[s]?.label}</span>
                  </div>
                  {i < STEPS.length - 1 && <div className={`od-step-line ${stepIdx > i ? 'od-step-line--done' : ''}`} />}
                </React.Fragment>
              );
            })}
          </div>
        )}

        <div className="od-grid">

          {/* Info card */}
          <div className="od-card">
            <div className="od-card-header">
              <CreditCard className="od-card-icon" />
              <h2>Informações</h2>
            </div>
            <div className="od-info-list">
              <div className="od-info-row">
                <span className="od-info-label">Pagamento</span>
                <span className="od-info-badge" style={{ color: payment.color, background: payment.bg }}>{payment.label}</span>
              </div>
              {order.paymentMethod && (
                <div className="od-info-row">
                  <span className="od-info-label">Método</span>
                  <span className="od-info-value">{order.paymentMethod === 'pix' ? 'PIX' : 'Cartão de crédito'}</span>
                </div>
              )}
              {order.trackingNumber && (
                <div className="od-info-row">
                  <span className="od-info-label">Rastreio</span>
                  <span className="od-info-value od-tracking">{order.trackingNumber}</span>
                </div>
              )}
              {order.carrier && (
                <div className="od-info-row">
                  <span className="od-info-label">Transportadora</span>
                  <span className="od-info-value">{order.carrier}</span>
                </div>
              )}
            </div>
            <div className="od-address">
              <MapPin className="od-address-icon" />
              <p>{order.shippingAddress}</p>
            </div>
          </div>

          {/* Items card */}
          <div className="od-card">
            <div className="od-card-header">
              <Package className="od-card-icon" />
              <h2>Itens do pedido</h2>
            </div>
            <div className="od-items">
              {order.OrderItems?.map(item => (
                <div key={item.id} className="od-item">
                  {item.Product?.images?.[0] ? (
                    <img src={item.Product.images[0]} alt={item.Product.name} className="od-item-img" />
                  ) : (
                    <div className="od-item-img od-item-img--placeholder"><Package /></div>
                  )}
                  <div className="od-item-info">
                    <span className="od-item-name">{item.Product?.name || 'Produto'}</span>
                    <span className="od-item-qty">Qtd: {item.quantity}</span>
                  </div>
                  <span className="od-item-price">R$ {Number(item.subtotal || 0).toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="od-totals">
              {order.shippingCost > 0 && (
                <div className="od-total-row">
                  <span>Frete</span>
                  <span>R$ {Number(order.shippingCost || 0).toFixed(2)}</span>
                </div>
              )}
              <div className="od-total-row od-total-row--final">
                <span>Total</span>
                <span>R$ {Number(order.totalPrice || 0).toFixed(2)}</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
