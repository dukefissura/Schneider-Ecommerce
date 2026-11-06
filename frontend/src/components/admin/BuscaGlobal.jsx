import { forwardRef, useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MagnifyingGlass } from '@phosphor-icons/react';
import api from '../../services/api';
import { formatarMoeda } from '../../utils/format';
import './BuscaGlobal.css';

/**
 * Busca do admin num campo só: produtos, pedidos e clientes. Combobox
 * (padrão WAI-ARIA): setas percorrem os resultados, Enter abre, Esc fecha.
 * Atalho "/" foca o campo de qualquer tela do admin.
 */
const BuscaGlobal = forwardRef(function BuscaGlobal(_, ref) {
  const id = useId();
  const navigate = useNavigate();
  const [termo, setTermo] = useState('');
  const [res, setRes] = useState(null);
  const [ativo, setAtivo] = useState(-1);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    const q = termo.trim();
    if (q.length < 2) { setRes(null); return undefined; }
    let vivo = true;
    const t = setTimeout(() => {
      api.get('/admin/search', { params: { q }, semProgresso: true })
        .then(({ data }) => { if (vivo) { setRes(data); setAtivo(-1); setAberto(true); } })
        .catch(() => vivo && setRes({ produtos: [], pedidos: [], clientes: [] }));
    }, 250);
    return () => { vivo = false; clearTimeout(t); };
  }, [termo]);

  const itens = res ? [
    ...res.produtos.map((p) => ({ chave: `p${p.id}`, grupo: 'Produtos', titulo: p.name, sub: `${p.sku || 'sem código'} · ${p.active ? `${p.stock} em estoque` : 'fora da loja'}`, para: `/admin/products?q=${encodeURIComponent(p.sku || p.name)}` })),
    ...res.pedidos.map((o) => ({ chave: `o${o.id}`, grupo: 'Pedidos', titulo: `#${o.orderNumber || o.id} · ${o.User?.name || 'cliente'}`, sub: `${formatarMoeda(o.totalPrice)} · ${new Date(o.createdAt).toLocaleDateString('pt-BR')}`, para: `/admin/orders?q=${encodeURIComponent(o.orderNumber || o.id)}` })),
    ...res.clientes.map((c) => ({ chave: `c${c.id}`, grupo: 'Clientes', titulo: c.name, sub: c.email, para: `/admin/orders?q=${encodeURIComponent(c.email)}` })),
  ] : [];

  const abrir = (item) => {
    setAberto(false);
    setTermo('');
    navigate(item.para);
  };

  const teclar = (e) => {
    if (e.key === 'Escape') { setAberto(false); e.currentTarget.blur(); return; }
    if (!aberto || itens.length === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAtivo((i) => (i + 1) % itens.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo((i) => (i <= 0 ? itens.length - 1 : i - 1)); }
    if (e.key === 'Enter' && ativo >= 0) { e.preventDefault(); abrir(itens[ativo]); }
  };

  const mostrar = aberto && res !== null;
  let grupoAnterior = null;

  return (
    <div className="bg">
      <MagnifyingGlass size={18} className="bg-icone" aria-hidden="true" />
      <input
        ref={ref}
        type="search"
        className="bg-campo"
        placeholder="Buscar produto, pedido ou cliente"
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        onKeyDown={teclar}
        onFocus={() => res && setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 150)}
        role="combobox"
        aria-expanded={mostrar}
        aria-controls={`${id}-lista`}
        aria-activedescendant={ativo >= 0 ? `${id}-${itens[ativo]?.chave}` : undefined}
        aria-autocomplete="list"
        aria-label="Buscar no admin (atalho: /)"
        aria-keyshortcuts="/"
      />
      <kbd className="bg-kbd" aria-hidden="true">/</kbd>
      {mostrar && (
        <ul id={`${id}-lista`} role="listbox" className="bg-lista" aria-label="Resultados">
          {itens.length === 0 && <li className="bg-vazio" role="presentation">Nada encontrado para “{termo.trim()}”.</li>}
          {itens.map((item, i) => {
            const cabecalho = item.grupo !== grupoAnterior ? item.grupo : null;
            grupoAnterior = item.grupo;
            return (
              <li key={item.chave} role="presentation">
                {cabecalho && <span className="bg-grupo" aria-hidden="true">{cabecalho}</span>}
                <div
                  id={`${id}-${item.chave}`}
                  role="option"
                  aria-selected={i === ativo}
                  aria-label={`${item.grupo}: ${item.titulo}, ${item.sub}`}
                  className={`bg-item${i === ativo ? ' is-ativo' : ''}`}
                  onMouseDown={(e) => { e.preventDefault(); abrir(item); }}
                  onMouseEnter={() => setAtivo(i)}
                >
                  <strong>{item.titulo}</strong>
                  <small>{item.sub}</small>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
});

export default BuscaGlobal;
