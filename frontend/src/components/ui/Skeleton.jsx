import './Skeleton.css';

/**
 * Bloco de carregamento no formato do conteudo que vem. Ocupa o mesmo espaco
 * que o conteudo final, entao a pagina nao pula quando ele chega (CLS).
 *
 * @param {'line'|'rect'|'circle'} variant
 */
export default function Skeleton({ variant = 'line', width, height, className = '' }) {
  return (
    <span
      className={`ui-skeleton ui-skeleton--${variant} ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

/** Esqueleto de card de produto, para grades. */
export function SkeletonCard() {
  return (
    <div className="ui-skeleton-card" aria-hidden="true">
      <Skeleton variant="rect" className="ui-skeleton-card-img" />
      <Skeleton width="85%" />
      <Skeleton width="60%" />
      <Skeleton width="40%" height="22px" />
    </div>
  );
}

/** Grade de esqueletos com texto de status para leitor de tela. */
export function SkeletonGrid({ count = 8, label = 'Carregando produtos' }) {
  return (
    <div className="ui-skeleton-grid" role="status" aria-label={label}>
      {Array.from({ length: count }, (_, i) => <SkeletonCard key={i} />)}
    </div>
  );
}
