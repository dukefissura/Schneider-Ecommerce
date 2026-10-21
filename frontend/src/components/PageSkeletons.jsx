import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { iniciarAtividade, terminarAtividade } from '../services/atividade';
import Skeleton, { SkeletonGrid } from './ui/Skeleton';
import './PageSkeletons.css';

/* Esqueletos no formato de cada pagina. Substituem o spinner de tela
   cheia: o cliente ja ve onde vai ficar cada coisa, e a pagina nao pula
   quando o conteudo chega. */

export function ProductDetailSkeleton() {
  return (
    <div className="container page-skeleton" role="status" aria-label="Carregando produto">
      <Skeleton width="160px" height="32px" className="page-skeleton-back" />
      <div className="page-skeleton-detail">
        <Skeleton variant="rect" className="page-skeleton-gallery" />
        <div className="page-skeleton-info">
          <Skeleton width="30%" />
          <Skeleton width="85%" height="28px" />
          <Skeleton width="60%" height="28px" />
          <Skeleton width="40%" height="40px" className="page-skeleton-price" />
          <Skeleton width="70%" />
          <Skeleton width="100%" height="48px" className="page-skeleton-button" />
          <Skeleton width="100%" height="120px" variant="rect" />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 4, label = 'Carregando' }) {
  return (
    <div className="page-skeleton-list" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="page-skeleton-row">
          <Skeleton variant="rect" width="56px" height="56px" />
          <div className="page-skeleton-row-text">
            <Skeleton width="45%" />
            <Skeleton width="25%" />
          </div>
          <Skeleton width="80px" />
        </div>
      ))}
    </div>
  );
}

/**
 * Fallback do Suspense das rotas lazy: escolhe o esqueleto pela URL, em vez
 * do spinner unico (ou da tela branca) enquanto o chunk da pagina chega.
 */
export function RouteSkeleton() {
  const { pathname } = useLocation();
  // Enquanto o fallback esta na tela, o chunk da pagina esta chegando.
  useEffect(() => {
    iniciarAtividade();
    return terminarAtividade;
  }, []);

  if (/^\/products\/[^/]+$/.test(pathname)) return <ProductDetailSkeleton />;
  if (pathname.startsWith('/products')) {
    return <div className="container page-skeleton"><SkeletonGrid count={8} /></div>;
  }
  if (/^\/(my-orders|orders|admin)/.test(pathname)) {
    return <div className="container page-skeleton"><ListSkeleton rows={6} /></div>;
  }
  return (
    <div className="container page-skeleton" role="status" aria-label="Carregando página">
      <Skeleton width="40%" height="32px" />
      <Skeleton width="70%" />
      <Skeleton width="60%" />
      <Skeleton variant="rect" width="100%" height="240px" className="page-skeleton-block" />
    </div>
  );
}
