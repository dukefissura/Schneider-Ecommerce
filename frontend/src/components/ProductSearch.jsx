import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import useProductSearch, { destacarTermo } from '../utils/useProductSearch';
import { getOptimizedImageUrl } from '../utils/imageOptimization';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { whatsappLink } from '../utils/whatsapp';
import { caminhoDoProduto } from '../utils/slug';
import './ProductSearch.css';

const formatarPreco = (valor) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor) || 0);

/**
 * Campo de busca com sugestoes (padrao combobox da WAI-ARIA).
 *
 * Usado pelo cabecalho desktop e pela barra do celular, que tem visuais
 * diferentes (`variant`) mas a mesma regra — por isso a logica mora aqui e
 * nao duplicada nos dois shells.
 *
 * Teclado: setas percorrem as sugestoes, Enter abre a destacada (ou busca o
 * texto), Esc fecha a lista e, com a lista ja fechada, limpa o campo.
 */
export default function ProductSearch({ variant = 'header', onNavigate }) {
  const navigate = useNavigate();
  const { settings } = useStoreSettings();
  const [texto, setTexto] = useState('');
  const [aberta, setAberta] = useState(false);
  // Opcao destacada, amarrada ao termo da lista: lista nova comeca sem
  // destaque sem precisar de um efeito (que rodaria depois da pintura e
  // engoliria uma seta apertada logo que a lista aparece).
  const [destaque, setDestaque] = useState({ termo: '', indice: -1 });
  const inputRef = useRef(null);
  const raizRef = useRef(null);
  const listaId = useId();
  const { resultados, total, carregando, erro, termoBuscado } = useProductSearch(texto);
  const ativo = destaque.termo === termoBuscado ? destaque.indice : -1;
  const setAtivo = (proximo) => setDestaque({
    termo: termoBuscado,
    indice: typeof proximo === 'function' ? proximo(ativo) : proximo,
  });

  const termo = texto.trim();
  const temTermo = termo.length >= 2;
  // A ultima opcao e sempre "ver todos", para Enter ter destino mesmo sem setas.
  const opcoes = temTermo && resultados.length > 0 ? [...resultados, { verTodos: true }] : [];
  const mostrarLista = aberta && temTermo && (carregando || erro || termoBuscado === termo);

  // Fecha ao clicar fora do componente.
  useEffect(() => {
    if (!aberta) return undefined;
    const fora = (e) => {
      if (raizRef.current && !raizRef.current.contains(e.target)) setAberta(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberta]);

  const ir = (destino) => {
    navigate(destino);
    setTexto('');
    setAberta(false);
    setAtivo(-1);
    inputRef.current?.blur();
    onNavigate?.();
  };

  const buscarTudo = () => {
    if (termo) ir(`/products?search=${encodeURIComponent(termo)}`);
  };

  const escolher = (opcao) => {
    if (!opcao || opcao.verTodos) buscarTudo();
    else ir(caminhoDoProduto(opcao));
  };

  const aoTeclar = (e) => {
    if (e.key === 'ArrowDown' && opcoes.length) {
      e.preventDefault();
      setAberta(true);
      setAtivo((i) => (i + 1) % opcoes.length);
    } else if (e.key === 'ArrowUp' && opcoes.length) {
      e.preventDefault();
      setAberta(true);
      setAtivo((i) => (i <= 0 ? opcoes.length - 1 : i - 1));
    } else if (e.key === 'Escape') {
      if (mostrarLista) {
        e.preventDefault();
        setAberta(false);
      } else if (texto) {
        e.preventDefault();
        setTexto('');
      }
    } else if (e.key === 'Enter' && mostrarLista && ativo >= 0) {
      e.preventDefault();
      escolher(opcoes[ativo]);
    }
  };

  const aoEnviar = (e) => {
    e.preventDefault();
    buscarTudo();
  };

  const limpar = () => {
    setTexto('');
    setAberta(false);
    inputRef.current?.focus();
  };

  const idOpcao = (i) => `${listaId}-op-${i}`;

  const campo = (
    <input
      ref={inputRef}
      type="search"
      className={variant === 'header' ? 'search-input' : undefined}
      placeholder={variant === 'header' ? 'Buscar produtos...' : 'Buscar...'}
      value={texto}
      onChange={(e) => { setTexto(e.target.value); setAberta(true); }}
      onFocus={() => setAberta(true)}
      onKeyDown={aoTeclar}
      aria-label="Buscar produtos"
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={mostrarLista}
      aria-controls={listaId}
      aria-activedescendant={mostrarLista && ativo >= 0 ? idOpcao(ativo) : undefined}
      autoComplete="off"
      enterKeyHint="search"
    />
  );

  const botaoLimpar = texto && (
    <button
      type="button"
      className={variant === 'header' ? 'search-clear' : 'mobile-topbar-clear'}
      onClick={limpar}
      aria-label="Limpar busca"
      title="Limpar busca"
    >
      <X size={14} weight="bold" aria-hidden="true" />
    </button>
  );

  const lista = mostrarLista && (
    <div className={`product-search-panel product-search-panel--${variant}`}>
      {carregando && resultados.length === 0 && (
        <p className="product-search-status" role="status">Buscando…</p>
      )}
      {erro && (
        <p className="product-search-status" role="status">
          Não foi possível buscar agora. Tente de novo em instantes.
        </p>
      )}
      {!carregando && !erro && total === 0 && (
        <div className="product-search-empty" role="status">
          <p>Nenhum produto com “{termo}”.</p>
          <p>
            Confira a grafia, tente uma palavra mais curta ou{' '}
            <a href={whatsappLink(settings, `Olá! Vocês têm ${termo}?`)} target="_blank" rel="noopener noreferrer">
              pergunte no WhatsApp
            </a>
            {' '}se temos na loja.
          </p>
        </div>
      )}
      {opcoes.length > 0 && (
        <ul id={listaId} role="listbox" aria-label="Sugestões de produtos" className="product-search-list">
          {opcoes.map((op, i) => (
            <li
              key={op.verTodos ? 'ver-todos' : op.id}
              id={idOpcao(i)}
              role="option"
              aria-selected={i === ativo}
              className={`product-search-option${op.verTodos ? ' product-search-option--all' : ''}${i === ativo ? ' is-active' : ''}`}
              // mousedown, nao click: o click viria depois do blur do campo.
              onMouseDown={(e) => { e.preventDefault(); escolher(op); }}
              onMouseEnter={() => setAtivo(i)}
            >
              {op.verTodos ? (
                <span>Ver todos os {total} resultados para “{termo}”</span>
              ) : (
                <>
                  <img
                    src={getOptimizedImageUrl(op.image || '/images/placeholder.png', { width: 80 })}
                    alt=""
                    width="40"
                    height="40"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="product-search-name">
                    {destacarTermo(op.name, termo).map((p, j) => (p.destaque ? <mark key={j}>{p.texto}</mark> : <span key={j}>{p.texto}</span>))}
                  </span>
                  <span className="product-search-price">{formatarPreco(op.price)}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  if (variant === 'mobile') {
    return (
      <div className="product-search product-search--mobile" ref={raizRef}>
        <form className="mobile-topbar-search" onSubmit={aoEnviar} role="search" aria-label="Buscar produtos">
          <MagnifyingGlass className="mobile-topbar-search-icon" size={18} aria-hidden="true" />
          {campo}
          {botaoLimpar}
        </form>
        {lista}
      </div>
    );
  }

  return (
    <div className="product-search product-search--header" ref={raizRef}>
      <form className="search-bar" onSubmit={aoEnviar} role="search" aria-label="Buscar produtos">
        {campo}
        {botaoLimpar}
        <button type="submit" className="search-btn" aria-label="Buscar">
          <MagnifyingGlass size={18} aria-hidden="true" />
        </button>
      </form>
      {lista}
    </div>
  );
}
