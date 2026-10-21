import { useState, useEffect } from 'react';
import { Users } from '@phosphor-icons/react';
import { toast, confirmar } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [error, setError]         = useState('');

  useEffect(() => { fetchCustomers(); }, []);

  const fetchCustomers = async () => {
    try {
      setLoading(true); setError('');
      const res = await api.get('/users');
      setCustomers(res.data?.data || res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (customer) => {
    if (!(await confirmar({
      title: `Excluir a conta de ${customer.name}?`,
      message: `${customer.email} perde o acesso. Os dados pessoais são anonimizados; os pedidos ficam guardados por obrigação fiscal. Não dá para desfazer.`,
      confirmLabel: 'Excluir conta',
      danger: true,
    }))) return;
    try {
      await api.delete(`/users/${customer.id}`);
      fetchCustomers();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir a conta.'));
    }
  };

  const filtered = customers.filter(c => {
    const q = search.toLowerCase();
    return !q || c.name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q);
  });

  return (
    <AdminLayout title="Clientes">
      {error && <div className="admin-error">{error}</div>}

      <div className="admin-stats-grid" style={{ marginBottom: 20 }}>
        <div className="admin-stat-card">
          <span className="admin-stat-label">Total Clientes</span>
          <span className="admin-stat-value">{customers.length}</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-label">Usuários</span>
          <span className="admin-stat-value">{customers.filter(c => c.role !== 'admin').length}</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-label">Administradores</span>
          <span className="admin-stat-value">{customers.filter(c => c.role === 'admin').length}</span>
        </div>
      </div>

      <div className="admin-section">
        <div className="admin-filter-bar">
          <input className="admin-search" placeholder="Buscar por nome ou e-mail..." value={search} onChange={e => setSearch(e.target.value)} />
          <button className="btn-admin secondary sm" onClick={fetchCustomers}>↻ Atualizar</button>
        </div>

        {loading ? (
          <div className="admin-loading"><div className="admin-spinner"></div></div>
        ) : filtered.length === 0 ? (
          <div className="admin-empty"><div className="admin-empty-icon"><Users aria-hidden="true" /></div><p>Nenhum cliente encontrado</p></div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Função</th>
                  <th>Verificado</th>
                  <th>Cadastro</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(customer => (
                  <tr key={customer.id}>
                    <td style={{ color: '#9ca3af', fontWeight: 700 }}>{customer.id}</td>
                    <td>
                      <strong>{customer.name}</strong>
                      {customer.phone && <div style={{ color: '#9ca3af', fontSize: '11px' }}>{customer.phone}</div>}
                    </td>
                    <td style={{ color: '#374151' }}>{customer.email}</td>
                    <td>
                      <span className={`status-badge ${customer.role === 'admin' ? 'shipped' : 'active'}`}>
                        {customer.role === 'admin' ? 'Admin' : 'Cliente'}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${customer.isEmailVerified ? 'delivered' : 'pending'}`}>
                        {customer.isEmailVerified ? 'Sim' : 'Não'}
                      </span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', color: '#6b7280', fontSize: '13px' }}>
                      {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString('pt-BR') : 'N/A'}
                    </td>
                    <td>
                      {customer.role !== 'admin' && (
                        <button className="btn-admin danger sm" onClick={() => handleDelete(customer)}>Deletar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ padding: '10px 20px', color: '#9ca3af', fontSize: '12px' }}>{filtered.length} usuário(s)</div>
      </div>
    </AdminLayout>
  );
}
