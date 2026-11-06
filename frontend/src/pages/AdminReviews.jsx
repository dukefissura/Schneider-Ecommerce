import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, EyeSlash, Trash } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import Button from '../components/admin/Botao';
import Rating from '../components/ui/Rating';
import { Pagination } from '../components/admin/Paginacao';
import { toast, confirmar } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import { caminhoDoProduto } from '../utils/slug';
import './AdminReviews.css';
import { Toggle } from '@/components/shadcn/toggle';

// Avaliação nova já sai publicada (Review.approved = true por padrão); aqui a
// loja oculta o que não deve aparecer. A tela antiga lia `data.reviews`, mas
// o servidor responde `data` — a lista vinha sempre vazia.
const FILTROS = [
  { value: '', label: 'Todas' },
  { value: 'true', label: 'Publicadas' },
  { value: 'false', label: 'Ocultas' },
];

export default function AdminReviews() {
  const [params, setParams] = useSearchParams();
  const filtro = FILTROS.some((f) => f.value === params.get('situacao')) ? params.get('situacao') : '';
  const pagina = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const [dados, setDados] = useState({ carregando: true, lista: [], total: 0, paginas: 1 });

  const mudar = (m) => setParams((a) => {
    const p = new URLSearchParams(a);
    Object.entries(m).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!('page' in m)) p.delete('page');
    return p;
  }, { replace: true });

  const carregar = useCallback(async () => {
    setDados((d) => ({ ...d, carregando: true }));
    try {
      const { data } = await api.get('/reviews', { params: { page: pagina, limit: 20, approved: filtro || undefined } });
      setDados({ carregando: false, lista: data.data || [], total: data.total || 0, paginas: data.pages || 1 });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar as avaliações.'));
      setDados((d) => ({ ...d, carregando: false }));
    }
  }, [pagina, filtro]);

  useEffect(() => { carregar(); }, [carregar]);

  const publicar = async (r, approved) => {
    try {
      await api.patch(`/reviews/${r.id}/approval`, { approved });
      toast.success(approved ? 'Avaliação publicada de novo.' : 'Avaliação oculta: saiu da página do produto e da nota média.');
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar a avaliação.'));
    }
  };

  const excluir = async (r) => {
    const ok = await confirmar({
      title: `Excluir a avaliação de ${r.user?.name || 'cliente'}?`,
      message: 'Ela some da página do produto e da nota média. Não dá para desfazer — para tirar do ar sem apagar, oculte.',
      confirmLabel: 'Excluir avaliação',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/reviews/${r.id}`);
      toast.success('Avaliação excluída.');
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir.'));
    }
  };

  const colunas = [
    {
      key: 'texto', label: 'Avaliação', render: (r) => (
        <div className="arv-texto">
          <Rating value={r.rating} showValue={false} size={14} />
          {r.title && <strong>{r.title}</strong>}
          {r.comment && <p>{r.comment}</p>}
        </div>
      ),
    },
    {
      key: 'produto', label: 'Produto', render: (r) => (r.Product
        ? <Link to={caminhoDoProduto(r.Product)} className="adm-link" target="_blank" rel="noopener noreferrer">{r.Product.name}</Link>
        : '—'),
    },
    {
      key: 'autor', label: 'Cliente', render: (r) => (
        <span className="adm-pessoa">
          <strong>{r.user?.name || 'Conta removida'}</strong>
          <small>{new Date(r.createdAt).toLocaleDateString('pt-BR')}{r.verified ? ' · compra confirmada' : ''}</small>
        </span>
      ),
    },
    {
      key: 'sit', label: 'Situação', render: (r) => (r.approved
        ? <span className="adm-estado is-ok"><CheckCircle size={16} aria-hidden="true" /> Publicada</span>
        : <span className="adm-estado is-pendente"><EyeSlash size={16} aria-hidden="true" /> Oculta</span>),
    },
    {
      key: 'acoes', label: '', render: (r) => (
        <span className="adm-acoes">
          <Button size="sm" variant="secondary" onClick={() => publicar(r, !r.approved)}>{r.approved ? 'Ocultar' : 'Publicar'}</Button>
          <Button variant="ghost" size="icon" className="adm-icone adm-perigo" onClick={() => excluir(r)} aria-label={`Excluir avaliação de ${r.user?.name || 'cliente'}`}>
            <Trash size={18} aria-hidden="true" />
          </Button>
        </span>
      ),
    },
  ];

  return (
    <AdminLayout title="Avaliações de produtos">
      <section className="admin-section">
        <div className="adm-barra">
          <div className="adm-filtros" role="group" aria-label="Filtrar avaliações">
            {FILTROS.map((f) => (
              <Toggle key={f.value || 'todas'} pressed={filtro === f.value} onPressedChange={() => mudar({ situacao: f.value })}>{f.label}</Toggle>
            ))}
          </div>
        </div>
        <p className="adm-nota">Avaliações novas aparecem na loja na hora. Oculte as que não devem ficar públicas.</p>
        <DataTable caption="Avaliações" columns={colunas} rows={dados.lista} loading={dados.carregando} empty="Nenhuma avaliação com esse filtro." />
        <div className="adm-rodape">
          {!(dados.carregando && dados.total === 0) && <span>{dados.total} {dados.total === 1 ? 'avaliação' : 'avaliações'}</span>}
          <Pagination page={pagina} totalPages={dados.paginas} onChange={(p) => mudar({ page: String(p) })} />
        </div>
      </section>
    </AdminLayout>
  );
}
