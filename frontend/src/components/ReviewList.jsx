import { useState, useEffect } from 'react';

import api from '../services/api';
import RatingDistribution from './RatingDistribution';
import './ReviewList.css';
import Rating from './ui/Rating';
import { CalendarBlank, Check, ThumbsDown, ThumbsUp, UserCircle } from '@phosphor-icons/react';

export default function ReviewList({ reviews = [], onRefresh, sortBy = 'newest', stats = {} }) {
  const [sortedReviews, setSortedReviews] = useState(reviews);
  const [selectedSort, setSelectedSort] = useState(sortBy);
  const [ratingFilter, setRatingFilter] = useState('');
  const [markedHelpful, setMarkedHelpful] = useState(new Set());

  useEffect(() => {
    let filtered = [...reviews];

    // Filtrar por rating se selecionado
    if (ratingFilter) {
      filtered = filtered.filter(r => r.rating >= parseInt(ratingFilter));
    }

    // Ordenar
    switch (selectedSort) {
      case 'helpful':
        filtered.sort((a, b) => {
          const aScore = (a.helpful || 0) - (a.unhelpful || 0);
          const bScore = (b.helpful || 0) - (b.unhelpful || 0);
          return bScore - aScore;
        });
        break;
      case 'rating-high':
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      case 'rating-low':
        filtered.sort((a, b) => a.rating - b.rating);
        break;
      case 'newest':
      default:
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    setSortedReviews(filtered);
  }, [reviews, selectedSort, ratingFilter]);

  const handleMarkHelpful = async (reviewId, helpful) => {
    try {
      const response = await api.post(`/reviews/${reviewId}/helpful`, { helpful });
      
      if (response.status === 200) {
        setMarkedHelpful(prev => new Set(prev).add(reviewId));
        onRefresh?.();
      }
    } catch (error) {
      console.error('Erro ao marcar como útil:', error);
    }
  };

  const getHelpfulPercentage = (review) => {
    const total = (review.helpful || 0) + (review.unhelpful || 0);
    if (total === 0) return 0;
    return Math.round(((review.helpful || 0) / total) * 100);
  };

  const getTotalHelpful = (review) => {
    return (review.helpful || 0) + (review.unhelpful || 0);
  };

  if (reviews.length === 0) {
    return (
      <div className="reviews-empty">
        <p>Este produto ainda não tem avaliações.</p>
      </div>
    );
  }

  return (
    <div className="review-list">
      {/* Rating Distribution */}
      {Object.keys(stats).length > 0 && (
        <RatingDistribution stats={stats} />
      )}

      <div className="reviews-header">
        <p className="reviews-total">
          {sortedReviews.length === reviews.length
            ? `${reviews.length} ${reviews.length === 1 ? 'avaliação' : 'avaliações'}`
            : `${sortedReviews.length} de ${reviews.length} avaliações`}
        </p>
        <div className="reviews-controls">
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="filter-select small"
            aria-label="Filtrar por nota"
          >
            <option value="">Todas as avaliações</option>
            <option value="5">5 estrelas</option>
            <option value="4">4 estrelas ou mais</option>
            <option value="3">3 estrelas ou mais</option>
            <option value="2">2 estrelas ou mais</option>
            <option value="1">1 estrela ou mais</option>
          </select>

          <select
            value={selectedSort}
            onChange={(e) => setSelectedSort(e.target.value)}
            className="filter-select small"
            aria-label="Ordenar avaliações"
          >
            <option value="newest">Mais recentes</option>
            <option value="helpful">Mais úteis</option>
            <option value="rating-high">Maior nota</option>
            <option value="rating-low">Menor nota</option>
          </select>
        </div>
      </div>

      {sortedReviews.length === 0 && (
        <p className="reviews-empty-filter">Nenhuma avaliação com essa nota.</p>
      )}

      <div className="reviews-container">
        {sortedReviews.map((review, index) => (
          <div key={review.id} className="review-item motion-rise" style={{ '--delay': index + 1 }}>
            <div className="review-header">
              <div className="review-rating-section">
                <Rating value={review.rating} size={14} showValue={false} />
                <h4 className="review-title">{review.title}</h4>
              </div>
              <div className="review-meta">
                <span className="review-author">
                  <UserCircle size={14} /> {review.user?.name || 'Usuário Anônimo'}
                </span>
                <span className="review-date">
                  <CalendarBlank size={14} /> {new Date(review.createdAt).toLocaleDateString('pt-BR', { year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
                {review.verified && (
                  <span className="verified-badge"><Check size={12} /> Compra verificada</span>
                )}
              </div>
            </div>

            {review.comment && (
              <p className="review-comment">{review.comment}</p>
            )}

            <div className="review-footer">
              <div className="review-helpful">
                <button
                  className={`btn-helpful ${markedHelpful.has(review.id) ? 'voted' : ''}`}
                  onClick={() => handleMarkHelpful(review.id, true)}
                  title="Este comentário foi útil"
                  disabled={markedHelpful.has(review.id)}
                >
                  <ThumbsUp size={14} /> Útil <span className="count">({review.helpful || 0})</span>
                </button>
                <button
                  className={`btn-helpful ${markedHelpful.has(review.id) ? 'voted' : ''}`}
                  onClick={() => handleMarkHelpful(review.id, false)}
                  title="Este comentário não foi útil"
                  disabled={markedHelpful.has(review.id)}
                >
                  <ThumbsDown size={14} /> Não útil <span className="count">({review.unhelpful || 0})</span>
                </button>
              </div>

              {getTotalHelpful(review) > 0 && (
                <div className="helpful-percentage">
                  <div className="percentage-bar">
                    <div className="percentage-fill" style={{ width: `${getHelpfulPercentage(review)}%` }}></div>
                  </div>
                  <span className="percentage-text">{getHelpfulPercentage(review)}% útil</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
