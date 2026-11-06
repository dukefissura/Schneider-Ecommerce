import Rating from './ui/Rating';
import './RatingDistribution.css';

export default function RatingDistribution({ stats = {} }) {
  const { averageRating = 0, totalReviews = 0, ratingDistribution = {} } = stats;

  const getRatingPercentage = (count) => {
    if (totalReviews === 0) return 0;
    return Math.round((count / totalReviews) * 100);
  };

  return (
    <div className="rating-distribution">
      <div className="rating-summary">
        <div className="average-rating">
          <div className="rating-value">{parseFloat(averageRating).toFixed(1)}</div>
          <div className="rating-stars">
            {/* Ícone de verdade, com nome acessível: o "★" de texto era lido
                como "estrela preta" cinco vezes. */}
            <Rating value={averageRating} showValue={false} />
          </div>
          <div className="rating-count">{totalReviews} avaliações</div>
        </div>

        <div className="rating-bars">
          {[5, 4, 3, 2, 1].map((rating) => {
            const count = ratingDistribution?.[rating] || 0;
            const percentage = getRatingPercentage(count);
            
            return (
              <div key={rating} className="rating-bar-row">
                <div className="rating-label">
                  {rating} {rating === 1 ? 'estrela' : 'estrelas'}
                </div>
                <div className="rating-bar-container">
                  <div className="rating-bar-fill" style={{ width: `${percentage}%` }}></div>
                </div>
                <div className="rating-bar-text">
                  {percentage}% <span className="count">({count})</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
