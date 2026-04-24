import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';

export default function AdminActivity() {
  const [logs, setLogs]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage]     = useState(1);
  const [total, setTotal]   = useState(0);
  const LIMIT = 30;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/activity-logs?page=${page}&limit=${LIMIT}`);
      const data = res.data;
      setLogs(Array.isArray(data) ? data : (data.logs || []));
      setTotal(data.total || 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const actionColor = (action) => {
    if (!action) return '#6b7280';
    const a = action.toLowerCase();
    if (a.includes('creat') || a.includes('add')) return '#10b981';
    if (a.includes('delet') || a.includes('remov')) return '#ef4444';
    if (a.includes('updat') || a.includes('edit')) return '#3b82f6';
    if (a.includes('login')) return '#8b5cf6';
    return '#6b7280';
  };

  return (
    <AdminLayout title="Log de Atividades">
      <div className="admin-section">
        <div className="admin-section-header">
          <h2 className="admin-section-title">Atividades Administrativas ({total})</h2>
          <button className="btn-admin secondary sm" onClick={fetchLogs}>Atualizar</button>
        </div>

        {loading ? (
          <div className="admin-loading">Carregando...</div>
        ) : logs.length === 0 ? (
          <div className="admin-empty">Nenhuma atividade registrada.</div>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>Data/Hora</th><th>Admin</th><th>Acao</th><th>Entidade</th><th>Detalhe</th><th>IP</th></tr>
                </thead>
                <tbody>
                  {logs.map(l => (
                    <tr key={l.id}>
                      <td style={{ fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                        {new Date(l.createdAt).toLocaleString('pt-BR')}
                      </td>
                      <td style={{ fontSize: 13, fontWeight: 600 }}>{l.admin?.name || l.admin?.email || '—'}</td>
                      <td>
                        <span style={{
                          background: actionColor(l.action) + '20',
                          color: actionColor(l.action),
                          borderRadius: 4, padding: '2px 8px', fontSize: 12, fontWeight: 700
                        }}>{l.action || '—'}</span>
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {l.entity && <span style={{ fontWeight: 600 }}>{l.entity}</span>}
                        {l.entityId && <span style={{ color: '#9ca3af', marginLeft: 4 }}>#{l.entityId}</span>}
                      </td>
                      <td style={{ fontSize: 12, color: '#6b7280', maxWidth: 260 }}>
                        {l.detail ? (l.detail.length > 100 ? l.detail.substring(0, 100) + '…' : l.detail) : '—'}
                      </td>
                      <td style={{ fontSize: 11, color: '#9ca3af', fontFamily: 'monospace' }}>{l.ip || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16 }}>
              <button className="btn-admin secondary sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Anterior</button>
              <span style={{ lineHeight: '32px', color: '#6b7280', fontSize: 13 }}>Pag {page} — {logs.length} registros</span>
              <button className="btn-admin secondary sm" disabled={logs.length < LIMIT} onClick={() => setPage(p => p + 1)}>Proxima</button>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
