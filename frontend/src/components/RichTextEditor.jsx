import React, { useRef, useEffect, useCallback } from 'react';
import {
  FaBold, FaItalic, FaUnderline, FaStrikethrough,
  FaListUl, FaListOl, FaAlignLeft, FaAlignCenter, FaAlignRight,
  FaLink, FaUnlink, FaEraser, FaQuoteLeft, FaMinus
} from 'react-icons/fa';

/* --------------------------------------------------------
   Botões do toolbar
-------------------------------------------------------- */
const TOOLBAR = [
  { group: 'text', items: [
    { cmd: 'bold',          icon: <FaBold />,         title: 'Negrito (Ctrl+B)' },
    { cmd: 'italic',        icon: <FaItalic />,       title: 'Itálico (Ctrl+I)' },
    { cmd: 'underline',     icon: <FaUnderline />,    title: 'Sublinhado (Ctrl+U)' },
    { cmd: 'strikeThrough', icon: <FaStrikethrough />,title: 'Tachado' },
  ]},
  { group: 'block', items: [
    { cmd: 'formatBlock', value: 'h2', label: 'H2', title: 'Título (H2)' },
    { cmd: 'formatBlock', value: 'h3', label: 'H3', title: 'Subtítulo (H3)' },
    { cmd: 'formatBlock', value: 'p',  label: '¶',  title: 'Parágrafo' },
    { cmd: 'formatBlock', value: 'blockquote', icon: <FaQuoteLeft />, title: 'Citação' },
  ]},
  { group: 'list', items: [
    { cmd: 'insertUnorderedList', icon: <FaListUl />, title: 'Lista com marcadores' },
    { cmd: 'insertOrderedList',   icon: <FaListOl />, title: 'Lista numerada' },
  ]},
  { group: 'align', items: [
    { cmd: 'justifyLeft',   icon: <FaAlignLeft />,   title: 'Alinhar à esquerda' },
    { cmd: 'justifyCenter', icon: <FaAlignCenter />, title: 'Centralizar' },
    { cmd: 'justifyRight',  icon: <FaAlignRight />,  title: 'Alinhar à direita' },
  ]},
  { group: 'misc', items: [
    { cmd: 'insertHorizontalRule', icon: <FaMinus />, title: 'Linha horizontal' },
    { cmd: 'removeFormat',         icon: <FaEraser />,title: 'Remover formatação' },
  ]},
];

/* --------------------------------------------------------
   Componente
-------------------------------------------------------- */
export default function RichTextEditor({ value, onChange, placeholder = 'Descreva o produto em detalhes...' }) {
  const editorRef = useRef(null);
  const skipNextUpdate = useRef(false);

  /* Sincroniza valor externo → editor (apenas quando não é o editor mudando) */
  useEffect(() => {
    if (!editorRef.current) return;
    if (skipNextUpdate.current) {
      skipNextUpdate.current = false;
      return;
    }
    if (editorRef.current.innerHTML !== (value || '')) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const notifyChange = useCallback(() => {
    skipNextUpdate.current = true;
    onChange(editorRef.current.innerHTML);
  }, [onChange]);

  const exec = (e, cmd, val) => {
    e.preventDefault();
    editorRef.current.focus();
    document.execCommand(cmd, false, val || null);
    notifyChange();
  };

  const handleLink = (e) => {
    e.preventDefault();
    editorRef.current.focus();
    const sel = window.getSelection();
    if (sel && sel.toString()) {
      const url = window.prompt('URL do link:', 'https://');
      if (url) document.execCommand('createLink', false, url);
    } else {
      document.execCommand('unlink', false, null);
    }
    notifyChange();
  };

  return (
    <div className="rte-wrapper">
      {/* Toolbar */}
      <div className="rte-toolbar">
        {TOOLBAR.map((group, gi) => (
          <React.Fragment key={gi}>
            {gi > 0 && <span className="rte-sep" />}
            {group.items.map((btn, bi) => (
              <button
                key={bi}
                type="button"
                title={btn.title}
                className="rte-btn"
                onMouseDown={e => exec(e, btn.cmd, btn.value)}
              >
                {btn.icon || btn.label}
              </button>
            ))}
          </React.Fragment>
        ))}
        {/* Link buttons separately */}
        <span className="rte-sep" />
        <button type="button" title="Inserir link" className="rte-btn" onMouseDown={handleLink}>
          <FaLink />
        </button>
        <button type="button" title="Remover link" className="rte-btn"
          onMouseDown={e => exec(e, 'unlink')}>
          <FaUnlink />
        </button>
      </div>

      {/* Editable area */}
      <div
        ref={editorRef}
        className="rte-content"
        contentEditable
        suppressContentEditableWarning
        onInput={notifyChange}
        data-placeholder={placeholder}
        spellCheck
      />

      <p className="rte-hint">
        Dica: selecione o texto antes de aplicar a formatação. Ctrl+B = negrito, Ctrl+I = itálico.
      </p>
    </div>
  );
}
