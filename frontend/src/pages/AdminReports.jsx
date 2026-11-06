import { useCallback, useEffect, useState } from 'react';
import { DownloadSimple, WarningCircle } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import { BarrasHorizontais, ColunasPorDia } from '../components/admin/Graficos';
import Button from '../components/admin/Botao';
import { mensagemDeErro } from '../utils/apiError';
import { formatarMoeda } from '../utils/format';
import { STATUS_PEDIDO } from '../utils/pedidos';
import { baixarCsv, escreverCsv, numeroCsv } from '../utils/csv';
import './AdminDashboard.css';
import './AdminReports.css';

/*
 * O painel responde "como está a semana"; aqui fica o recorte longo, por mês
 * ou por ano, com a planilha para a contabilidade. Mesmas regras do painel:
 * venda = pedido pago e não cancelado, valor = o que o cliente pagou (com o
 * desconto do PIX), datas no horário de Brasília. A tela antiga somava o
 * total cheio e pintava cada situação com uma cor inventada.
 */

const AGRUPAR = [
  { id: 'mes', label: 'Últimos 12 meses' },
  { id: 'ano', label: 'Por ano' },
];

const mesCurto = (chave) => new Date(`${chave}-15T12:00:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
const mesLongo = (chave) => new Date(`${chave}-15T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

const PERIODOS = {
  mes: { curto: mesCurto, longo: mesLongo, completo: mesLongo, coluna: 'Mês' },
  ano: { curto: (a) => a, longo: (a) => a, completo: (a) => a, coluna: 'Ano' },
};

export default function AdminReports() {
  const [agrupar, setAgrupar] = useState('mes');
  const [estado, setEstado] = useState({ carregando: true, erro: '', dados: null });

  const carregar = useCallback(async () => {
    setEstado((e) => ({ ...e, carregando: true, erro: '' }));
    try {
      const { data } = await api.get('/reports/relatorio', { params: { agrupar } });
      setEstado({ carregando: false, erro: '', dados: data });
    } catch (err) {
      setEstado((e) => ({ ...e, carregando: false, erro: mensagemDeErro(err, 'Não foi possível carregar o relatório.') }));
    }
  }, [agrupar]);

  useEffect(() => { carregar(); }, [carregar]);

  const { dados, carregando, erro } = estado;
  const periodo = PERIODOS[dados?.agrupar || agrupar];
  const recorte = dados?.agrupar === 'ano' ? 'desde a primeira venda' : 'nos últimos 12 meses';

  const exportar = () => {
    const linhas = dados.serie.map((s) => [periodo.completo(s.periodo), s.pedidos, numeroCsv(s.valor)]);
    const csv = escreverCsv([periodo.coluna, 'Pedidos pagos', 'Valor recebido (R$)'], linhas);
    baixarCsv(`vendas-${dados.agrupar === 'ano' ? 'por-ano' : 'por-mes'}-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  const totalPedidos = dados?.porStatus.reduce((s, l) => s + l.pedidos, 0) || 0;

  return (
    <AdminLayout title="Relatórios">
      <div className="rel-barra">
        <div className="ad-filtro" role="group" aria-label="Período">
          {AGRUPAR.map((a) => (
            <button key={a.id} type="button" className={`ad-periodo${agrupar === a.id ? ' is-active' : ''}`} aria-pressed={agrupar === a.id} onClick={() => setAgrupar(a.id)}>
              {a.label}
            </button>
          ))}
        </div>
        <Button variant="secondary" size="sm" iconLeft={<DownloadSimple size={16} />} onClick={exportar} disabled={!dados || carregando}>
          Baixar planilha
        </Button>
      </div>

      {erro && (
        <p className="ad-erro" role="alert">
          <WarningCircle size={18} aria-hidden="true" /> {erro} <Button size="sm" variant="secondary" onClick={carregar}>Tentar de novo</Button>
        </p>
      )}

      {!dados && carregando && <p className="ad-sub">Carregando…</p>}

      {dados && (
        <div className={`ad-grade${carregando ? ' is-loading' : ''}`} aria-busy={carregando || undefined}>
          <section className="ad-cartao ad-hero" aria-labelledby="rel-total">
            <h2 id="rel-total" className="ad-rotulo">Vendas pagas {recorte}</h2>
            <p className="ad-hero-valor">{formatarMoeda(dados.totais.valor)}</p>
            <p className="ad-sub">{dados.totais.pedidos.toLocaleString('pt-BR')} {dados.totais.pedidos === 1 ? 'pedido pago' : 'pedidos pagos'}</p>
          </section>

          <section className="ad-cartao" aria-labelledby="rel-ticket">
            <h2 id="rel-ticket" className="ad-rotulo">Ticket médio</h2>
            <p className="ad-valor">{formatarMoeda(dados.totais.ticketMedio)}</p>
            <p className="ad-sub">valor recebido ÷ pedidos pagos</p>
          </section>

          <section className="ad-cartao" aria-labelledby="rel-conversao">
            <h2 id="rel-conversao" className="ad-rotulo">Pedidos feitos</h2>
            <p className="ad-valor">{totalPedidos.toLocaleString('pt-BR')}</p>
            <p className="ad-sub">
              {totalPedidos ? `${Math.round((dados.totais.pedidos / totalPedidos) * 100)}% viraram venda paga` : 'nenhum pedido no período'}
            </p>
          </section>

          <section className="ad-cartao ad-largo" aria-labelledby="rel-serie">
            <h2 id="rel-serie" className="ad-titulo">Vendas pagas por {periodo.coluna.toLowerCase()}</h2>
            <ColunasPorDia
              dados={dados.serie.map((s) => ({ dia: s.periodo, valor: s.valor, pedidos: s.pedidos }))}
              formatarValor={formatarMoeda}
              rotulo={`Gráfico de vendas pagas por ${periodo.coluna.toLowerCase()} ${recorte}`}
              periodo={periodo}
            />
          </section>

          <section className="ad-cartao" aria-labelledby="rel-status">
            <h2 id="rel-status" className="ad-titulo">Situação dos pedidos</h2>
            <BarrasHorizontais
              itens={dados.porStatus.map((l) => ({
                chave: l.status,
                nome: STATUS_PEDIDO[l.status]?.label || l.status,
                valor: l.pedidos,
                detalhe: totalPedidos ? `${Math.round((l.pedidos / totalPedidos) * 100)}%` : undefined,
              }))}
              formatarValor={(v) => v.toLocaleString('pt-BR')}
              vazio="Nenhum pedido no período."
            />
            <p className="ad-nota">Todos os pedidos feitos, pagos ou não.</p>
          </section>

          <section className="ad-cartao ad-meio" aria-labelledby="rel-produtos">
            <h2 id="rel-produtos" className="ad-titulo">Produtos que mais venderam</h2>
            <BarrasHorizontais
              itens={dados.topProdutos.map((p) => ({ chave: String(p.id), nome: p.nome, valor: p.valor, detalhe: `${p.unidades} un.` }))}
              formatarValor={formatarMoeda}
              vazio="Nenhuma venda paga no período."
            />
          </section>

          <section className="ad-cartao ad-meio" aria-labelledby="rel-clientes">
            <h2 id="rel-clientes" className="ad-titulo">Clientes que mais compraram</h2>
            <BarrasHorizontais
              itens={dados.topClientes.map((c) => ({ chave: String(c.id), nome: c.nome || c.email, valor: c.valor, detalhe: `${c.pedidos} ${c.pedidos === 1 ? 'pedido' : 'pedidos'}` }))}
              formatarValor={formatarMoeda}
              vazio="Nenhuma venda paga no período."
            />
          </section>
        </div>
      )}
    </AdminLayout>
  );
}
