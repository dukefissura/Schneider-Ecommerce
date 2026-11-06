import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import CampoImagem from '../components/admin/CampoImagem';
import Button from '../components/admin/Botao';
import Modal from '../components/admin/Janela';
import { Input, Textarea } from '../components/admin/Campo';
import { toast, confirmar } from '../components/ui/feedback';
import { invalidarCategorias } from '../utils/useCategories';
import { mensagemDeErro } from '../utils/apiError';

function FormCategoria({ categoria, onFechar, onSalvo }) {
  const editando = Boolean(categoria?.id);
  // Sem "slug": o campo não existe no cadastro e o servidor o descartava em
  // silêncio. A foto entrou: a home mostra os departamentos com ela.
  const [form, setForm] = useState({ name: categoria?.name || '', description: categoria?.description || '', image: categoria?.image || '' });
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const salvar = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setErro('Informe o nome.'); return; }
    setSalvando(true);
    try {
      const corpo = { name: form.name.trim(), description: form.description.trim(), image: form.image || null };
      if (editando) await api.put(`/categories/${categoria.id}`, corpo);
      else await api.post('/categories', corpo);
      // A loja guarda as categorias em cache na sessão; sem isto o menu
      // continuaria com o nome antigo até recarregar a página.
      invalidarCategorias();
      toast.success(editando ? `Categoria “${corpo.name}” atualizada.` : `Categoria “${corpo.name}” criada.`);
      onSalvo();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar a categoria.'));
      setSalvando(false);
    }
  };

  return (
    <Modal
      open
      onClose={onFechar}
      size="md"
      title={editando ? `Editar “${categoria.name}”` : 'Nova categoria'}
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar}>Cancelar</Button>
          <Button type="submit" form="form-categoria" loading={salvando}>{editando ? 'Salvar' : 'Criar categoria'}</Button>
        </>
      )}
    >
      <form id="form-categoria" className="adm-form" onSubmit={salvar} noValidate>
        <Input label="Nome" value={form.name} onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setErro(''); }} error={erro || undefined} required />
        <Textarea label="Descrição" optional value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        <CampoImagem label="Foto do departamento" value={form.image} onChange={(url) => setForm((f) => ({ ...f, image: url }))} dica="Aparece no início da loja. Fundo claro, produto centralizado." />
      </form>
    </Modal>
  );
}

export default function AdminCategories() {
  const [dados, setDados] = useState({ carregando: true, lista: [] });
  const [editando, setEditando] = useState(null);

  const carregar = useCallback(async () => {
    setDados((d) => ({ ...d, carregando: true }));
    try {
      const { data } = await api.get('/categories');
      setDados({ carregando: false, lista: Array.isArray(data) ? data : data?.data || [] });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar as categorias.'));
      setDados((d) => ({ ...d, carregando: false }));
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const excluir = async (c) => {
    const ok = await confirmar({
      title: `Excluir a categoria “${c.name}”?`,
      message: 'Os produtos desta categoria ficam sem categoria (continuam na loja). Não dá para desfazer.',
      confirmLabel: 'Excluir categoria',
      danger: true,
    });
    if (!ok) return;
    try {
      const { data } = await api.delete(`/categories/${c.id}`);
      const n = data?.uncategorizedProducts;
      toast.success(`Categoria “${c.name}” excluída.${n ? ` ${n} ${n === 1 ? 'produto ficou' : 'produtos ficaram'} sem categoria.` : ''}`);
      invalidarCategorias();
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir a categoria.'));
    }
  };

  const colunas = [
    { key: 'foto', label: '', render: (c) => <span className="adm-foto">{c.image ? <img src={c.image} alt="" width={48} height={48} loading="lazy" /> : null}</span> },
    { key: 'name', label: 'Categoria', render: (c) => <span className="adm-pessoa"><strong>{c.name}</strong>{c.description && <small>{c.description}</small>}</span> },
    { key: 'produtos', label: '', render: (c) => <Link to={`/admin/products?categoria=${c.id}`} className="adm-link">Ver produtos</Link> },
    {
      key: 'acoes', label: '', render: (c) => (
        <span className="adm-acoes">
          <Button variant="ghost" size="icon" className="adm-icone" onClick={() => setEditando(c)} aria-label={`Editar ${c.name}`}><PencilSimple size={18} aria-hidden="true" /></Button>
          <Button variant="ghost" size="icon" className="adm-icone adm-perigo" onClick={() => excluir(c)} aria-label={`Excluir ${c.name}`}><Trash size={18} aria-hidden="true" /></Button>
        </span>
      ),
    },
  ];

  return (
    <AdminLayout title="Categorias">
      <section className="admin-section">
        <div className="adm-barra">
          <span className="adm-nota">{dados.lista.length} {dados.lista.length === 1 ? 'categoria' : 'categorias'}. Elas formam o menu e os departamentos da loja.</span>
          <Button iconLeft={<Plus size={18} />} onClick={() => setEditando({})}>Nova categoria</Button>
        </div>
        <DataTable caption="Categorias" columns={colunas} rows={dados.lista} loading={dados.carregando} empty="Nenhuma categoria cadastrada." />
      </section>
      {editando && <FormCategoria categoria={editando.id ? editando : null} onFechar={() => setEditando(null)} onSalvo={() => { setEditando(null); carregar(); }} />}
    </AdminLayout>
  );
}
