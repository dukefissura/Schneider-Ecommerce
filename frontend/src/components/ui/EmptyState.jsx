import './EmptyState.css';

/**
 * Estado vazio ou de erro: icone, titulo, texto e acao.
 * Toda lista da loja tem que dizer o que fazer quando nao ha nada nela.
 */
export default function EmptyState({ icon, title, children, action, tone = 'neutral', headingLevel = 2 }) {
  const Titulo = `h${headingLevel}`;
  return (
    <div className={`ui-empty ui-empty--${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      {icon && <div className="ui-empty-icon" aria-hidden="true">{icon}</div>}
      <Titulo className="ui-empty-title">{title}</Titulo>
      {children && <div className="ui-empty-text">{children}</div>}
      {action && <div className="ui-empty-action">{action}</div>}
    </div>
  );
}
