import { Star, StarHalf } from '@phosphor-icons/react';
import './Rating.css';

/**
 * Estrelas com texto. O leitor de tela ouve "4,5 de 5 estrelas, 12
 * avaliacoes" em vez de cinco "estrela" soltas.
 */
export default function Rating({ value = 0, count, size = 16, showValue = true }) {
  const nota = Math.max(0, Math.min(5, Number(value) || 0));
  const arredondada = Math.round(nota * 2) / 2;
  const textoNota = nota.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const textoContagem = count !== undefined ? `, ${count} ${count === 1 ? 'avaliação' : 'avaliações'}` : '';

  return (
    <span className="ui-rating" role="img" aria-label={`${textoNota} de 5 estrelas${textoContagem}`}>
      <span className="ui-rating-stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => {
          if (arredondada >= i) return <Star key={i} size={size} weight="fill" className="is-on" />;
          if (arredondada === i - 0.5) return <StarHalf key={i} size={size} weight="fill" className="is-on" />;
          return <Star key={i} size={size} weight="regular" className="is-off" />;
        })}
      </span>
      {showValue && <span className="ui-rating-value" aria-hidden="true">{textoNota}</span>}
      {count !== undefined && <span className="ui-rating-count" aria-hidden="true">({count})</span>}
    </span>
  );
}
