import { useState } from 'react';
import { Star, X, Check } from '@phosphor-icons/react';
import api from '../services/api';
import './ReviewForm.css';

const StarSelector = ({ rating, onRatingChange }) => {
  const [hoverRating, setHoverRating] = useState(0);

  return (
    <div className="star-selector">
      <div className="stars-container">
        {[1, 2, 3, 4, 5].map(star => (
          <button
            key={star}
            type="button"
            className={`star-btn ${star <= (hoverRating || rating) ? 'filled' : ''}`}
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(0)}
            onClick={() => onRatingChange(star)}
            aria-label={`Avaliação de ${star} estrelas`}
          >
            ★
          </button>
        ))}
      </div>
      <span className="rating-text">{rating} {rating === 1 ? 'estrela' : 'estrelas'}</span>
    </div>
  );
};

export default function ReviewForm({ onSubmitSuccess, isOpen, onClose, productId }) {
  const [formData, setFormData] = useState({
    rating: 5,
    title: '',
    comment: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const finalProductId = productId || window.location.pathname.split('/').pop();
      const parsedProductId = parseInt(finalProductId);
      
      // Validar que productId é válido
      if (isNaN(parsedProductId) || parsedProductId < 1) {
        setError('ID do produto inválido');
        setLoading(false);
        return;
      }

      // Validar rating (deve estar entre 1-5)
      const parsedRating = parseInt(formData.rating);
      if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
        setError('Avaliação deve ser entre 1 e 5 estrelas');
        setLoading(false);
        return;
      }

      // Validar título e comentário
      if (!formData.title || formData.title.trim().length === 0) {
        setError('Título da avaliação é obrigatório');
        setLoading(false);
        return;
      }

      const response = await api.post('/reviews', {
        productId: parsedProductId,
        ...formData,
        rating: parsedRating
      });

      setSuccess(true);
      setFormData({ rating: 5, title: '', comment: '' });
      
      setTimeout(() => {
        setSuccess(false);
        onSubmitSuccess?.();
        onClose?.();
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao enviar avaliação');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="review-form-overlay" onClick={onClose}>
      <div className="review-form-modal" onClick={e => e.stopPropagation()}>
        <div className="form-header">
          <h2>Deixe sua Avaliação</h2>
          <button className="close-btn" onClick={onClose} type="button"><X size={18} /></button>
        </div>

        {success ? (
          <div className="success-message">
            <div className="success-icon"><Check size={32} /></div>
            <p>Avaliação enviada com sucesso!</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="review-form">
            <div className="form-group">
              <label>Sua Avaliação</label>
              <StarSelector 
                rating={formData.rating}
                onRatingChange={(rating) => setFormData(prev => ({ ...prev, rating }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="title">Título da Avaliação</label>
              <input
                id="title"
                type="text"
                name="title"
                placeholder="ex: Produto excelente!"
                value={formData.title}
                onChange={handleInputChange}
                required
                maxLength="100"
              />
              <small className="char-count">{formData.title.length}/100</small>
            </div>

            <div className="form-group">
              <label htmlFor="comment">Sua Avaliação (opcional)</label>
              <textarea
                id="comment"
                name="comment"
                placeholder="Conte sua experiência com este produto..."
                value={formData.comment}
                onChange={handleInputChange}
                rows="5"
                maxLength="1000"
              />
              <small className="char-count">{formData.comment.length}/1000</small>
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="form-actions">
              <button 
                type="button" 
                className="btn-secondary"
                onClick={onClose}
                disabled={loading}
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                className="btn-primary"
                disabled={loading || !formData.title}
              >
                {loading ? 'Enviando...' : 'Enviar Avaliação'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
