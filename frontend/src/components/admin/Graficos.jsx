import { useEffect, useId, useRef, useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/shadcn/table';
import './Graficos.css';

/*
 * Gráficos do painel, em SVG próprio: uma biblioteca de gráficos pesaria mais
 * que o admin inteiro. Seguem a skill dataviz — série única sem legenda (o
 * título diz o que é), marcas finas com ponta arredondada, grade recessiva,
 * texto sempre em cor de texto (nunca na cor da série), tooltip no hover E no
 * teclado, e a tabela com os números exatos ao lado.
 */

const LARGURA_INICIAL = 640;
const ALTURA = 220;
const MARGEM = { topo: 12, direita: 8, base: 26, esquerda: 60 };

/** Teto "redondo" para o eixo: 1, 2, 2,5 ou 5 × potência de 10. */
function tetoRedondo(max) {
  if (max <= 0) return 1;
  const pot = 10 ** Math.floor(Math.log10(max));
  const passo = [1, 2, 2.5, 5, 10].find((m) => m * pot >= max);
  return passo * pot;
}

// Duas casas: com teto de 2.500, a marca do meio é 1.250, e uma casa só a
// escreveria "1,3 mil", um valor que a linha não representa.
const compacto = (v) => (v >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mil` : v.toLocaleString('pt-BR'));

const diaCurto = (iso) => { const [, m, d] = iso.split('-'); return `${d}/${m}`; };
const diaLongo = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
const diaCompleto = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR');

/**
 * Colunas por período (vendas por dia no painel; por mês ou ano nos
 * relatórios). O contêiner recebe foco: setas esquerda/direita percorrem as
 * colunas com a mesma leitura do hover.
 *
 * @param {Array<{dia:string, valor:number, pedidos:number}>} dados `dia` é a
 *        chave do período (2026-10-22, 2026-10 ou 2026)
 * @param {{curto?:Function, longo?:Function, completo?:Function, coluna?:string}} [periodo]
 *        como escrever a chave no eixo, no tooltip e na tabela
 */
export function ColunasPorDia({ dados, formatarValor, rotulo, periodo = {} }) {
  const { curto = diaCurto, longo = diaLongo, completo = diaCompleto, coluna = 'Dia' } = periodo;
  const id = useId();
  const [ativo, setAtivo] = useState(null);
  const svgRef = useRef(null);
  const areaRef = useRef(null);
  // viewBox na largura real: escalar um SVG de 640 para 340px deixava o texto
  // dos eixos com 6px no celular.
  const [LARGURA, setLargura] = useState(LARGURA_INICIAL);
  useEffect(() => {
    const el = areaRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const obs = new ResizeObserver(([e]) => setLargura(Math.max(280, Math.round(e.contentRect.width))));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const n = dados.length;
  const larguraUtil = LARGURA - MARGEM.esquerda - MARGEM.direita;
  const alturaUtil = ALTURA - MARGEM.topo - MARGEM.base;
  const teto = tetoRedondo(Math.max(0, ...dados.map((d) => d.valor)));
  const banda = larguraUtil / Math.max(n, 1);
  // Barra ≤ 24px e nunca enche a banda: o resto é ar entre as colunas.
  const barra = Math.min(24, Math.max(2, banda * 0.7));
  const y = (v) => MARGEM.topo + alturaUtil - (v / teto) * alturaUtil;
  const ticks = [0, teto / 2, teto];
  // Datas no eixo: só algumas, para não encavalar.
  const cadaQuantos = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(larguraUtil / 56))));

  const indicePorX = (clientX) => {
    const r = svgRef.current.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * LARGURA - MARGEM.esquerda;
    return Math.max(0, Math.min(n - 1, Math.floor(x / banda)));
  };

  const teclar = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    setAtivo((i) => {
      if (e.key === 'Home') return 0;
      if (e.key === 'End') return n - 1;
      const atual = i ?? (e.key === 'ArrowLeft' ? n : -1);
      return Math.max(0, Math.min(n - 1, atual + (e.key === 'ArrowRight' ? 1 : -1)));
    });
  };

  const d = ativo !== null ? dados[ativo] : null;
  // Nas pontas o tooltip abre para dentro: centralizado, saía da tela no celular.
  const posicao = d ? (MARGEM.esquerda + (ativo + 0.5) * banda) / LARGURA : 0;
  const lado = posicao < 0.2 ? 'inicio' : posicao > 0.8 ? 'fim' : 'meio';

  return (
    <div className="gr">
      <div
        ref={areaRef}
        className="gr-area"
        tabIndex={0}
        role="img"
        aria-label={`${rotulo}. Use as setas para ler cada ${coluna.toLowerCase()}; a tabela abaixo tem todos os valores.`}
        aria-describedby={`${id}-leitura`}
        onKeyDown={teclar}
        onBlur={() => setAtivo(null)}
        onPointerMove={(e) => setAtivo(indicePorX(e.clientX))}
        onPointerLeave={() => setAtivo(null)}
      >
        <svg ref={svgRef} viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="gr-svg" aria-hidden="true">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={MARGEM.esquerda} x2={LARGURA - MARGEM.direita} y1={y(t)} y2={y(t)} className="gr-grade" />
              <text x={MARGEM.esquerda - 8} y={y(t)} className="gr-eixo" textAnchor="end" dominantBaseline="middle">{compacto(t)}</text>
            </g>
          ))}
          {dados.map((p, i) => {
            const x = MARGEM.esquerda + i * banda + (banda - barra) / 2;
            const h = Math.max(0, y(0) - y(p.valor));
            const r = Math.min(4, barra / 2, h);
            // Ponta arredondada, base reta: arredonda só os cantos de cima.
            const caminho = h > 0
              ? `M${x},${y(0)} V${y(p.valor) + r} Q${x},${y(p.valor)} ${x + r},${y(p.valor)} H${x + barra - r} Q${x + barra},${y(p.valor)} ${x + barra},${y(p.valor) + r} V${y(0)} Z`
              : null;
            return (
              <g key={p.dia}>
                {i === ativo && <rect x={MARGEM.esquerda + i * banda} y={MARGEM.topo} width={banda} height={alturaUtil} className="gr-foco" />}
                {caminho && <path d={caminho} className={`gr-barra${i === ativo ? ' is-ativo' : ''}`} />}
                {i % cadaQuantos === 0 && (
                  <text x={x + barra / 2} y={ALTURA - 8} className="gr-eixo" textAnchor="middle">{curto(p.dia)}</text>
                )}
              </g>
            );
          })}
        </svg>
        {d && (
          <div className="gr-tooltip" data-lado={lado} style={{ left: `${posicao * 100}%` }}>
            <strong>{formatarValor(d.valor)}</strong>
            <span>{longo(d.dia)} · {d.pedidos} {d.pedidos === 1 ? 'pedido' : 'pedidos'}</span>
          </div>
        )}
      </div>
      <p id={`${id}-leitura`} className="visually-hidden" aria-live="polite">
        {d ? `${completo(d.dia)}: ${formatarValor(d.valor)}, ${d.pedidos} pedidos` : ''}
      </p>
      <details className="gr-tabela">
        <summary>Ver os números em tabela</summary>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">{coluna}</TableHead>
              <TableHead scope="col" className="adm-num">Pedidos</TableHead>
              <TableHead scope="col" className="adm-num">Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados.map((p) => (
              <TableRow key={p.dia}>
                <TableCell>{completo(p.dia)}</TableCell>
                <TableCell className="adm-num">{p.pedidos}</TableCell>
                <TableCell className="adm-num">{formatarValor(p.valor)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </details>
    </div>
  );
}

/**
 * Barras horizontais ordenadas (ranking). Nome e valor na mesma linha, com a
 * barra fina embaixo: o valor em coluna à direita deixa comparar os números
 * sem seguir a ponta de cada barra.
 *
 * @param {Array<{chave:string, nome:string, valor:number, detalhe?:string}>} itens
 * @param {number} [total] só quando as linhas somam mesmo esse valor
 */
export function BarrasHorizontais({ itens, formatarValor, vazio = 'Sem dados no período.', total }) {
  if (itens.length === 0) return <p className="gr-vazio">{vazio}</p>;
  const max = Math.max(...itens.map((i) => i.valor), 0) || 1;
  return (
    <>
      <ol className="gr-barras">
        {itens.map((i) => (
          <li key={i.chave}>
            <span className="gr-barras-nome">{i.nome}{i.detalhe && <small>{i.detalhe}</small>}</span>
            <span className="gr-barras-linha">
              <span className="gr-barras-barra" style={{ width: `${Math.max(1, (i.valor / max) * 100)}%` }} />
              <span className="gr-barras-valor">{formatarValor(i.valor)}</span>
            </span>
          </li>
        ))}
      </ol>
      {/* Fio duplo só aqui: é a marca de que a linha é mesmo uma soma. */}
      {total !== undefined && <p className="gr-total"><span>Total</span><strong>{formatarValor(total)}</strong></p>}
    </>
  );
}
