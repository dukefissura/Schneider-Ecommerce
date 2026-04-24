import './RatingDistribution.css';

export default function RatingDistribution({ stats = {} }) {
  const { averageRating = 0, totalReviews = 0, ratingDistribution = {} } = stats;

  const getRatingPercentage = (count) => {
    if (totalReviews === 0) return 0;
    return Math.round((count / totalReviews) * 100);
  };

  const renderStars = (rating) => {
    return (
      <div className="mini-stars">
        {[1, 2, 3, 4, 5].map(i => (
          <span key={i} className={`mini-star ${i <= rating ? 'filled' : ''}`}>
            ★
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="rating-distribution">
      <div className="rating-summary">
        <div className="average-rating">
          <div className="rating-value">{parseFloat(averageRating).toFixed(1)}</div>
          <div className="rating-stars">
            {renderStars(Math.round(averageRating))}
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
                  {rating}★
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
