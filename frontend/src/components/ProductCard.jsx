import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShoppingCart } from '@phosphor-icons/react';

import ImageWithFallback from './ImageWithFallback';
import Price from './ui/Price';
import Rating from './ui/Rating';
import { getOptimizedImageUrl, getResponsiveSizes, getSrcSet } from '../utils/imageOptimization';
import { prefetchRota } from '../utils/prefetch';
import { caminhoDoProduto } from '../utils/slug';
import './ProductCard.css';

const CONFIRMACAO_MS = 1500;

/**
 * Card de produto da vitrine.
 *
 * Preco via <Price> (utils/pricing.js), o mesmo calculo da pagina do produto
 * e do valor cobrado. O card antigo montava um preco "De" multiplicando o
 * preco por um campo `discount` que nao existe no modelo — nunca aparecia,
 * mas inventaria um preco anterior no dia em que o campo surgisse. "De" so
 * com `compareAtPrice` real, dentro do <Price>.
 *
 * `onAddToCart(produto, quantidade, imagem)` devolve quantas unidades
 * entraram; o botao confirma "Adicionado" por 1,5 s quando entrou algo.
 */
const ProductCard = memo(function ProductCard({ product, badge, onAddToCart, priority = false }) {
  const imagemRef = useRef(null);
  const [adicionado, setAdicionado] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const imageUrl = getOptimizedImageUrl(product.image || '/images/placeholder.png', { width: 420 });
  const reviewCount = product.reviews?.length || product.reviewCount || 0;
  const esgotado = Number(product.stock) <= 0;
  const link = caminhoDoProduto(product);

  const adicionar = () => {
    const entraram = onAddToCart?.(product, 1, imagemRef.current?.querySelector('img') || null);
    if (entraram > 0) {
      setAdicionado(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setAdicionado(false), CONFIRMACAO_MS);
    }
  };

  return (
    <article className="product-card" onPointerEnter={() => prefetchRota('produto')} onFocus={() => prefetchRota('produto')}>
      <Link
        to={link}
        viewTransition
        className="product-image-wrapper"
        ref={imagemRef}
        tabIndex={-1}
        aria-hidden="true"
        style={{ viewTransitionName: `produto-${product.id}` }}
      >
        <ImageWithFallback
          src={imageUrl}
          alt=""
          width={420}
          height={420}
          className="product-image"
          sizes={getResponsiveSizes('product-card')}
          srcSet={getSrcSet(product.image, [240, 360, 480, 720])}
          // Cards da primeira dobra carregam eager; o resto espera a rolagem.
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'low'}
        />
        {esgotado
          ? <span className="product-badge badge-out">Esgotado</span>
          : badge && <span className={`product-badge ${badge.cls || badge.className || ''}`}>{badge.label}</span>}
      </Link>

      <div className="product-info">
        {product.Category?.name && (
          <span className="product-category">{product.Category.name}</span>
        )}

        {/* O nome e o unico link focavel do card: a imagem repete o mesmo
            destino e ficaria como uma parada de Tab a mais. */}
        <h3 className="product-name-heading">
          <Link to={link} viewTransition className="product-name">{product.name}</Link>
        </h3>

        {/* Sempre ocupa a altura (visibility), para os cards da mesma fileira
            ficarem alinhados com ou sem avaliacao. */}
        <div className="product-rating" style={reviewCount === 0 ? { visibility: 'hidden' } : undefined}>
          <Rating value={product.averageRating} count={reviewCount} size={13} showValue={false} />
        </div>

        <Price product={product} size="sm" className="product-card-price" />

        <button
          type="button"
          className={`btn-add-cart${adicionado ? ' is-added' : ''}`}
          onClick={adicionar}
          disabled={esgotado}
          aria-label={esgotado ? `${product.name} esgotado` : `Adicionar ${product.name} ao carrinho`}
        >
          <span className="btn-add-cart-label">
            {esgotado
              ? 'Esgotado'
              : adicionado
                ? <><Check weight="bold" aria-hidden="true" /> Adicionado</>
                : <><ShoppingCart aria-hidden="true" /><span className="btn-cart-text-full">Adicionar ao carrinho</span><span className="btn-cart-text-short">Adicionar</span></>}
          </span>
        </button>
      </div>
    </article>
  );
});

export default ProductCard;
