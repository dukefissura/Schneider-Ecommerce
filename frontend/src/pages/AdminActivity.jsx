import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import DataTable from '../components/admin/DataTable';
import { Pagination } from '../components/admin/Paginacao';
import { toast } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import { Toggle } from '@/components/shadcn/toggle';

const FILTROS = [
  { value: '', label: 'Tudo' },
  { value: 'alteracao', label: 'Alterações de admin' },
  { value: 'login', label: 'Entradas na conta' },
];

const RECURSOS = {
  products: 'produto', orders: 'pedido', categories: 'categoria', coupons: 'cupom', banners: 'banner',
  stock: 'estoque', 'store-settings': 'configurações da loja', shipping: 'frete', users: 'conta',
  reviews: 'avaliação', upload: 'imagem', 'product-images': 'foto de produto',
};

/** "PUT /api/orders/12/status" → "Mudou a situação do pedido 12". */
function descrever(acao) {
  if (acao === 'login') return 'Entrou na conta';
  const [metodo, caminho = ''] = acao.split(' ');
  const partes = caminho.replace(/^\/api\//, '').split('/').filter(Boolean);
  const recurso = RECURSOS[partes[0]] || partes[0] || 'item';
  const id = partes.find((p) => /^\d+$/.test(p));
  const sufixo = partes[partes.length - 1];
  if (partes[0] === 'orders' && sufixo === 'status') return `Mudou a situação do pedido ${id}`;
  if (partes[0] === 'orders' && sufixo === 'tracking') return `Editou o rastreio do pedido ${id}`;
  if (partes[0] === 'orders' && sufixo === 'payment-status') return `Mudou o pagamento do pedido ${id}`;
  if (partes[0] === 'products' && sufixo === 'bulk') return 'Alterou produtos em massa';
  if (partes[0] === 'products' && sufixo === 'import') return 'Importou planilha de produtos';
  if (partes[0] === 'products' && sufixo === 'duplicate') return `Duplicou o produto ${id}`;
  if (partes[0] === 'products' && partes.includes('images')) return `Mudou as fotos do produto ${id}`;
  if (partes[0] === 'stock' && sufixo === 'adjust') return 'Ajustou o estoque';
  if (partes[0] === 'users' && sufixo === 'role') return `Mudou o acesso da conta ${id}`;
  const verbo = { POST: 'Criou', PUT: 'Alterou', PATCH: 'Alterou', DELETE: 'Excluiu' }[metodo] || metodo;
  return `${verbo} ${recurso}${id ? ` ${id}` : ''}`;
}

export default function AdminActivity() {
  const [params, setParams] = useSearchParams();
  const tipo = FILTROS.some((f) => f.value === params.get('tipo')) ? params.get('tipo') : '';
  const pagina = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const [dados, setDados] = useState({ carregando: true, lista: [], total: 0, paginas: 1 });

  const mudar = (m) => setParams((a) => {
    const p = new URLSearchParams(a);
    Object.entries(m).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!('page' in m)) p.delete('page');
    return p;
  }, { replace: true });

  // A tela antiga lia `data.logs`; o servidor responde `data` — vinha vazia.
  const carregar = useCallback(async () => {
    setDados((d) => ({ ...d, carregando: true }));
    try {
      const { data } = await api.get('/activity-logs', { params: { page: pagina, limit: 30, tipo: tipo || undefined } });
      setDados({ carregando: false, lista: data.data || [], total: data.total || 0, paginas: data.pages || 1 });
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível carregar o registro.'));
      setDados((d) => ({ ...d, carregando: false }));
    }
  }, [pagina, tipo]);

  useEffect(() => { carregar(); }, [carregar]);

  const colunas = [
    { key: 'quando', label: 'Quando', render: (l) => new Date(l.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) },
    { key: 'quem', label: 'Quem', render: (l) => (l.admin ? <span className="adm-pessoa"><strong>{l.admin.name}</strong><small>{l.admin.email}</small></span> : 'Conta removida') },
    { key: 'oque', label: 'O quê', render: (l) => descrever(l.action) },
    { key: 'ip', label: 'IP', render: (l) => l.ip || '—' },
  ];

  return (
    <AdminLayout title="Registro de atividades">
      <section className="admin-section">
        <div className="adm-barra">
          <div className="adm-filtros" role="group" aria-label="Filtrar registro">
            {FILTROS.map((f) => (
              <Toggle key={f.value || 'tudo'} pressed={tipo === f.value} onPressedChange={() => mudar({ tipo: f.value })}>{f.label}</Toggle>
            ))}
          </div>
        </div>
        <p className="adm-nota">
          Entradas na conta (de clientes e admins) e alterações feitas no painel, com data, hora e IP. O conteúdo enviado não é gravado.
          Cada registro é apagado depois de 6 meses, como diz a Política de Privacidade.
        </p>
        <DataTable caption="Registro de atividades" columns={colunas} rows={dados.lista} loading={dados.carregando} empty="Nada registrado ainda." />
        <div className="adm-rodape">
          {!(dados.carregando && dados.total === 0) && <span>{dados.total} {dados.total === 1 ? 'registro' : 'registros'}</span>}
          <Pagination page={pagina} totalPages={dados.paginas} onChange={(p) => mudar({ page: String(p) })} />
        </div>
      </section>
    </AdminLayout>
  );
}
