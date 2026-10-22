import React, { useRef, useEffect, useCallback } from 'react';
import { Eraser, LinkBreak, LinkSimple, ListBullets, ListNumbers, Minus, Quotes, TextAlignCenter, TextAlignLeft, TextAlignRight, TextB, TextItalic, TextStrikethrough, TextUnderline } from '@phosphor-icons/react';
import './RichTextEditor.css';
/* --------------------------------------------------------
   Botões do toolbar
-------------------------------------------------------- */
const TOOLBAR = [
  { group: 'text', items: [
    { cmd: 'bold',          icon: <TextB />,         title: 'Negrito (Ctrl+B)' },
    { cmd: 'italic',        icon: <TextItalic />,       title: 'Itálico (Ctrl+I)' },
    { cmd: 'underline',     icon: <TextUnderline />,    title: 'Sublinhado (Ctrl+U)' },
    { cmd: 'strikeThrough', icon: <TextStrikethrough />,title: 'Tachado' },
  ]},
  { group: 'block', items: [
    { cmd: 'formatBlock', value: 'h2', label: 'H2', title: 'Título (H2)' },
    { cmd: 'formatBlock', value: 'h3', label: 'H3', title: 'Subtítulo (H3)' },
    { cmd: 'formatBlock', value: 'p',  label: '¶',  title: 'Parágrafo' },
    { cmd: 'formatBlock', value: 'blockquote', icon: <Quotes />, title: 'Citação' },
  ]},
  { group: 'list', items: [
    { cmd: 'insertUnorderedList', icon: <ListBullets />, title: 'Lista com marcadores' },
    { cmd: 'insertOrderedList',   icon: <ListNumbers />, title: 'Lista numerada' },
  ]},
  { group: 'align', items: [
    { cmd: 'justifyLeft',   icon: <TextAlignLeft />,   title: 'Alinhar à esquerda' },
    { cmd: 'justifyCenter', icon: <TextAlignCenter />, title: 'Centralizar' },
    { cmd: 'justifyRight',  icon: <TextAlignRight />,  title: 'Alinhar à direita' },
  ]},
  { group: 'misc', items: [
    { cmd: 'insertHorizontalRule', icon: <Minus />, title: 'Linha horizontal' },
    { cmd: 'removeFormat',         icon: <Eraser />,title: 'Remover formatação' },
  ]},
];

/* --------------------------------------------------------
   Componente
-------------------------------------------------------- */
export default function RichTextEditor({ value, onChange, placeholder = 'Descreva o produto em detalhes...', ariaLabelledBy }) {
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
          <LinkSimple />
        </button>
        <button type="button" title="Remover link" className="rte-btn"
          onMouseDown={e => exec(e, 'unlink')}>
          <LinkBreak />
        </button>
      </div>

      {/* Editable area */}
      <div
        ref={editorRef}
        className="rte-content"
        // Sem papel de campo, o leitor de tela anunciava só "grupo".
        role="textbox"
        aria-multiline="true"
        aria-labelledby={ariaLabelledBy}
        aria-label={ariaLabelledBy ? undefined : 'Descrição do produto'}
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
