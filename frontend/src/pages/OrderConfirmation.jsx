import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import './OrderConfirmation.css';

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOrder();
  }, [orderId]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/orders/${orderId}`);
      setOrder(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao carregar pedido');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(Number(value || 0));
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('pt-BR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="confirmation-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Carregando pedido...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="confirmation-container">
        <div className="alert alert-danger">{error || 'Pedido não encontrado'}</div>
        <Link to="/products" className="btn-primary">Voltar para Produtos</Link>
      </div>
    );
  }

  return (
    <div className="confirmation-container">
      <div className="confirmation-content">
        {/* Cabeçalho de Sucesso */}
        <div className="success-header">
          <div className="success-icon">✓</div>
          <h1>Pedido Confirmado!</h1>
          <p>Obrigado pela sua compra</p>
        </div>

        {/* Números do Pedido */}
        <div className="order-numbers">
          <div className="order-number-item">
            <label>Número do Pedido</label>
            <strong>#{order.id}</strong>
          </div>
          <div className="order-number-item">
            <label>Data do Pedido</label>
            <strong>{formatDate(order.createdAt)}</strong>
          </div>
          <div className="order-number-item">
            <label>Status</label>
            <span className={`status-badge status-${order.status}`}>{order.status}</span>
          </div>
        </div>

        <div className="confirmation-grid">
          {/* Informações do Pedido */}
          <div className="confirmation-section">
            <h3>📦 Informações do Pedido</h3>
            
            <div className="order-items">
              {order.OrderItems?.map(item => (
                <div key={item.id} className="order-item-detail">
                  {item.Product?.image && (
                    <img src={item.Product.image} alt={item.Product.name} className="item-thumb" />
                  )}
                  <div className="item-info">
                    <p className="item-name">{item.Product?.name || 'Produto'}</p>
                    <p className="item-qty">Quantidade: {item.quantity}</p>
                  </div>
                  <div className="item-price">
                    <p className="unit-price">R$ {(item.price).toFixed(2)}</p>
                    <p className="total-price">{formatCurrency(item.price * item.quantity)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="divider"></div>

            <div className="order-totals">
              <div className="total-row">
                <span>Subtotal:</span>
                <span>{formatCurrency(order.subtotal || 0)}</span>
              </div>
              {order.discount > 0 && (
                <div className="total-row discount">
                  <span>Desconto:</span>
                  <span>-{formatCurrency(order.discount)}</span>
                </div>
              )}
              <div className="total-row">
                <span>Frete ({order.shippingMethod || 'Padrão'}):</span>
                <span>{formatCurrency(order.shippingCost || 0)}</span>
              </div>
              <div className="total-row final-total">
                <strong>Total:</strong>
                <strong>{formatCurrency(order.totalAmount)}</strong>
              </div>
            </div>
          </div>

          {/* Endereço de Entrega */}
          <div className="confirmation-section">
            <h3>📍 Entrega</h3>
            <div className="delivery-info">
              <p>{order.shippingAddress}</p>
              <div className="timeline">
                <div className={`timeline-item ${['pending', 'processing', 'confirmed'].includes(order.status) ? 'active' : 'done'}`}>
                  <div className="timeline-circle"></div>
                  <p>Pedido Confirmado</p>
                  <span className="timeline-date">{formatDate(order.createdAt)}</span>
                </div>
                <div className={`timeline-item ${['processing', 'confirmed'].includes(order.status) ? 'active' : order.status === 'shipped' || order.status === 'delivered' ? 'done' : ''}`}>
                  <div className="timeline-circle"></div>
                  <p>Separando Produtos</p>
                  <span className="timeline-date">Em breve</span>
                </div>
                <div className={`timeline-item ${['confirmed'].includes(order.status) ? 'active' : order.status === 'shipped' || order.status === 'delivered' ? 'done' : ''}`}>
                  <div className="timeline-circle"></div>
                  <p>Enviado</p>
                  <span className="timeline-date">Em breve</span>
                </div>
                <div className={`timeline-item ${order.status === 'delivered' ? 'done' : ''}`}>
                  <div className="timeline-circle"></div>
                  <p>Entregue</p>
                  <span className="timeline-date">Em breve</span>
                </div>
              </div>
            </div>

            <h3 style={{ marginTop: '30px' }}>💳 Pagamento</h3>
            <div className="payment-info">
              <p><strong>Status:</strong> <span className={`status-badge status-${order.paymentStatus || 'pending'}`}>{order.paymentStatus || 'Pendente'}</span></p>
              <p><strong>Método:</strong> {order.paymentMethod || 'Não especificado'}</p>
            </div>
          </div>
        </div>

        {/* Ações */}
        <div className="confirmation-actions">
          <p className="notification-note">
            ✉️ Você receberá um e-mail com detalhes do seu pedido e código de rastreamento
          </p>

          <div className="action-buttons">
            <Link to={`/order-detail/${order.id}`} className="btn-primary">
              Acompanhar Pedido
            </Link>
            <Link to="/products" className="btn-secondary">
              Continuar Comprando
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
