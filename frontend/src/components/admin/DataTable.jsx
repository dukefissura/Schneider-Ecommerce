import { useEffect, useRef } from 'react';
import { CaretDown, CaretUp, CaretUpDown } from '@phosphor-icons/react';
import Spinner from '../ui/Spinner';
import './DataTable.css';

/**
 * Tabela do admin. Paginação, busca e filtros ficam no servidor: a tabela só
 * desenha a página atual e avisa quem a usa (ordenar, selecionar). Antes cada
 * tela tinha sua tabela, e a de pedidos filtrava no navegador só os 10 que o
 * servidor mandava por padrão.
 *
 * No celular cada linha vira um cartão com o rótulo de cada campo
 * (`data-label`), em vez de uma tabela larga com rolagem lateral.
 *
 * @param {Array<{key:string, label:string, render?:(row)=>React.ReactNode,
 *         sortable?:boolean, align?:'left'|'right', className?:string}>} columns
 * @param {{key:string, dir:'asc'|'desc'}} [sort]
 * @param {Set} [selected] ids selecionados (liga a coluna de seleção)
 */
export default function DataTable({
  columns, rows, rowKey = (r) => r.id, sort, onSort, selected, onSelectionChange,
  loading = false, empty = 'Nada encontrado.', caption, rowLabel = (r) => `item ${rowKey(r)}`,
}) {
  const selecionavel = Boolean(selected && onSelectionChange);
  const ids = rows.map(rowKey);
  const marcados = ids.filter((id) => selected?.has(id)).length;
  const todosRef = useRef(null);

  // "Alguns marcados" não existe em HTML; só por propriedade.
  useEffect(() => {
    if (todosRef.current) todosRef.current.indeterminate = marcados > 0 && marcados < ids.length;
  }, [marcados, ids.length]);

  const alternarTodos = () => {
    const novo = new Set(selected);
    if (marcados === ids.length) ids.forEach((id) => novo.delete(id));
    else ids.forEach((id) => novo.add(id));
    onSelectionChange(novo);
  };

  const alternar = (id) => {
    const novo = new Set(selected);
    if (novo.has(id)) novo.delete(id); else novo.add(id);
    onSelectionChange(novo);
  };

  const cabecalho = (col) => {
    if (!col.sortable || !onSort) return col.label;
    const ativa = sort?.key === col.key;
    const proxima = ativa && sort.dir === 'asc' ? 'desc' : 'asc';
    const Icone = !ativa ? CaretUpDown : sort.dir === 'asc' ? CaretUp : CaretDown;
    return (
      <button type="button" className="dt-sort" onClick={() => onSort({ key: col.key, dir: proxima })}>
        {col.label}
        <Icone size={14} aria-hidden="true" />
      </button>
    );
  };

  return (
    <div className={`dt-wrap${loading ? ' is-loading' : ''}`} aria-busy={loading || undefined}>
      <table className="dt">
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {selecionavel && (
              <th className="dt-check">
                <input
                  ref={todosRef}
                  type="checkbox"
                  checked={ids.length > 0 && marcados === ids.length}
                  onChange={alternarTodos}
                  aria-label="Selecionar todos desta página"
                  disabled={ids.length === 0}
                />
              </th>
            )}
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`${col.align === 'right' ? 'is-right' : ''} ${col.className || ''}`}
                aria-sort={sort?.key === col.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
              >
                {cabecalho(col)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const id = rowKey(row);
            return (
              <tr key={id} className={selected?.has(id) ? 'is-selected' : undefined}>
                {selecionavel && (
                  <td className="dt-check">
                    <input type="checkbox" checked={selected.has(id)} onChange={() => alternar(id)} aria-label={`Selecionar ${rowLabel(row)}`} />
                  </td>
                )}
                {columns.map((col) => (
                  <td key={col.key} data-label={col.label} className={`${col.align === 'right' ? 'is-right' : ''} ${col.className || ''}`}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {loading && rows.length === 0 && <div className="dt-state"><Spinner label="Carregando" /></div>}
      {!loading && rows.length === 0 && <p className="dt-state">{empty}</p>}
    </div>
  );
}
