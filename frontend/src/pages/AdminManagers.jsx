import React, { useState, useEffect } from 'react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import { useAuth } from '../context/AuthContext';

export default function AdminManagers() {
  const { user: me } = useAuth();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError]     = useState('');

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(Array.isArray(res.data) ? res.data : (res.data.users || []));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const setRole = async (id, role) => {
    setError('');
    try {
      await api.patch(`/users/${id}/role`, { role });
      setSuccess(`Usuario ${role === 'admin' ? 'promovido a admin' : 'rebaixado para cliente'}!`);
      setTimeout(() => setSuccess(''), 4000);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao alterar cargo');
      setTimeout(() => setError(''), 4000);
    }
  };

  const filtered = users.filter(u =>
    !search ||
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const admins    = filtered.filter(u => u.role === 'admin');
  const customers = filtered.filter(u => u.role !== 'admin');

  return (
    <AdminLayout title="Gestao de Administradores">
      {success && <div className="admin-toast success">{success}</div>}
      {error   && <div className="admin-toast error">{error}</div>}

      <div style={{ marginBottom: 20 }}>
        <input
          className="form-control"
          placeholder="Buscar usuario por nome ou email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 400 }}
        />
      </div>

      {loading ? (
        <div className="admin-loading">Carregando...</div>
      ) : (
        <>
          <div className="admin-section" style={{ marginBottom: 24 }}>
            <div className="admin-section-header">
              <h2 className="admin-section-title">
                <span style={{ color: '#8b5cf6' }}>Administradores</span> ({admins.length})
              </h2>
            </div>
            {admins.length === 0 ? (
              <div className="admin-empty">Nenhum administrador.</div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr><th>Nome</th><th>Email</th><th>Cargo</th><th>Desde</th><th>Acoes</th></tr>
                  </thead>
                  <tbody>
                    {admins.map(u => (
                      <tr key={u.id}>
                        <td><strong>{u.name}</strong></td>
                        <td style={{ fontSize: 13, color: '#6b7280' }}>{u.email}</td>
                        <td><span className="badge-role admin">Admin</span></td>
                        <td style={{ fontSize: 12, color: '#9ca3af' }}>{new Date(u.createdAt).toLocaleDateString('pt-BR')}</td>
                        <td>
                          {u.id !== me?.id ? (
                            <button className="btn-admin danger sm" onClick={() => setRole(u.id, 'customer')}>Remover Admin</button>
                          ) : (
                            <span style={{ fontSize: 12, color: '#9ca3af' }}>Voce</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="admin-section">
            <div className="admin-section-header">
              <h2 className="admin-section-title">Clientes ({customers.length})</h2>
            </div>
            {customers.length === 0 ? (
              <div className="admin-empty">Nenhum cliente encontrado.</div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr><th>Nome</th><th>Email</th><th>Cargo</th><th>Cadastro</th><th>Acoes</th></tr>
                  </thead>
                  <tbody>
                    {customers.map(u => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td style={{ fontSize: 13, color: '#6b7280' }}>{u.email}</td>
                        <td><span className="badge-role customer">Cliente</span></td>
                        <td style={{ fontSize: 12, color: '#9ca3af' }}>{new Date(u.createdAt).toLocaleDateString('pt-BR')}</td>
                        <td>
                          <button className="btn-admin secondary sm" onClick={() => setRole(u.id, 'admin')}>Tornar Admin</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  );
}
