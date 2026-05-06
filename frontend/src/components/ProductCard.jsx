import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import { useStoreSettings } from '../context/StoreSettingsContext';
import './ProductCard.css';

const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const ProductCard = memo(function ProductCard({ product, badge, onAddToCart }) {
  const { settings } = useStoreSettings();

  const imageUrl = product.image || '/images/placeholder.png';
  const reviewCount = product.reviews?.length || product.reviewCount || 0;
  const avgRating = parseFloat(product.averageRating) || 0;
  const filledStars = Math.round(avgRating);
  const price = parseFloat(product.price) || 0;
  const installments = Math.ceil(price / settings.installmentDivider) || 1;
  const installmentValue = (price / installments).toFixed(2);
  const pixDiscountPercent = settings.pixDiscount || 5;
  const pixPrice = price * (1 - pixDiscountPercent / 100);

  return (
    <div className="product-card">
      <Link
        to={`/products/${product.id}`}
        className="product-image-wrapper"
      >
        <img
          src={imageUrl}
          alt={product.name}
          className="product-image"
          onError={e => { e.target.src = '/images/placeholder.png'; }}
        />
        {product.discount && (
          <span className="discount-badge">-{product.discount}%</span>
        )}
        {badge && <span className={badge.className}>{badge.label}</span>}
      </Link>

      <div className="product-info">
        <Link to={`/products/${product.id}`} className="product-category">
          {product.Category?.name || 'Produtos'}
        </Link>

        <Link to={`/products/${product.id}`} className="product-name">
          {product.name}
        </Link>

        {reviewCount > 0 && (
          <div className="product-rating">
            <span className="stars">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} style={{ color: i < filledStars ? '#f59e0b' : '#d1d5db' }}>&#9733;</span>
              ))}
            </span>
            <span className="rating-text">{reviewCount} avaliações</span>
          </div>
        )}

        <div className="product-price">
          <div className="price-row">
            <span className="price-main">{formatCurrency(price)}</span>
            {product.discount && (
              <span className="price-old">{formatCurrency(price * (1 + product.discount / 100))}</span>
            )}
          </div>
          <span className="price-installment">
            Em até {installments}x de R${installmentValue} sem juros
          </span>
          <span className="price-pix">
            {formatCurrency(pixPrice)} no PIX ({pixDiscountPercent}% off)
          </span>
        </div>

        <button
          className="btn-add-cart"
          onClick={() => onAddToCart(product)}
        >
          <span className="btn-cart-text-full">Adicionar ao Carrinho</span>
          <span className="btn-cart-text-short">+ Carrinho</span>
        </button>
      </div>
    </div>
  );
});

export default ProductCard;
