import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchOrders();
  }, [page]);

  const fetchOrders = async () => {
    try {
      const response = await api.get(`/orders/my-orders?page=${page}`);
      const raw = response.data;
      setOrders(Array.isArray(raw) ? raw : (raw?.data ?? []));
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;

  return (
    <div className="container" style={{ padding: '40px 0' }}>
      <h1>Meus Pedidos</h1>

      {orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '8px' }}>
          <p>Você não fez nenhum pedido ainda</p>
          <Link to="/products" className="btn-primary">Fazer Compras</Link>
        </div>
      ) : (
        <div style={{ background: 'white', borderRadius: '8px', overflow: 'hidden' }}>
          {orders.map(order => (
            <Link key={order.id} to={`/orders/${order.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block', borderBottom: '1px solid var(--gray)', padding: '20px', transition: 'background 0.2s' }} onMouseOver={e => e.currentTarget.style.backgroundColor = '#f8fafc'} onMouseOut={e => e.currentTarget.style.backgroundColor = 'white'}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>Pedido #{order.orderNumber}</strong>
                  <p style={{ color: 'var(--secondary)', fontSize: '14px', margin: '5px 0' }}>
                    {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '18px', color: 'var(--primary)' }}>
                    R$ {Number(order.totalPrice || 0).toFixed(2)}
                  </div>
                  <span style={{
                    background: order.status === 'delivered' ? 'var(--success)' : order.status === 'cancelled' ? 'var(--danger)' : 'var(--warning)',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    textTransform: 'capitalize'
                  }}>
                    {order.status === 'pending' ? 'Pendente' : order.status === 'processing' ? 'Processando' : order.status === 'shipped' ? 'Enviado' : order.status === 'delivered' ? 'Entregue' : 'Cancelado'}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
