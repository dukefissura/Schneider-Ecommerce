import { CaretDown, CaretUp, CaretUpDown } from '@phosphor-icons/react';
import { Checkbox } from '@/components/shadcn/checkbox';
import { Skeleton } from '@/components/shadcn/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/shadcn/table';
import './DataTable.css';

const LINHAS_ESQUELETO = 6;

/**
 * Tabela do admin, sobre a Table do shadcn. Paginação, busca e filtros ficam no
 * servidor: a tabela só desenha a página atual e avisa quem a usa (ordenar,
 * selecionar). Antes cada tela tinha sua tabela, e a de pedidos filtrava no
 * navegador só os 10 que o servidor mandava por padrão.
 *
 * No celular cada linha vira uma ficha, com rótulo e valor ligados por pontilhado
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
  const carregandoDoZero = loading && rows.length === 0;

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

  const classeDe = (col) => [col.align === 'right' ? 'adm-num' : '', col.className || ''].filter(Boolean).join(' ') || undefined;

  const todos = marcados > 0 && marcados < ids.length ? 'indeterminate' : ids.length > 0 && marcados === ids.length;

  return (
    <>
    {/* Fora do aria-busy: o leitor de tela pode segurar o que muda dentro dele
        até o carregamento acabar, e o aviso de carregando nunca seria lido. */}
    {carregandoDoZero && <p role="status" className="visually-hidden">Carregando</p>}
    <div className={`dt-wrap${loading ? ' is-loading' : ''}`} aria-busy={loading || undefined}>
      <Table className="dt">
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <TableHeader>
          <TableRow>
            {selecionavel && (
              <TableHead className="dt-check">
                <Checkbox
                  checked={todos}
                  onCheckedChange={alternarTodos}
                  aria-label="Selecionar todos desta página"
                  disabled={ids.length === 0}
                />
              </TableHead>
            )}
            {columns.map((col) => (
              <TableHead
                key={col.key}
                scope="col"
                className={classeDe(col)}
                aria-sort={sort?.key === col.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
              >
                {cabecalho(col)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const id = rowKey(row);
            return (
              <TableRow key={id} className={selected?.has(id) ? 'is-selected' : undefined}>
                {selecionavel && (
                  <TableCell className="dt-check">
                    <Checkbox checked={selected.has(id)} onCheckedChange={() => alternar(id)} aria-label={`Selecionar ${rowLabel(row)}`} />
                  </TableCell>
                )}
                {columns.map((col) => (
                  <TableCell key={col.key} data-label={col.label} className={classeDe(col)}>
                    {col.render ? col.render(row) : row[col.key]}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
          {carregandoDoZero && Array.from({ length: LINHAS_ESQUELETO }, (_, i) => (
            <TableRow key={`esqueleto-${i}`} className="dt-esqueleto" aria-hidden="true">
              {selecionavel && <TableCell className="dt-check" />}
              {columns.map((col) => <TableCell key={col.key} className={classeDe(col)}><Skeleton className="dt-barra" /></TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!loading && rows.length === 0 && <p className="dt-state">{empty}</p>}
    </div>
    </>
  );
}
