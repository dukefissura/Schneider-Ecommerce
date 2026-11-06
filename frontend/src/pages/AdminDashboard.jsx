import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Package, Storefront, Timer, WarningCircle, XCircle } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import { BarrasHorizontais, ColunasPorDia } from '../components/admin/Graficos';
import Selo from '../components/admin/Selo';
import { Button } from '@/components/shadcn/button';
import { Skeleton } from '@/components/shadcn/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/shadcn/table';
import { Toggle } from '@/components/shadcn/toggle';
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

/** Mesmo desenho da folha: a página não pula quando os dados chegam. */
function Esqueleto() {
  return (
    <div className="ad-folha" role="status" aria-label="Carregando o painel">
      <div className="ad-s ad-s--inteira">
        <Skeleton className="ad-sk-titulo" />
        <Skeleton className="ad-sk-linha" />
        <Skeleton className="ad-sk-linha" />
        <Skeleton className="ad-sk-linha" />
      </div>
      <div className="ad-s">
        <Skeleton className="ad-sk-titulo" />
        <Skeleton className="ad-sk-grafico" />
      </div>
      <div className="ad-s ad-s--lado">
        <Skeleton className="ad-sk-titulo" />
        <Skeleton className="ad-sk-linha" />
        <Skeleton className="ad-sk-linha" />
        <Skeleton className="ad-sk-linha" />
      </div>
    </div>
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
      <div className="ad-periodos" role="group" aria-label="Período">
        {PERIODOS.map((p) => (
          <Toggle key={p.dias} pressed={dias === p.dias} onPressedChange={() => setDias(p.dias)}>
            Últimos {p.label}
          </Toggle>
        ))}
      </div>

      {erro && (
        <p className="ad-erro" role="alert">
          <WarningCircle size={18} aria-hidden="true" /> {erro} <Button variant="outline" className="ad-erro-acao" onClick={carregar}>Tentar de novo</Button>
        </p>
      )}

      {!dados && carregando && <Esqueleto />}

      {dados && (
        // Recarregando mantém o quadro anterior, atenuado: sem pulo de layout.
        <div className={`ad-folha${carregando ? ' is-loading' : ''}`} aria-busy={carregando || undefined}>
          <section className="ad-s ad-s--inteira" aria-labelledby="ad-fat">
            <h2 id="ad-fat" className="ad-titulo">Vendas pagas</h2>
            <Table className="ad-resumo">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Período</TableHead>
                  <TableHead scope="col" className="adm-num">Valor</TableHead>
                  <TableHead scope="col" className="adm-num">Pedidos</TableHead>
                  <TableHead scope="col">Comparação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableHead scope="row">Hoje</TableHead>
                  <TableCell className="adm-num" data-label="Valor">{formatarMoeda(dados.hoje.valor)}</TableCell>
                  <TableCell className="adm-num" data-label="Pedidos">{dados.hoje.pedidos}</TableCell>
                  <TableCell data-label="Comparação"><Variacao atual={dados.hoje.valor} anterior={dados.ontem.valor} rotulo="vs. ontem" /></TableCell>
                </TableRow>
                {/* O período escolhido é o que se lê primeiro: pesa pelo tipo, sem cor. */}
                <TableRow className="is-forte">
                  <TableHead scope="row">Últimos {dados.dias} dias</TableHead>
                  <TableCell className="adm-num" data-label="Valor">{formatarMoeda(dados.periodo.valor)}</TableCell>
                  <TableCell className="adm-num" data-label="Pedidos">{dados.periodo.pedidos.toLocaleString('pt-BR')}</TableCell>
                  <TableCell data-label="Comparação">
                    <Variacao atual={dados.periodo.valor} anterior={dados.periodoAnterior.valor} rotulo={`vs. ${dados.dias} dias anteriores`} />
                    {dados.periodoAnterior.pedidos > 0 && <small className="ad-anterior">{dados.periodoAnterior.pedidos.toLocaleString('pt-BR')} {dados.periodoAnterior.pedidos === 1 ? 'pedido' : 'pedidos'} no período anterior</small>}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableHead scope="row">Ticket médio</TableHead>
                  <TableCell className="adm-num" data-label="Valor">{formatarMoeda(dados.periodo.ticketMedio)}</TableCell>
                  {/* Traço só faz sentido na coluna: na ficha do celular, a linha some. */}
                  <TableCell className="adm-num ad-so-largo"><span aria-hidden="true">—</span><span className="visually-hidden">Não se aplica</span></TableCell>
                  <TableCell data-label="Como se calcula" className="ad-calculo">valor cobrado ÷ pedidos pagos</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </section>

          <section className="ad-s" aria-labelledby="ad-dia">
            <h2 id="ad-dia" className="ad-titulo">Vendas pagas por dia</h2>
            <ColunasPorDia dados={dados.vendasPorDia} formatarValor={formatarMoeda} rotulo={`Gráfico de vendas pagas por dia nos últimos ${dados.dias} dias`} />
          </section>

          <section className="ad-s ad-s--lado" aria-labelledby="ad-acao">
            <h2 id="ad-acao" className="ad-titulo">Precisa de ação</h2>
            <ul className="ad-acao">
              <li className="adm-linha">
                <Link to="/admin/orders?status=processing&pagamento=completed"><Package size={16} aria-hidden="true" /> Pagos para separar</Link>
                <strong>{dados.acao.aSeparar}</strong>
              </li>
              <li className="adm-linha">
                <Link to="/admin/orders?status=ready_for_pickup"><Storefront size={16} aria-hidden="true" /> Esperando retirada</Link>
                <strong>{dados.acao.prontosParaRetirada}</strong>
              </li>
              <li className="adm-linha">
                <Link to="/admin/orders?status=pending&pagamento=pending"><Timer size={16} aria-hidden="true" /> Aguardando pagamento</Link>
                <strong>{dados.acao.aguardandoPagamento}</strong>
              </li>
            </ul>
          </section>

          <section className="ad-s" aria-labelledby="ad-top">
            <h2 id="ad-top" className="ad-titulo">Produtos que mais venderam</h2>
            <BarrasHorizontais
              itens={dados.topProdutos.map((p) => ({ chave: String(p.id), nome: p.nome, valor: p.valor, detalhe: `${p.unidades} un.` }))}
              formatarValor={formatarMoeda}
              vazio="Nenhuma venda paga no período."
            />
          </section>

          <section className="ad-s ad-s--lado" aria-labelledby="ad-formas">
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
              total={totalFormas}
            />
            {dados.formasDePagamento.some((f) => f.forma === 'desconhecida') && (
              <p className="ad-nota">“Não informada”: pedidos pagos antes de o sistema registrar a forma informada pelo Mercado Pago.</p>
            )}
          </section>

          <section className="ad-s ad-s--inteira" aria-labelledby="ad-estoque">
            <div className="ad-titulo-linha">
              <h2 id="ad-estoque" className="ad-titulo">Estoque baixo</h2>
              <span className="ad-sub">{dados.estoqueBaixo.total} {dados.estoqueBaixo.total === 1 ? 'produto ativo chegou' : 'produtos ativos chegaram'} ao estoque mínimo</span>
            </div>
            {dados.estoqueBaixo.produtos.length === 0 ? (
              <p className="ad-sub">Nenhum produto ativo com estoque baixo.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Produto</TableHead>
                    <TableHead scope="col">Código</TableHead>
                    <TableHead scope="col" className="adm-num">Mínimo</TableHead>
                    <TableHead scope="col" className="adm-num">Estoque</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dados.estoqueBaixo.produtos.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{p.name}</TableCell>
                      <TableCell className="adm-codigo">{p.sku || '—'}</TableCell>
                      <TableCell className="adm-num">{p.minStock ?? dados.estoqueBaixo.padrao}</TableCell>
                      <TableCell className="adm-num">
                        {/* Estado com ícone e texto, nunca só cor. */}
                        {p.stock === 0
                          ? <Selo tone="danger" Icone={XCircle}>Esgotado</Selo>
                          : <Selo tone="warning" Icone={WarningCircle}>{p.stock} un.</Selo>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <Link to="/admin/stock?filtro=repor" className="ad-link">Ver tudo o que precisa repor</Link>
          </section>
        </div>
      )}
    </AdminLayout>
  );
}
