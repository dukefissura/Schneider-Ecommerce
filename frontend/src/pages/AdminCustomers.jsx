import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, Clock, Trash } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import { Input } from '../components/admin/Campo';
import { Pagination } from '../components/admin/Paginacao';
import { toast, confirmar } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import { formatarTelefone } from '../utils/masks';
import Button from '../components/admin/Botao';

export default function AdminCustomers() {
  const [params, setParams] = useSearchParams();
  const busca = params.get('q') || '';
  const pagina = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const [termo, setTermo] = useState(busca);
  const [dados, setDados] = useState({ carregando: true, lista: [], total: 0, paginas: 1 });

  const mudar = useCallback((m) => setParams((a) => {
    const p = new URLSearchParams(a);
    Object.entries(m).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!('page' in m)) p.delete('page');
    return p;
  }, { replace: true }), [setParams]);

  useEffect(() => {
    if (termo === busca) return undefined;
    const t = setTimeout(() => mudar({ q: termo.trim() }), 400);
    return () => clearTimeout(t);
  }, [termo, busca, mudar]);

  const carregar = useCallback(async () => {
    setDados((d) => ({ ...d, carregando: true }));
    try {
      const { data } = await api.get('/users', { params: { role: 'customer', q: busca || undefined, page: pagina, limit: 25 } });
      setDados({ carregando: false, lista: data.data || [], total: data.total || 0, paginas: data.pages || 1 });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar os clientes.'));
      setDados((d) => ({ ...d, carregando: false }));
    }
  }, [busca, pagina]);

  useEffect(() => { carregar(); }, [carregar]);

  const excluir = async (c) => {
    const ok = await confirmar({
      title: `Excluir a conta de ${c.name}?`,
      message: `${c.email} perde o acesso. Os dados pessoais são anonimizados; os pedidos ficam guardados por obrigação fiscal. Não dá para desfazer.`,
      confirmLabel: 'Excluir conta',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/users/${c.id}`);
      toast.success(`Conta de ${c.name} excluída.`);
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir a conta.'));
    }
  };

  const colunas = [
    { key: 'name', label: 'Cliente', render: (c) => <span className="adm-pessoa"><strong>{c.name}</strong><small>{c.email}</small></span> },
    { key: 'phone', label: 'Telefone', render: (c) => (c.phone ? formatarTelefone(c.phone) : '—') },
    {
      key: 'ver', label: 'E-mail', render: (c) => (c.emailVerified
        ? <span className="adm-estado is-ok"><CheckCircle size={16} aria-hidden="true" /> Confirmado</span>
        : <span className="adm-estado is-pendente"><Clock size={16} aria-hidden="true" /> Não confirmado</span>),
    },
    { key: 'desde', label: 'Cliente desde', render: (c) => new Date(c.createdAt).toLocaleDateString('pt-BR') },
    { key: 'pedidos', label: '', render: (c) => <Link to={`/admin/orders?q=${encodeURIComponent(c.email)}`} className="adm-link">Ver pedidos</Link> },
    {
      key: 'acoes', label: '', render: (c) => (
        <Button variant="ghost" size="icon" className="adm-icone adm-perigo" onClick={() => excluir(c)} aria-label={`Excluir a conta de ${c.name}`}>
          <Trash size={18} aria-hidden="true" />
        </Button>
      ),
    },
  ];

  return (
    <AdminLayout title="Clientes">
      <section className="admin-section">
        <div className="adm-barra">
          <Input label="Buscar" type="search" placeholder="Nome ou e-mail" value={termo} onChange={(e) => setTermo(e.target.value)} className="adm-busca" />
        </div>
        <DataTable caption="Clientes" columns={colunas} rows={dados.lista} loading={dados.carregando} empty={busca ? 'Nenhum cliente com essa busca.' : 'Nenhum cliente cadastrado.'} />
        <div className="adm-rodape">
          {!(dados.carregando && dados.total === 0) && <span>{dados.total} {dados.total === 1 ? 'cliente' : 'clientes'}</span>}
          <Pagination page={pagina} totalPages={dados.paginas} onChange={(p) => mudar({ page: String(p) })} />
        </div>
      </section>
    </AdminLayout>
  );
}
