import { useEffect, useState, useSyncExternalStore } from 'react';
import { assinarAtividade, lerAtividade } from '../services/atividade';
import './TopProgress.css';

const ATRASO_MS = 200;

/**
 * Barra fina no topo enquanto ha requisicao ou chunk de pagina carregando.
 *
 * So aparece depois de 200 ms: resposta rapida nao pisca a barra. Fica
 * aria-hidden — o estado de carregamento de cada tela e anunciado pelos
 * esqueletos (role="status"), e anunciar cada requisicao seria ruido.
 */
export default function TopProgress() {
  const pendentes = useSyncExternalStore(assinarAtividade, lerAtividade, lerAtividade);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (pendentes === 0) {
      setVisivel(false);
      return undefined;
    }
    const t = setTimeout(() => setVisivel(true), ATRASO_MS);
    return () => clearTimeout(t);
  }, [pendentes]);

  return <div className={`top-progress${visivel ? ' is-active' : ''}`} aria-hidden="true" />;
}
