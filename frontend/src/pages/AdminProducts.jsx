import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Copy, DownloadSimple, House, PencilSimple, Plus, Trash, UploadSimple } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import FormularioProduto from '../components/admin/FormularioProduto';
import Button from '../components/admin/Botao';
import Modal from '../components/admin/Janela';
import { Input } from '../components/admin/Campo';
import { Pagination } from '../components/admin/Paginacao';
import { toast, confirmar } from '../components/ui/feedback';
import { getOptimizedImageUrl } from '../utils/imageOptimization';
import { mensagemDeErro } from '../utils/apiError';
import { formatarMoeda } from '../utils/format';
import { lerCsv } from '../utils/csv';
import './AdminProducts.css';
import { Switch } from '@/components/shadcn/switch';
import { NativeSelect } from '@/components/shadcn/native-select';

const POR_PAGINA = 25;

/** Prévia e confirmação das ações em massa (reajuste mostra antes/depois). */
function AcaoEmMassa({ acao, ids, categorias, onFechar, onFeito }) {
  const [percentual, setPercentual] = useState('');
  const [categoria, setCategoria] = useState('');
  const [previa, setPrevia] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  const corpo = () => ({
    ids,
    acao: acao.id,
    ...(acao.id === 'reajuste' && { percentual: Number(String(percentual).replace(',', '.')) }),
    ...(acao.id === 'categoria' && { categoryId: categoria === 'sem' ? null : Number(categoria) }),
  });

  const verPrevia = async () => {
    setErro('');
    setOcupado(true);
    try {
      const { data } = await api.post('/products/bulk', { ...corpo(), previa: true });
      setPrevia(data.mudancas);
    } catch (err) {
      setErro(mensagemDeErro(err, 'Não foi possível calcular a prévia.'));
    } finally {
      setOcupado(false);
    }
  };

  const aplicar = async () => {
    setOcupado(true);
    try {
      const { data } = await api.post('/products/bulk', corpo());
      toast.success(`${data.atualizados} ${data.atualizados === 1 ? 'produto atualizado' : 'produtos atualizados'}.`);
      onFeito();
    } catch (err) {
      setErro(mensagemDeErro(err, 'Não foi possível aplicar.'));
      setOcupado(false);
    }
  };

  const precisaPrevia = acao.id === 'reajuste';
  const pronto = (acao.id !== 'reajuste' || (percentual !== '' && Number(String(percentual).replace(',', '.')) !== 0))
    && (acao.id !== 'categoria' || categoria !== '');

  return (
    <Modal
      open
      onClose={onFechar}
      size={previa ? 'md' : 'sm'}
      title={`${acao.label} — ${ids.length} ${ids.length === 1 ? 'produto' : 'produtos'}`}
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar}>Cancelar</Button>
          {precisaPrevia && !previa
            ? <Button onClick={verPrevia} loading={ocupado} disabled={!pronto}>Ver prévia</Button>
            : <Button onClick={aplicar} loading={ocupado} disabled={!pronto} variant={acao.id === 'desativar' ? 'danger' : 'primary'}>Aplicar</Button>}
        </>
      )}
    >
      {acao.id === 'ativar' && <p className="apr-texto">Os produtos voltam a aparecer na loja.</p>}
      {acao.id === 'desativar' && <p className="apr-texto">Os produtos saem da loja (busca, listagem e página). Pedidos já feitos não mudam.</p>}
      {acao.id === 'categoria' && (
        <label className="apr-campo">
          <span>Nova categoria</span>
          <NativeSelect variante="campo" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Escolha</option>
            <option value="sem">Sem categoria</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </NativeSelect>
        </label>
      )}
      {acao.id === 'reajuste' && !previa && (
        <Input
          label="Reajuste (%)"
          type="number"
          step="0.1"
          inputMode="decimal"
          value={percentual}
          onChange={(e) => { setPercentual(e.target.value); setPrevia(null); }}
          hint="Positivo aumenta, negativo reduz. O cálculo é feito no servidor, ao centavo; você vê o resultado antes de aplicar."
        />
      )}
      {previa && (
        <div className="apr-previa">
          <p className="apr-texto">Reajuste de {percentual}%: confira antes de aplicar.</p>
          <table>
            <thead><tr><th scope="col">Produto</th><th scope="col" className="is-right">Hoje</th><th scope="col" className="is-right">Fica</th></tr></thead>
            <tbody>
              {previa.map((m) => (
                <tr key={m.id}><td>{m.nome}</td><td className="is-right">{formatarMoeda(m.de)}</td><td className="is-right"><strong>{formatarMoeda(m.para)}</strong></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {erro && <p className="apr-erro" role="alert">{erro}</p>}
    </Modal>
  );
}

/** Importação por planilha: lê o CSV no navegador, mostra a prévia do servidor. */
function Importacao({ linhas, nomeArquivo, onFechar, onFeito }) {
  const [previa, setPrevia] = useState(null);
  const [ocupado, setOcupado] = useState(true);

  useEffect(() => {
    api.post('/products/import', { linhas, previa: true })
      .then(({ data }) => setPrevia(data))
      .catch((err) => toast.error(mensagemDeErro(err, 'Não foi possível ler a planilha.')))
      .finally(() => setOcupado(false));
  }, [linhas]);

  const aplicar = async () => {
    setOcupado(true);
    try {
      const { data } = await api.post('/products/import', { linhas });
      toast.success(`${data.atualizados} ${data.atualizados === 1 ? 'produto atualizado' : 'produtos atualizados'} pela planilha.`);
      onFeito();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível importar.'));
      setOcupado(false);
    }
  };

  const desc = (m) => [
    m.para.price !== undefined && `preço ${formatarMoeda(m.de.price)} → ${formatarMoeda(m.para.price)}`,
    m.para.stock !== undefined && `estoque ${m.de.stock} → ${m.para.stock}`,
    m.para.active !== undefined && (m.para.active ? 'ativar' : 'desativar'),
  ].filter(Boolean).join(' · ');

  return (
    <Modal
      open
      onClose={onFechar}
      size="md"
      title={`Importar “${nomeArquivo}”`}
      description="Só atualiza produtos que já existem, achados pelo código (SKU): preço, estoque e ativo. Nada é criado."
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar}>Cancelar</Button>
          <Button onClick={aplicar} loading={ocupado} disabled={!previa || previa.mudancas.length === 0}>
            Aplicar {previa?.mudancas.length || 0} {previa?.mudancas.length === 1 ? 'mudança' : 'mudanças'}
          </Button>
        </>
      )}
    >
      {!previa && ocupado && <p className="apr-texto">Conferindo a planilha…</p>}
      {previa && (
        <div className="apr-previa">
          {previa.mudancas.length === 0 && <p className="apr-texto">Nenhuma mudança: a planilha está igual ao cadastro.</p>}
          {previa.mudancas.length > 0 && (
            <ul className="apr-lista">
              {previa.mudancas.map((m) => <li key={m.id}><strong>{m.sku}</strong> {m.nome}: {desc(m)}</li>)}
            </ul>
          )}
          {previa.erros.length > 0 && (
            <>
              <p className="apr-erro">{previa.erros.length} {previa.erros.length === 1 ? 'linha ignorada' : 'linhas ignoradas'}:</p>
              <ul className="apr-lista">
                {previa.erros.map((e) => <li key={`${e.linha}-${e.sku}`}>Linha {e.linha} ({e.sku || 'sem código'}): {e.motivo}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

const ACOES = [
  { id: 'ativar', label: 'Ativar' },
  { id: 'desativar', label: 'Desativar' },
  { id: 'categoria', label: 'Mudar categoria' },
  { id: 'reajuste', label: 'Reajustar preço' },
];

export default function AdminProducts() {
  const [params, setParams] = useSearchParams();
  const busca = params.get('q') || '';
  const status = ['ativos', 'inativos'].includes(params.get('status')) ? params.get('status') : '';
  const categoria = params.get('categoria') || '';
  const ordem = params.get('ordem') || '-createdAt';
  const pagina = Math.max(1, parseInt(params.get('page'), 10) || 1);

  const [termo, setTermo] = useState(busca);
  const [dados, setDados] = useState({ carregando: true, produtos: [], total: 0, paginas: 1, contagem: { ativos: 0, inativos: 0 } });
  const [categorias, setCategorias] = useState([]);
  const [destaques, setDestaques] = useState([]);
  const [selecionados, setSelecionados] = useState(new Set());
  const [editando, setEditando] = useState(null); // null | {} (novo) | produto
  const [acao, setAcao] = useState(null);
  const [importacao, setImportacao] = useState(null);
  const arquivoRef = useRef(null);

  const mudar = useCallback((m) => {
    setParams((atual) => {
      const p = new URLSearchParams(atual);
      Object.entries(m).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
      if (!('page' in m)) p.delete('page');
      return p;
    }, { replace: true });
  }, [setParams]);

  useEffect(() => {
    if (termo === busca) return undefined;
    const t = setTimeout(() => mudar({ q: termo.trim() }), 400);
    return () => clearTimeout(t);
  }, [termo, busca, mudar]);

  const carregar = useCallback(async () => {
    setDados((d) => ({ ...d, carregando: true }));
    try {
      const { data } = await api.get('/products/admin', {
        params: { page: pagina, limit: POR_PAGINA, q: busca || undefined, status: status || undefined, categoryId: categoria || undefined, sort: ordem },
      });
      setDados({ carregando: false, produtos: data.data || [], total: data.total || 0, paginas: data.pages || 1, contagem: data.contagem || { ativos: 0, inativos: 0 } });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar os produtos.'));
      setDados((d) => ({ ...d, carregando: false }));
    }
  }, [pagina, busca, status, categoria, ordem]);

  useEffect(() => { carregar(); }, [carregar]);

  // Atalho "n" (useAtalhosAdmin) chega aqui como ?novo=1.
  useEffect(() => {
    if (params.get('novo') !== '1') return;
    setEditando({});
    mudar({ novo: '' });
  }, [params, mudar]);
  // Trocar de filtro ou página limpa a seleção: ação em massa só no que se vê.
  useEffect(() => { setSelecionados(new Set()); }, [pagina, busca, status, categoria]);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategorias(Array.isArray(data) ? data : data?.data || [])).catch(() => {});
    api.get('/store-settings').then(({ data }) => {
      try { setDestaques(JSON.parse(data?.home_featured_product_ids || '[]').map(Number)); } catch { setDestaques([]); }
    }).catch(() => {});
  }, []);

  const alternarDestaque = async (p) => {
    const proximo = destaques.includes(p.id) ? destaques.filter((id) => id !== p.id) : [...destaques, p.id];
    try {
      await api.put('/store-settings', { home_featured_product_ids: JSON.stringify(proximo) });
      setDestaques(proximo);
      toast.success(proximo.includes(p.id) ? `“${p.name}” aparece nos destaques da home.` : `“${p.name}” saiu dos destaques da home.`);
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível alterar os destaques.'));
    }
  };

  const alternarAtivo = async (p) => {
    try {
      await api.put(`/products/${p.id}`, { active: !p.active });
      toast.success(p.active ? `“${p.name}” saiu da loja.` : `“${p.name}” voltou para a loja.`);
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível mudar o produto.'));
    }
  };

  const duplicar = async (p) => {
    try {
      const { data } = await api.post(`/products/${p.id}/duplicate`);
      toast.success(`Cópia criada (inativa, estoque zero): “${data.product.name}”.`);
      setEditando(data.product);
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível duplicar.'));
    }
  };

  const excluir = async (p) => {
    const ok = await confirmar({
      title: `Excluir o produto “${p.name}”?`,
      message: 'Ele sai da loja e do cadastro, com as fotos. Não dá para desfazer. Produto que já foi vendido não pode ser excluído — desative em vez disso.',
      confirmLabel: 'Excluir produto',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/products/${p.id}`);
      toast.success(`“${p.name}” excluído.`);
      carregar();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível excluir.'), err.response?.data?.code === 'PRODUTO_VENDIDO'
        ? { action: { label: 'Desativar', onClick: () => alternarAtivo(p) } }
        : undefined);
    }
  };

  const exportar = async () => {
    try {
      const { data } = await api.get('/products/admin/export.csv', { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `produtos-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível exportar.'));
    }
  };

  const lerArquivo = async (arquivo) => {
    if (!arquivo) return;
    const linhas = lerCsv(await arquivo.text());
    if (linhas.length === 0 || !('sku' in linhas[0])) {
      toast.error('A planilha precisa de uma coluna “sku” (use a exportação como modelo).');
      return;
    }
    setImportacao({ linhas, nome: arquivo.name });
  };

  const colunas = [
    {
      key: 'foto', label: '', render: (p) => (
        <span className="adm-foto">{p.image ? <img src={getOptimizedImageUrl(p.image, { width: 96 })} alt="" width={48} height={48} loading="lazy" /> : null}</span>
      ),
    },
    {
      key: 'name', label: 'Produto', sortable: true, render: (p) => (
        <button type="button" className="apr-nome" onClick={() => setEditando(p)}>
          {p.name}
          <small>{p.sku || 'sem código'}{p.Category ? ` · ${p.Category.name}` : ' · sem categoria'}</small>
        </button>
      ),
    },
    { key: 'price', label: 'Preço', sortable: true, align: 'right', render: (p) => formatarMoeda(p.price) },
    { key: 'stock', label: 'Estoque', sortable: true, align: 'right', render: (p) => <span className={p.stock <= 0 ? 'apr-zero' : undefined}>{p.stock}</span> },
    {
      key: 'ativo', label: 'Na loja', render: (p) => (
        <label className="adm-chave">
          <Switch checked={p.active} onCheckedChange={() => alternarAtivo(p)} aria-label={`${p.name} na loja`} />
          <span aria-hidden="true">{p.active ? 'Sim' : 'Não'}</span>
        </label>
      ),
    },
    {
      key: 'home', label: 'Destaque', render: (p) => (
        <Button
          variant="ghost"
          size="icon"
          className={`adm-icone${destaques.includes(p.id) ? ' is-on' : ''}`}
          aria-pressed={destaques.includes(p.id)}
          onClick={() => alternarDestaque(p)}
          aria-label={`${p.name} nos destaques da home`}
          title="Destaque na home"
        >
          <House size={18} weight={destaques.includes(p.id) ? 'fill' : 'regular'} aria-hidden="true" />
        </Button>
      ),
    },
    {
      key: 'acoes', label: '', render: (p) => (
        <span className="adm-acoes">
          <Button variant="ghost" size="icon" className="adm-icone" onClick={() => setEditando(p)} aria-label={`Editar ${p.name}`} title="Editar"><PencilSimple size={18} aria-hidden="true" /></Button>
          <Button variant="ghost" size="icon" className="adm-icone" onClick={() => duplicar(p)} aria-label={`Duplicar ${p.name}`} title="Duplicar"><Copy size={18} aria-hidden="true" /></Button>
          <Button variant="ghost" size="icon" className="adm-icone adm-perigo" onClick={() => excluir(p)} aria-label={`Excluir ${p.name}`} title="Excluir"><Trash size={18} aria-hidden="true" /></Button>
        </span>
      ),
    },
  ];

  const [campoOrdem, dir] = ordem.startsWith('-') ? [ordem.slice(1), 'desc'] : [ordem, 'asc'];

  return (
    <AdminLayout title="Produtos">
      <section className="admin-section apr">
        <div className="apr-topo">
          <nav className="apr-abas" aria-label="Filtrar por situação">
            {[
              { v: '', l: 'Todos', n: dados.contagem.ativos + dados.contagem.inativos },
              { v: 'ativos', l: 'Na loja', n: dados.contagem.ativos },
              { v: 'inativos', l: 'Fora da loja', n: dados.contagem.inativos },
            ].map((a) => (
              <button key={a.v || 'todos'} type="button" className={`apr-aba${status === a.v ? ' is-active' : ''}`} aria-pressed={status === a.v} onClick={() => mudar({ status: a.v })}>
                {a.l} <span className="apr-aba-n">{a.n}</span>
              </button>
            ))}
          </nav>
          <div className="apr-botoes">
            <Button variant="ghost" size="sm" iconLeft={<DownloadSimple size={16} />} onClick={exportar}>Exportar planilha</Button>
            <Button variant="ghost" size="sm" iconLeft={<UploadSimple size={16} />} onClick={() => arquivoRef.current?.click()}>Importar planilha</Button>
            <input ref={arquivoRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { lerArquivo(e.target.files?.[0]); e.target.value = ''; }} />
            <Button iconLeft={<Plus size={18} />} onClick={() => setEditando({})}>Novo produto</Button>
          </div>
        </div>

        <div className="apr-filtros">
          <Input label="Buscar" type="search" placeholder="Nome ou código" value={termo} onChange={(e) => setTermo(e.target.value)} className="apr-busca" />
          <label className="apr-campo">
            <span>Categoria</span>
            <NativeSelect variante="campo" value={categoria} onChange={(e) => mudar({ categoria: e.target.value })}>
              <option value="">Todas</option>
              <option value="sem">Sem categoria</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </NativeSelect>
          </label>
        </div>

        {selecionados.size > 0 && (
          <div className="apr-massa" role="region" aria-label="Ações nos selecionados">
            <strong>{selecionados.size} {selecionados.size === 1 ? 'selecionado' : 'selecionados'}</strong>
            {ACOES.map((a) => <Button key={a.id} size="sm" variant="secondary" onClick={() => setAcao(a)}>{a.label}</Button>)}
            <Button size="sm" variant="ghost" onClick={() => setSelecionados(new Set())}>Limpar seleção</Button>
          </div>
        )}

        <DataTable
          caption="Produtos"
          columns={colunas}
          rows={dados.produtos}
          loading={dados.carregando}
          sort={{ key: campoOrdem === 'createdAt' ? '' : campoOrdem, dir }}
          onSort={({ key, dir: d }) => mudar({ ordem: d === 'desc' ? `-${key}` : key })}
          selected={selecionados}
          onSelectionChange={setSelecionados}
          rowLabel={(p) => p.name}
          empty={busca || status || categoria ? 'Nenhum produto com esses filtros.' : 'Nenhum produto cadastrado ainda.'}
        />

        <div className="adm-rodape">
          {!(dados.carregando && dados.total === 0) && <span>{dados.total} {dados.total === 1 ? 'produto' : 'produtos'}</span>}
          <Pagination page={pagina} totalPages={dados.paginas} onChange={(p) => mudar({ page: String(p) })} />
        </div>
      </section>

      {editando && (
        <FormularioProduto
          produto={editando.id ? editando : null}
          categorias={categorias}
          onFechar={() => setEditando(null)}
          onSalvo={() => { setEditando(null); carregar(); }}
        />
      )}
      {acao && (
        <AcaoEmMassa
          acao={acao}
          ids={[...selecionados]}
          categorias={categorias}
          onFechar={() => setAcao(null)}
          onFeito={() => { setAcao(null); setSelecionados(new Set()); carregar(); }}
        />
      )}
      {importacao && (
        <Importacao
          linhas={importacao.linhas}
          nomeArquivo={importacao.nome}
          onFechar={() => setImportacao(null)}
          onFeito={() => { setImportacao(null); carregar(); }}
        />
      )}
    </AdminLayout>
  );
}
