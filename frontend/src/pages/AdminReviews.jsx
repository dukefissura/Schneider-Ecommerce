import { useState, useEffect, useCallback } from 'react';
import { confirmar } from '../components/ui/feedback';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';

const STARS = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
const FILTERS = [['', 'Todas'], ['true', 'Aprovadas'], ['false', 'Pendentes']];

export default function AdminReviews() {
  const [reviews, setReviews]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState('');
  const [page, setPage]         = useState(1);
  const [total, setTotal]       = useState(0);
  const [success, setSuccess]   = useState('');
  const LIMIT = 20;

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: LIMIT });
      if (filter !== '') params.set('approved', filter);
      const res = await api.get('/reviews?' + params.toString());
      const data = res.data;
      setReviews(Array.isArray(data) ? data : (data.reviews || []));
      setTotal(data.total || (Array.isArray(data) ? data.length : 0));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [filter, page]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  const setApproval = async (id, approved) => {
    try {
      await api.patch(`/reviews/${id}/approval`, { approved });
      setSuccess(approved ? 'Avaliação aprovada.' : 'Avaliação reprovada.');
      setTimeout(() => setSuccess(''), 3000);
      fetchReviews();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (review) => {
    const id = review.id;
    if (!(await confirmar({ title: `Excluir a avaliação de ${review.user?.name || 'cliente'}?`, message: 'Ela some da página do produto e da nota média. Não dá para desfazer.', confirmLabel: 'Excluir', danger: true }))) return;
    try {
      await api.delete(`/reviews/${id}`);
      setSuccess('Avaliação excluída.'); setTimeout(() => setSuccess(''), 3000);
      fetchReviews();
    } catch (err) { console.error(err); }
  };

  return (
    <AdminLayout title="Avaliações de produtos">
      {success && <div className="admin-toast success">{success}</div>}

      <div className="admin-section">
        <div className="admin-section-header">
          <h2 className="admin-section-title">Avaliacoes ({total})</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            {FILTERS.map(([v, l]) => (
              <button key={v} className={'period-tab' + (filter === v ? ' active' : '')} onClick={() => { setFilter(v); setPage(1); }}>{l}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="admin-loading">Carregando...</div>
        ) : reviews.length === 0 ? (
          <div className="admin-empty">Nenhuma avaliacao encontrada.</div>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Produto</th><th>Usuario</th><th>Nota</th><th>Comentario</th><th>Data</th><th>Status</th><th>Acoes</th></tr>
                </thead>
                <tbody>
                  {reviews.map(r => (
                    <tr key={r.id}>
                      <td style={{ maxWidth: 160 }}>
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{r.Product?.name || '—'}</span>
                      </td>
                      <td style={{ fontSize: 13 }}>{r.User?.name || '—'}</td>
                      <td>
                        <span style={{ color: '#f59e0b', fontSize: 16, letterSpacing: 1 }}>{STARS(r.rating)}</span>
                        <span style={{ fontSize: 11, color: '#6b7280', marginLeft: 4 }}>{r.rating}/5</span>
                      </td>
                      <td style={{ maxWidth: 220, fontSize: 13, color: '#374151' }}>
                        {r.comment ? (
                          r.comment.length > 80 ? r.comment.substring(0, 80) + '…' : r.comment
                        ) : <em style={{ color: '#9ca3af' }}>Sem comentario</em>}
                      </td>
                      <td style={{ fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                        {new Date(r.createdAt).toLocaleDateString('pt-BR')}
                      </td>
                      <td>
                        {r.approved
                          ? <span className="badge-status active">Aprovada</span>
                          : <span className="badge-status inactive">Pendente</span>
                        }
                      </td>
                      <td style={{ display: 'flex', gap: 4 }}>
                        {!r.approved
                          ? <button className="btn-admin primary sm" onClick={() => setApproval(r.id, true)}>Aprovar</button>
                          : <button className="btn-admin secondary sm" onClick={() => setApproval(r.id, false)}>Reprovar</button>
                        }
                        <button className="btn-admin danger sm" onClick={() => handleDelete(r)}>X</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav className="admin-pagination" aria-label="Paginação das avaliações">
              <button className="btn-admin secondary sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Anterior</button>
              <span className="admin-pagination-info">Página {page}</span>
              <button className="btn-admin secondary sm" disabled={reviews.length < LIMIT} onClick={() => setPage(p => p + 1)}>Próxima</button>
            </nav>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
