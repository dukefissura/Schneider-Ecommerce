import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Package, Storefront, Timer, WarningCircle } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import { BarrasHorizontais, ColunasPorDia } from '../components/admin/Graficos';
import Button from '../components/ui/Button';
import { mensagemDeErro } from '../utils/apiError';
import { formatarMoeda } from '../utils/format';
import './AdminDashboard.css';

const PERIODOS = [
  { dias: 7, label: '7 dias' },
  { dias: 30, label: '30 dias' },
  { dias: 90, label: '90 dias' },
];

const FORMAS = {
  pix: 'PIX',
  credit_card: 'Cartão de crédito',
  debit_card: 'Cartão de débito',
  boleto: 'Boleto',
  account_money: 'Saldo Mercado Pago',
  desconhecida: 'Não informada',
};

/** Variação contra o período anterior; sem base de comparação, não inventa %. */
function Variacao({ atual, anterior, rotulo }) {
  if (!anterior) return <span className="ad-delta">{rotulo}: sem venda para comparar</span>;
  const pct = ((atual - anterior) / anterior) * 100;
  const sobe = pct >= 0;
  const Icone = sobe ? ArrowUp : ArrowDown;
  return (
    <span className={`ad-delta ${sobe ? 'is-up' : 'is-down'}`}>
      <Icone size={14} weight="bold" aria-hidden="true" />
      {sobe ? '+' : '−'}{Math.abs(pct).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}% {rotulo}
    </span>
  );
}

export default function AdminDashboard() {
  const [dias, setDias] = useState(30);
  const [estado, setEstado] = useState({ carregando: true, erro: '', dados: null });

  const carregar = useCallback(async () => {
    setEstado((e) => ({ ...e, carregando: true, erro: '' }));
    try {
      const { data } = await api.get('/reports/painel', { params: { dias } });
      setEstado({ carregando: false, erro: '', dados: data });
    } catch (err) {
      setEstado((e) => ({ ...e, carregando: false, erro: mensagemDeErro(err, 'Não foi possível carregar o painel.') }));
    }
  }, [dias]);

  useEffect(() => { carregar(); }, [carregar]);

  const { dados, carregando, erro } = estado;
  const totalFormas = dados?.formasDePagamento.reduce((s, f) => s + f.valor, 0) || 0;

  return (
    <AdminLayout title="Painel">
      {/* Um filtro, uma linha, acima de tudo que ele recorta. */}
      <div className="ad-filtro" role="group" aria-label="Período">
        {PERIODOS.map((p) => (
          <button
            key={p.dias}
            type="button"
            className={`ad-periodo${dias === p.dias ? ' is-active' : ''}`}
            aria-pressed={dias === p.dias}
            onClick={() => setDias(p.dias)}
          >
            Últimos {p.label}
          </button>
        ))}
      </div>

      {erro && (
        <p className="ad-erro" role="alert">
          <WarningCircle size={18} aria-hidden="true" /> {erro} <Button size="sm" variant="secondary" onClick={carregar}>Tentar de novo</Button>
        </p>
      )}

      {dados && (
        // Recarregando mantém o quadro anterior, atenuado: sem pulo de layout.
        <div className={`ad-grade${carregando ? ' is-loading' : ''}`} aria-busy={carregando || undefined}>
          <section className="ad-cartao ad-hero" aria-labelledby="ad-fat">
            <h2 id="ad-fat" className="ad-rotulo">Vendas pagas nos últimos {dados.dias} dias</h2>
            <p className="ad-hero-valor">{formatarMoeda(dados.periodo.valor)}</p>
            <p className="ad-sub">
              {dados.periodo.pedidos.toLocaleString('pt-BR')} {dados.periodo.pedidos === 1 ? 'pedido pago' : 'pedidos pagos'}
              {dados.periodoAnterior.pedidos > 0 && ` (${dados.periodoAnterior.pedidos.toLocaleString('pt-BR')} no período anterior)`}
            </p>
            <Variacao atual={dados.periodo.valor} anterior={dados.periodoAnterior.valor} rotulo={`vs. ${dados.dias} dias anteriores`} />
          </section>

          <section className="ad-cartao" aria-labelledby="ad-hoje">
            <h2 id="ad-hoje" className="ad-rotulo">Hoje</h2>
            <p className="ad-valor">{formatarMoeda(dados.hoje.valor)}</p>
            <p className="ad-sub">{dados.hoje.pedidos} {dados.hoje.pedidos === 1 ? 'pedido pago' : 'pedidos pagos'}</p>
            <Variacao atual={dados.hoje.valor} anterior={dados.ontem.valor} rotulo="vs. ontem" />
          </section>

          <section className="ad-cartao" aria-labelledby="ad-ticket">
            <h2 id="ad-ticket" className="ad-rotulo">Ticket médio</h2>
            <p className="ad-valor">{formatarMoeda(dados.periodo.ticketMedio)}</p>
            <p className="ad-sub">valor cobrado ÷ pedidos pagos</p>
          </section>

          <section className="ad-cartao ad-largo" aria-labelledby="ad-dia">
            <h2 id="ad-dia" className="ad-titulo">Vendas pagas por dia</h2>
            <ColunasPorDia dados={dados.vendasPorDia} formatarValor={formatarMoeda} rotulo={`Gráfico de vendas pagas por dia nos últimos ${dados.dias} dias`} />
          </section>

          <section className="ad-cartao ad-acao" aria-labelledby="ad-acao">
            <h2 id="ad-acao" className="ad-titulo">Precisa de ação</h2>
            <ul>
              <li>
                <Link to="/admin/orders?status=processing&pagamento=completed"><Package size={20} aria-hidden="true" /> Pagos para separar</Link>
                <strong>{dados.acao.aSeparar}</strong>
              </li>
              <li>
                <Link to="/admin/orders?status=ready_for_pickup"><Storefront size={20} aria-hidden="true" /> Esperando retirada</Link>
                <strong>{dados.acao.prontosParaRetirada}</strong>
              </li>
              <li>
                <Link to="/admin/orders?status=pending&pagamento=pending"><Timer size={20} aria-hidden="true" /> Aguardando pagamento</Link>
                <strong>{dados.acao.aguardandoPagamento}</strong>
              </li>
            </ul>
          </section>

          <section className="ad-cartao ad-meio" aria-labelledby="ad-top">
            <h2 id="ad-top" className="ad-titulo">Produtos que mais venderam</h2>
            <BarrasHorizontais
              itens={dados.topProdutos.map((p) => ({ chave: String(p.id), nome: p.nome, valor: p.valor, detalhe: `${p.unidades} un.` }))}
              formatarValor={formatarMoeda}
              vazio="Nenhuma venda paga no período."
            />
          </section>

          <section className="ad-cartao ad-meio" aria-labelledby="ad-formas">
            <h2 id="ad-formas" className="ad-titulo">Formas de pagamento</h2>
            <BarrasHorizontais
              itens={dados.formasDePagamento.map((f) => ({
                chave: f.forma,
                nome: FORMAS[f.forma] || f.forma,
                valor: f.valor,
                detalhe: `${f.pedidos} ${f.pedidos === 1 ? 'pedido' : 'pedidos'} · ${totalFormas ? Math.round((f.valor / totalFormas) * 100) : 0}%`,
              }))}
              formatarValor={formatarMoeda}
              vazio="Nenhuma venda paga no período."
            />
            {dados.formasDePagamento.some((f) => f.forma === 'desconhecida') && (
              <p className="ad-nota">“Não informada”: pedidos pagos antes de o sistema registrar a forma informada pelo Mercado Pago.</p>
            )}
          </section>

          <section className="ad-cartao ad-inteiro" aria-labelledby="ad-estoque">
            <div className="ad-titulo-linha">
              <h2 id="ad-estoque" className="ad-titulo">Estoque baixo</h2>
              <span className="ad-sub">{dados.estoqueBaixo.total} {dados.estoqueBaixo.total === 1 ? 'produto ativo chegou' : 'produtos ativos chegaram'} ao estoque mínimo</span>
            </div>
            {dados.estoqueBaixo.produtos.length === 0 ? (
              <p className="ad-sub">Nenhum produto ativo com estoque baixo.</p>
            ) : (
              <table className="ad-tabela">
                <thead><tr><th scope="col">Produto</th><th scope="col">Código</th><th scope="col" className="is-right">Mínimo</th><th scope="col" className="is-right">Estoque</th></tr></thead>
                <tbody>
                  {dados.estoqueBaixo.produtos.map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{p.sku || '—'}</td>
                      <td className="is-right">{p.minStock ?? dados.estoqueBaixo.padrao}</td>
                      <td className="is-right">
                        {/* Estado com ícone e texto, nunca só cor. */}
                        <span className={`ad-estoque${p.stock === 0 ? ' is-zero' : ''}`}>
                          <WarningCircle size={16} aria-hidden="true" /> {p.stock === 0 ? 'Esgotado' : `${p.stock} un.`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <Link to="/admin/stock?filtro=repor" className="ad-link">Ver tudo o que precisa repor</Link>
          </section>
        </div>
      )}

      {!dados && carregando && <p className="ad-sub ad-carregando">Carregando o painel…</p>}
    </AdminLayout>
  );
}
