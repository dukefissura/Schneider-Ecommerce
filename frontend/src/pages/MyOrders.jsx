import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaBoxOpen, FaChevronRight, FaShoppingBag } from 'react-icons/fa';
import api from '../services/api';
import './MyOrders.css';

const STATUS_MAP = {
  pending:    { label: 'Pendente',    color: '#f59e0b', bg: '#fef3c7' },
  processing: { label: 'Processando', color: '#3b82f6', bg: '#dbeafe' },
  shipped:    { label: 'Enviado',     color: '#8b5cf6', bg: '#ede9fe' },
  delivered:  { label: 'Entregue',    color: '#10b981', bg: '#d1fae5' },
  cancelled:  { label: 'Cancelado',   color: '#ef4444', bg: '#fee2e2' },
};

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => { fetchOrders(); }, [page]);

  const fetchOrders = async () => {
    try {
      const response = await api.get(`/orders/my-orders?page=${page}`);
      const raw = response.data;
      setOrders(Array.isArray(raw) ? raw : (raw?.data ?? []));
      setTotalPages(raw?.pages ?? 1);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;

  return (
    <div className="mo-page">
      <div className="mo-container">
        <div className="mo-header">
          <h1 className="mo-title">Meus Pedidos</h1>
          <span className="mo-count">{orders.length} pedido{orders.length !== 1 ? 's' : ''}</span>
        </div>

        {orders.length === 0 ? (
          <div className="mo-empty">
            <FaShoppingBag className="mo-empty-icon" />
            <h2>Nenhum pedido ainda</h2>
            <p>Explore nossos produtos e faça seu primeiro pedido!</p>
            <Link to="/products" className="mo-empty-btn">Ver produtos</Link>
          </div>
        ) : (
          <>
            <div className="mo-list">
              {orders.map(order => {
                const st = STATUS_MAP[order.status] || STATUS_MAP.pending;
                const firstItem = order.OrderItems?.[0];
                const extraCount = (order.OrderItems?.length || 1) - 1;
                return (
                  <Link key={order.id} to={`/orders/${order.id}`} className="mo-card">
                    {/* Thumbnail */}
                    <div className="mo-thumb">
                      {firstItem?.Product?.images?.[0]
                        ? <img src={firstItem.Product.images[0]} alt="" />
                        : <FaBoxOpen className="mo-thumb-icon" />
                      }
                      {extraCount > 0 && <span className="mo-thumb-more">+{extraCount}</span>}
                    </div>

                    {/* Info */}
                    <div className="mo-info">
                      <span className="mo-order-num">Pedido #{order.orderNumber || order.id}</span>
                      <span className="mo-order-date">
                        {new Date(order.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                      {firstItem?.Product?.name && (
                        <span className="mo-product-name">
                          {firstItem.Product.name}{extraCount > 0 ? ` e mais ${extraCount} item${extraCount > 1 ? 's' : ''}` : ''}
                        </span>
                      )}
                    </div>

                    {/* Right side */}
                    <div className="mo-right">
                      <span className="mo-price">R$ {Number(order.totalPrice || 0).toFixed(2)}</span>
                      <span className="mo-status" style={{ color: st.color, background: st.bg }}>{st.label}</span>
                    </div>

                    <FaChevronRight className="mo-arrow" />
                  </Link>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mo-pagination">
                <button className="mo-page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Anterior</button>
                <span className="mo-page-info">Página {page} de {totalPages}</span>
                <button className="mo-page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Próxima →</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

