import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchOrder();
  }, [id]);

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

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!order) return <div>Pedido não encontrado</div>;

  return (
    <div className="container" style={{ padding: '40px 0' }}>
      <button onClick={() => navigate(-1)} className="btn-secondary" style={{ marginBottom: '20px' }}>← Voltar</button>
      <h1>Pedido #{order.orderNumber}</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginTop: '30px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '8px' }}>
          <h3>Informações do Pedido</h3>
          <p><strong>Data:</strong> {new Date(order.createdAt).toLocaleDateString('pt-BR')}</p>
          <p><strong>Status:</strong> <strong style={{ color: 'var(--primary)' }}>{order.status}</strong></p>
          <p><strong>Pagamento:</strong> {order.paymentStatus}</p>
          <p><strong>Endereço:</strong> {order.shippingAddress}</p>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '8px' }}>
          <h3>Itens do Pedido</h3>
          {order.OrderItems?.map(item => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', paddingBottom: '10px', borderBottom: '1px solid var(--gray)' }}>
              <div>
                <strong>{item.Product?.name}</strong>
                <p style={{ color: 'var(--secondary)', fontSize: '14px' }}>Qtd: {item.quantity}</p>
              </div>
              <span style={{ fontWeight: 'bold' }}>R$ {Number(item.subtotal || 0).toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ background: 'white', padding: '20px', borderRadius: '8px', marginTop: '30px', textAlign: 'right' }}>
        <h3>Total do Pedido</h3>
        <div style={{ fontSize: '28px', color: 'var(--primary)', fontWeight: 'bold' }}>
          R$ {Number(order.totalPrice || 0).toFixed(2)}
        </div>
      </div>
    </div>
  );
}
