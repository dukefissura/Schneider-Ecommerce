import { useState, useEffect } from 'react';
import { ListSkeleton } from '../components/PageSkeletons';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './MyOrders.css';
import { CaretRight, Package, ShoppingBag } from '@phosphor-icons/react';

// Apenas o rotulo. As cores por status (ambar, azul, roxo, verde, vermelho)
// somaram cinco tons alheios a paleta da loja, cada pedido puxando o olho
// para uma cor diferente numa lista que deveria ser lida em sequencia.
const STATUS_MAP = {
  pending:    { label: 'Pendente' },
  processing: { label: 'Processando' },
  shipped:    { label: 'Enviado' },
  delivered:  { label: 'Entregue' },
  cancelled:  { label: 'Cancelado' },
};

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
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
    fetchOrders();
  }, [page]);

  if (loading) return <div className="container page-skeleton"><ListSkeleton rows={4} label="Carregando pedidos" /></div>;

  return (
    <div className="mo-page">
      <div className="mo-container">
        <div className="mo-header">
          <h1 className="mo-title">Meus pedidos</h1>
          <span className="mo-count">{orders.length} pedido{orders.length !== 1 ? 's' : ''}</span>
        </div>

        {orders.length === 0 ? (
          <div className="mo-empty">
            <ShoppingBag className="mo-empty-icon" />
            <h2>Nenhum pedido ainda</h2>
            <p>Quando você comprar, seus pedidos aparecem aqui.</p>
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
                        : <Package className="mo-thumb-icon" />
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
                      <span className="mo-status">{st.label}</span>
                    </div>

                    <CaretRight className="mo-arrow" />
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

