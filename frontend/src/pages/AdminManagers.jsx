import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import Button from '../components/admin/Botao';
import { Input } from '../components/admin/Campo';
import { toast, confirmar } from '../components/ui/feedback';
import { useAuth } from '../context/AuthContext';
import { mensagemDeErro } from '../utils/apiError';

/**
 * Quem administra a loja. A tela antiga lia `res.data.users`, mas o servidor
 * responde `data`: a lista vinha sempre vazia e não dava para promover nem
 * rebaixar ninguém.
 */
export default function AdminManagers() {
  const { user: eu } = useAuth();
  const [admins, setAdmins] = useState({ carregando: true, lista: [] });
  const [termo, setTermo] = useState('');
  const [candidatos, setCandidatos] = useState({ carregando: false, lista: [] });

  const carregarAdmins = useCallback(async () => {
    setAdmins((a) => ({ ...a, carregando: true }));
    try {
      const { data } = await api.get('/users', { params: { role: 'admin', limit: 100 } });
      setAdmins({ carregando: false, lista: data.data || [] });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar os administradores.'));
      setAdmins((a) => ({ ...a, carregando: false }));
    }
  }, []);

  useEffect(() => { carregarAdmins(); }, [carregarAdmins]);

  // Promover: procura entre os clientes no servidor (não só nos 50 primeiros).
  useEffect(() => {
    const q = termo.trim();
    if (q.length < 2) { setCandidatos({ carregando: false, lista: [] }); return undefined; }
    let vivo = true;
    setCandidatos((c) => ({ ...c, carregando: true }));
    const t = setTimeout(() => {
      api.get('/users', { params: { role: 'customer', q, limit: 10 } })
        .then(({ data }) => vivo && setCandidatos({ carregando: false, lista: data.data || [] }))
        .catch(() => vivo && setCandidatos({ carregando: false, lista: [] }));
    }, 350);
    return () => { vivo = false; clearTimeout(t); };
  }, [termo]);

  const mudarPapel = async (u, role) => {
    const promover = role === 'admin';
    const ok = await confirmar({
      title: promover ? `Dar acesso de administrador a ${u.name}?` : `Tirar o acesso de administrador de ${u.name}?`,
      message: promover
        ? `${u.email} vai poder ver todos os pedidos e clientes, mudar preços e estoque e mexer nas configurações da loja.`
        : `${u.email} continua com a conta de cliente, mas perde o acesso ao painel.`,
      confirmLabel: promover ? 'Dar acesso' : 'Tirar acesso',
      danger: !promover,
    });
    if (!ok) return;
    try {
      await api.patch(`/users/${u.id}/role`, { role });
      toast.success(promover ? `${u.name} agora é administrador.` : `${u.name} não é mais administrador.`);
      setTermo('');
      carregarAdmins();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar o acesso.'));
    }
  };

  const pessoa = (u) => <span className="adm-pessoa"><strong>{u.name}{u.id === eu?.id ? ' (você)' : ''}</strong><small>{u.email}</small></span>;

  return (
    <AdminLayout title="Administradores">
      <section className="admin-section" aria-labelledby="am-atuais">
        <h2 id="am-atuais" className="adm-titulo-secao">Com acesso ao painel</h2>
        <DataTable
          caption="Administradores"
          columns={[
            { key: 'nome', label: 'Pessoa', render: pessoa },
            { key: 'desde', label: 'Conta desde', render: (u) => new Date(u.createdAt).toLocaleDateString('pt-BR') },
            {
              key: 'acao', label: '', render: (u) => (u.id === eu?.id
                ? <span className="adm-nota">Você não pode tirar o próprio acesso.</span>
                : <Button size="sm" variant="secondary" onClick={() => mudarPapel(u, 'customer')}>Tirar acesso</Button>),
            },
          ]}
          rows={admins.lista}
          loading={admins.carregando}
          empty="Nenhum administrador."
        />
      </section>

      <section className="admin-section" aria-labelledby="am-promover">
        <h2 id="am-promover" className="adm-titulo-secao">Dar acesso a um cliente</h2>
        <p className="adm-nota">A pessoa precisa ter conta na loja. Procure pelo nome ou e-mail.</p>
        <div className="adm-barra">
          <Input label="Buscar cliente" type="search" value={termo} onChange={(e) => setTermo(e.target.value)} className="adm-busca" placeholder="Nome ou e-mail" />
        </div>
        {termo.trim().length >= 2 && (
          <DataTable
            caption="Clientes encontrados"
            columns={[
              { key: 'nome', label: 'Cliente', render: pessoa },
              { key: 'acao', label: '', render: (u) => <Button size="sm" onClick={() => mudarPapel(u, 'admin')}>Dar acesso</Button> },
            ]}
            rows={candidatos.lista}
            loading={candidatos.carregando}
            empty="Nenhum cliente com essa busca."
          />
        )}
      </section>
    </AdminLayout>
  );
}
