import { Children, cloneElement, isValidElement, useId, useRef, useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import './Disclosure.css';

/**
 * Dica curta ao passar o mouse OU focar pelo teclado. O texto fica no
 * aria-describedby do gatilho — `title` nao aparece para quem navega por
 * teclado nem no celular.
 */
export function Tooltip({ content, children, side = 'top' }) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const gatilho = Children.only(children);
  return (
    <span
      className="ui-tooltip-wrap"
      onMouseEnter={() => setAberto(true)}
      onMouseLeave={() => setAberto(false)}
      onFocus={() => setAberto(true)}
      onBlur={() => setAberto(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') setAberto(false); }}
    >
      {isValidElement(gatilho) ? cloneElement(gatilho, { 'aria-describedby': id }) : gatilho}
      <span id={id} role="tooltip" className={`ui-tooltip ui-tooltip--${side}${aberto ? ' is-open' : ''}`}>
        {content}
      </span>
    </span>
  );
}

/**
 * Abas (padrao WAI-ARIA): setas trocam de aba, Home/End vao ao extremo, e so
 * a aba ativa entra na ordem do Tab.
 *
 * @param {Array<{id:string, label:React.ReactNode, content:React.ReactNode}>} tabs
 */
export function Tabs({ tabs, value, onChange, label }) {
  const base = useId();
  const [interno, setInterno] = useState(tabs[0]?.id);
  const ativo = value ?? interno;
  const refs = useRef({});
  const mudar = (id) => { setInterno(id); onChange?.(id); };

  const teclar = (e, i) => {
    const ultimo = tabs.length - 1;
    const destino = { ArrowRight: i === ultimo ? 0 : i + 1, ArrowLeft: i === 0 ? ultimo : i - 1, Home: 0, End: ultimo }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    mudar(tabs[destino].id);
    refs.current[tabs[destino].id]?.focus();
  };

  return (
    <div className="ui-tabs">
      <div role="tablist" aria-label={label} className="ui-tablist">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => { refs.current[t.id] = el; }}
            type="button"
            role="tab"
            id={`${base}-tab-${t.id}`}
            aria-selected={ativo === t.id}
            aria-controls={`${base}-painel-${t.id}`}
            tabIndex={ativo === t.id ? 0 : -1}
            className={`ui-tab${ativo === t.id ? ' is-active' : ''}`}
            onClick={() => mudar(t.id)}
            onKeyDown={(e) => teclar(e, i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${base}-painel-${t.id}`}
          aria-labelledby={`${base}-tab-${t.id}`}
          hidden={ativo !== t.id}
          tabIndex={0}
          className="ui-tabpanel"
        >
          {ativo === t.id && t.content}
        </div>
      ))}
    </div>
  );
}

/** Secao recolhivel; o botao informa aria-expanded. */
export function Accordion({ title, children, defaultOpen = false, headingLevel = 3 }) {
  const id = useId();
  const [aberto, setAberto] = useState(defaultOpen);
  const Titulo = `h${headingLevel}`;
  return (
    <div className={`ui-accordion${aberto ? ' is-open' : ''}`}>
      <Titulo className="ui-accordion-heading">
        <button
          type="button"
          className="ui-accordion-trigger"
          aria-expanded={aberto}
          aria-controls={`${id}-conteudo`}
          onClick={() => setAberto((v) => !v)}
        >
          <span>{title}</span>
          <CaretDown className="ui-accordion-caret" size={18} aria-hidden="true" />
        </button>
      </Titulo>
      <div id={`${id}-conteudo`} className="ui-accordion-panel" hidden={!aberto}>
        {children}
      </div>
    </div>
  );
}
