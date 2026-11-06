import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import CampoImagem from '../components/admin/CampoImagem';
import Button from '../components/admin/Botao';
import Modal from '../components/admin/Janela';
import { Input } from '../components/admin/Campo';
import { Checkbox } from '../components/admin/Escolha';
import { toast, confirmar } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import './AdminBanners.css';
import { Switch } from '@/components/shadcn/switch';

// Banner largo: estreito demais fica ilegível no carrossel do desktop.
const validarBanner = ({ largura, altura }) => {
  const proporcao = largura / altura;
  if (altura < 300) return `A imagem tem ${altura}px de altura; o mínimo é 300px.`;
  if (proporcao < 3 || proporcao > 7) return `Proporção ${proporcao.toFixed(1)}:1 (${largura}×${altura}px). Use entre 3:1 e 7:1 — por exemplo 1920×350 ou 1200×300.`;
  return null;
};

/**
 * Só os campos que o carrossel usa: imagem, descrição (vira o texto
 * alternativo) e link. "Subtítulo" e "texto do botão" eram editáveis mas não
 * apareciam em lugar nenhum da loja.
 */
function FormBanner({ banner, total, onFechar, onSalvo }) {
  const editando = Boolean(banner?.id);
  const [form, setForm] = useState({
    title: banner?.title || '',
    imageUrl: banner?.imageUrl || '',
    linkUrl: banner?.linkUrl || '',
    isActive: banner?.isActive !== false,
  });
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  const salvar = async (e) => {
    e.preventDefault();
    const novos = {};
    if (!form.title.trim()) novos.title = 'Descreva o banner (quem não vê a imagem ouve este texto).';
    if (!form.imageUrl) novos.imageUrl = 'Envie a imagem.';
    const link = form.linkUrl.trim();
    if (link && !link.startsWith('/') && !/^https?:\/\//i.test(link)) novos.linkUrl = 'Use um endereço da loja (/products…) ou um link começando com https://.';
    setErros(novos);
    if (Object.keys(novos).length) return;
    setSalvando(true);
    try {
      const corpo = { title: form.title.trim(), imageUrl: form.imageUrl, linkUrl: link || null, isActive: form.isActive };
      if (editando) await api.put(`/banners/${banner.id}`, corpo);
      else await api.post('/banners', { ...corpo, position: total });
      toast.success(editando ? 'Banner atualizado.' : 'Banner criado.');
      onSalvo();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar o banner.'));
      setSalvando(false);
    }
  };

  return (
    <Modal
      open
      onClose={onFechar}
      size="md"
      title={editando ? 'Editar banner' : 'Novo banner'}
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar}>Cancelar</Button>
          <Button type="submit" form="form-banner" loading={salvando}>{editando ? 'Salvar' : 'Criar banner'}</Button>
        </>
      )}
    >
      <form id="form-banner" className="adm-form" onSubmit={salvar} noValidate>
        <CampoImagem
          label="Imagem"
          obrigatorio
          value={form.imageUrl}
          onChange={(url) => { setForm((f) => ({ ...f, imageUrl: url })); setErros((x) => ({ ...x, imageUrl: undefined })); }}
          validar={validarBanner}
          dica="Largura 3 a 7 vezes a altura, altura de pelo menos 300px (ex.: 1920×350). Aparece só no computador; no celular a loja mostra um título em texto."
        />
        {erros.imageUrl && <p className="adm-erro" role="alert">{erros.imageUrl}</p>}
        <Input label="Descrição da imagem" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={erros.title} hint="O que o banner diz, em texto. É o que o leitor de tela lê e o que aparece se a imagem não carregar." required />
        <Input label="Link" optional value={form.linkUrl} onChange={(e) => setForm((f) => ({ ...f, linkUrl: e.target.value }))} error={erros.linkUrl} placeholder="/products?categoryId=2" hint="Para onde vai quem clicar. Vazio leva aos produtos." />
        <Checkbox label="Aparece na loja" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
      </form>
    </Modal>
  );
}

export default function AdminBanners() {
  const [dados, setDados] = useState({ carregando: true, lista: [] });
  const [editando, setEditando] = useState(null);

  const carregar = useCallback(async () => {
    setDados((d) => ({ ...d, carregando: true }));
    try {
      const { data } = await api.get('/banners');
      const lista = Array.isArray(data) ? data : data?.banners || [];
      setDados({ carregando: false, lista: lista.sort((a, b) => (a.position ?? 0) - (b.position ?? 0)) });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar os banners.'));
      setDados((d) => ({ ...d, carregando: false }));
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  // Troca a posição com o vizinho e regrava as posições 0..n em sequência
  // (posições repetidas deixavam a ordem do carrossel imprevisível).
  const mover = async (i, delta) => {
    const lista = [...dados.lista];
    const j = i + delta;
    if (j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    setDados((d) => ({ ...d, lista }));
    try {
      await Promise.all(lista.map((b, pos) => (b.position === pos ? null : api.put(`/banners/${b.id}`, { position: pos }))));
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível mudar a ordem.'));
      carregar();
    }
  };

  const alternar = async (b) => {
    try {
      await api.put(`/banners/${b.id}`, { isActive: !b.isActive });
      toast.success(b.isActive ? 'Banner tirado da loja.' : 'Banner de volta na loja.');
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar o banner.'));
    }
  };

  const excluir = async (b) => {
    const ok = await confirmar({
      title: `Excluir o banner “${b.title}”?`,
      message: 'Ele sai da página inicial na hora. Não dá para desfazer — para pausar, desligue.',
      confirmLabel: 'Excluir banner',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/banners/${b.id}`);
      toast.success('Banner excluído.');
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir.'));
    }
  };

  const colunas = [
    {
      key: 'ordem', label: 'Ordem', render: (b) => {
        const i = dados.lista.indexOf(b);
        return (
          <span className="adm-acoes">
            <Button variant="ghost" size="icon" className="adm-icone" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir “${b.title}”`}><ArrowUp size={16} aria-hidden="true" /></Button>
            <Button variant="ghost" size="icon" className="adm-icone" onClick={() => mover(i, 1)} disabled={i === dados.lista.length - 1} aria-label={`Descer “${b.title}”`}><ArrowDown size={16} aria-hidden="true" /></Button>
          </span>
        );
      },
    },
    { key: 'img', label: 'Banner', render: (b) => <img src={b.imageUrl} alt="" className="ab-miniatura" loading="lazy" /> },
    { key: 'title', label: 'Descrição', render: (b) => <span className="adm-pessoa"><strong>{b.title}</strong><small>{b.linkUrl || '/products'}</small></span> },
    {
      key: 'ativo', label: 'Na loja', render: (b) => (
        <label className="adm-chave">
          <Switch checked={b.isActive} onCheckedChange={() => alternar(b)} aria-label={`“${b.title}” na loja`} />
          <span aria-hidden="true">{b.isActive ? 'Sim' : 'Não'}</span>
        </label>
      ),
    },
    {
      key: 'acoes', label: '', render: (b) => (
        <span className="adm-acoes">
          <Button variant="ghost" size="icon" className="adm-icone" onClick={() => setEditando(b)} aria-label={`Editar “${b.title}”`}><PencilSimple size={18} aria-hidden="true" /></Button>
          <Button variant="ghost" size="icon" className="adm-icone adm-perigo" onClick={() => excluir(b)} aria-label={`Excluir “${b.title}”`}><Trash size={18} aria-hidden="true" /></Button>
        </span>
      ),
    },
  ];

  return (
    <AdminLayout title="Banners da home">
      <section className="admin-section">
        <div className="adm-barra">
          <span className="adm-nota adm-titulo-secao--solto">O carrossel do topo da loja, na ordem abaixo. Troca sozinho e para quando o cliente passa o mouse.</span>
          <Button iconLeft={<Plus size={18} />} onClick={() => setEditando({})}>Novo banner</Button>
        </div>
        <DataTable caption="Banners" columns={colunas} rows={dados.lista} loading={dados.carregando} empty="Nenhum banner: a loja abre com um título em texto." />
      </section>
      {editando && <FormBanner banner={editando.id ? editando : null} total={dados.lista.length} onFechar={() => setEditando(null)} onSalvo={() => { setEditando(null); carregar(); }} />}
    </AdminLayout>
  );
}
