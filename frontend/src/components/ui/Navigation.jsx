import { Link } from 'react-router-dom';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import './Navigation.css';

/**
 * Trilha de navegacao. O ultimo item e a pagina atual (aria-current) e nao e
 * link.
 *
 * @param {Array<{label:string, to?:string}>} items
 */
export function Breadcrumb({ items }) {
  return (
    <nav aria-label="Você está em" className="ui-breadcrumb">
      <ol>
        {items.map((item, i) => {
          const atual = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`}>
              {atual || !item.to
                ? <span aria-current={atual ? 'page' : undefined}>{item.label}</span>
                : <Link to={item.to}>{item.label}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Paginas visiveis: primeira, ultima, a atual e vizinhas, com reticencias. */
export function paginasVisiveis(atual, total, vizinhas = 1) {
  const set = new Set([1, total]);
  for (let p = atual - vizinhas; p <= atual + vizinhas; p++) {
    if (p >= 1 && p <= total) set.add(p);
  }
  const ordenadas = [...set].sort((a, b) => a - b);
  const resultado = [];
  ordenadas.forEach((p, i) => {
    if (i > 0 && p - ordenadas[i - 1] > 1) resultado.push('…');
    resultado.push(p);
  });
  return resultado;
}

/**
 * Paginacao numerica. `hrefFor(page)` gera links (bom para SEO e para abrir
 * em outra aba); sem ele, usa botoes com `onChange`.
 */
export function Pagination({ page, totalPages, onChange, hrefFor }) {
  if (!totalPages || totalPages <= 1) return null;
  // Funcao que devolve elemento, nao componente: um componente declarado
  // aqui dentro seria um tipo novo a cada render e remontaria os links.
  const item = ({ p, children, label, disabled, key }) => {
    if (disabled) return <span key={key} className="ui-page is-disabled" aria-hidden="true">{children}</span>;
    const props = { className: `ui-page${p === page ? ' is-current' : ''}`, 'aria-label': label, 'aria-current': p === page ? 'page' : undefined };
    return hrefFor
      ? <Link key={key} to={hrefFor(p)} {...props} onClick={() => onChange?.(p)}>{children}</Link>
      : <button key={key} type="button" {...props} onClick={() => onChange?.(p)}>{children}</button>;
  };

  return (
    <nav aria-label="Paginação" className="ui-pagination">
      {item({ key: 'ant', p: page - 1, label: 'Página anterior', disabled: page <= 1, children: <CaretLeft size={16} aria-hidden="true" /> })}
      {paginasVisiveis(page, totalPages).map((p, i) => (p === '…'
        ? <span key={`e${i}`} className="ui-page-gap" aria-hidden="true">…</span>
        : item({ key: p, p, label: `Página ${p}`, children: p })))}
      {item({ key: 'prox', p: page + 1, label: 'Próxima página', disabled: page >= totalPages, children: <CaretRight size={16} aria-hidden="true" /> })}
    </nav>
  );
}
