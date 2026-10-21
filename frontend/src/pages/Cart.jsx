import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

import { CartErrorBoundary } from './CartErrorBoundary';
import ImageWithFallback from '../components/ImageWithFallback';
import ShippingEstimator from '../components/ShippingEstimator';
import { toast } from '../components/ui/feedback';
import useAnimatedNumber from '../utils/useAnimatedNumber';
import api from '../services/api';
import './Cart.css';
import { ArrowRight, Lock, MapPin, Minus, Plus, ShoppingCart, Storefront, Tag, Trash, Truck } from '@phosphor-icons/react';

export default function Cart() {
  const { cartItems, purchasableItems, removeFromCart, restoreItem, updateQuantity, getTotal } = useCart();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [deliveryMethod, setDeliveryMethod] = useState('delivery');

  const formatCurrency = (value) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));

  // Vai direto para /checkout: sem login, o PrivateRoute manda para o login
  // guardando o destino, e o cliente volta ao checkout com o carrinho intacto.
  const handleCheckout = () => {
    navigate('/checkout', { state: { pickupInStore: deliveryMethod === 'pickup' } });
  };

  // O item desliza para fora e o aviso oferece "Desfazer", que o devolve na
  // mesma posicao. Antes a lixeira removia sem volta.
  const handleRemove = (id) => {
    const posicao = cartItems.findIndex((i) => i.id === id);
    const item = cartItems[posicao];
    setRemovingId(id);
    setTimeout(() => {
      removeFromCart(id);
      setRemovingId(null);
      if (item) {
        toast.info(`${item.name} saiu do carrinho.`, {
          action: { label: 'Desfazer', onClick: () => restoreItem(item, posicao) },
        });
      }
    }, 220);
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponError('');
    setCouponLoading(true);
    try {
      const response = await api.post('/coupons/validate', { code: couponCode, orderTotal: getTotal() });
      setCouponApplied(response.data.coupon);
    } catch (err) {
      setCouponError(err.response?.data?.message || 'Cupom inválido ou expirado');
    } finally {
      setCouponLoading(false);
    }
  };

  const discount = couponApplied ? couponApplied.discount : 0;
  const subtotal = getTotal();
  const total = subtotal - discount;
  const totalAnimado = useAnimatedNumber(total);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartErrorBoundary>
      <div className="cart-page">
        <div className="container">
          <div className="cart-page-header">
            <h1><ShoppingCart className="cart-title-icon" />Carrinho</h1>
            {cartItems.length > 0 && (
              <span className="cart-item-count">{itemCount} {itemCount === 1 ? 'item' : 'itens'}</span>
            )}
          </div>

          {cartItems && cartItems.length === 0 ? (
            <div className="empty-cart">
              <div className="empty-cart-illustration"><ShoppingCart /></div>
              <h2>Seu carrinho está vazio</h2>
              <p>Adicione produtos ao carrinho para continuar comprando.</p>
              <Link to="/products" className="empty-cart-btn">Ver produtos <ArrowRight /></Link>
            </div>
          ) : (
            <div className="cart-content">
              <div className="cart-main">
                <div className="cart-items-card">
                  <div className="cart-header">
                    <span className="col-produto">Produto</span>
                    <span className="col-preco">Preço</span>
                    <span className="col-qtd">Qtd.</span>
                    <span className="col-subtotal">Subtotal</span>
                    <span className="col-acao"></span>
                  </div>
                  <div className="cart-items-list">
                    {cartItems.map((item, index) => {
                      const stockLimit = Number.isFinite(Number(item.stock)) && Number(item.stock) >= 0
                        ? Number(item.stock)
                        : Infinity;
                      const reachedStockLimit = Number.isFinite(stockLimit) && item.quantity >= stockLimit;

                      return (
                      <div
                        key={item.id}
                        className={`cart-item${removingId === item.id ? ' cart-item--removing' : ''}`}
                        style={{ animationDelay: `${index * 0.07}s` }}
                      >
                        <div className="col-produto">
                          <Link to={`/products/${item.id}`} className="cart-item-image-link">
                            <ImageWithFallback src={item.image} alt={item.name} width={80} height={80} className="cart-item-img" />
                          </Link>
                          <div className="cart-item-info">
                            <Link to={`/products/${item.id}`} className="cart-item-name">{item.name}</Link>
                            {/* A descrição truncada saiu daqui: no carrinho o
                                cliente já decidiu o que quer, e 60 caracteres
                                cortados no meio de uma frase só poluíam a
                                linha. A linha agora tem só o essencial —
                                imagem, nome, preço, quantidade e subtotal. */}
                            <button className="cart-item-remove-mobile" onClick={() => handleRemove(item.id)}>
                              <Trash /> Remover
                            </button>
                          </div>
                        </div>
                        <div className="col-preco" data-label="Preço:">{formatCurrency(item.price)}</div>
                        <div className="col-qtd" data-label="Quantidade:">
                          <div className="qty-control">
                            {/* Trava em 1: antes o "−" chegava a zero e o item sumia da
                                lista sem aviso, no meio de um gesto que o cliente faz
                                para ajustar quantidade. Remover é so pela lixeira. */}
                            <button
                              className="qty-btn"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              title={item.quantity <= 1 ? 'Use a lixeira para remover o item' : 'Remover uma unidade'}
                              aria-label="Diminuir quantidade"
                            ><Minus /></button>
                            <input
                              type="number"
                              className="qty-input"
                              value={item.quantity}
                              min="1"
                              max={Number.isFinite(stockLimit) ? stockLimit : undefined}
                              aria-label={`Quantidade de ${item.name}`}
                              onChange={e => {
                                const qty = parseInt(e.target.value, 10);
                                if (!isNaN(qty) && qty > 0) {
                                  updateQuantity(item.id, Number.isFinite(stockLimit) ? Math.min(qty, stockLimit) : qty);
                                }
                              }}
                            />
                            <button
                              className="qty-btn"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={reachedStockLimit}
                              title={reachedStockLimit ? 'Quantidade máxima em estoque atingida' : 'Adicionar unidade'}
                              aria-label="Aumentar quantidade"
                            >
                              <Plus />
                            </button>
                          </div>
                        </div>
                        <div className="col-subtotal" data-label="Subtotal:"><strong>{formatCurrency(item.price * item.quantity)}</strong></div>
                        <div className="col-acao">
                          <button type="button" className="remove-btn" onClick={() => handleRemove(item.id)} aria-label={`Remover ${item.name} do carrinho`}><Trash aria-hidden="true" /></button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>

                <div className="cart-coupon-card">
                  <div className="coupon-header"><Tag className="coupon-icon" /><span>Cupom de desconto</span></div>
                  {couponApplied ? (
                    <div className="coupon-success">
                      <div className="coupon-success-info">
                        <span className="coupon-badge">{couponApplied.code}</span>
                        <span className="coupon-discount-label">
                          {couponApplied.discountType === 'percentage'
                            ? `${couponApplied.discountValue}% de desconto`
                            : `${formatCurrency(couponApplied.discountValue)} de desconto`}
                        </span>
                      </div>
                      <button className="coupon-remove-btn" onClick={() => { setCouponApplied(null); setCouponCode(''); }}>Remover</button>
                    </div>
                  ) : (
                    <div className="coupon-input-row">
                      <input
                        type="text"
                        className="coupon-input"
                        placeholder="Digite o código do cupom"
                        value={couponCode}
                        onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponError(''); }}
                        onKeyDown={e => e.key === 'Enter' && handleApplyCoupon()}
                      />
                      <button className="coupon-apply-btn" onClick={handleApplyCoupon} disabled={couponLoading || !couponCode.trim()}>
                        {couponLoading ? 'Aplicando...' : 'Aplicar'}
                      </button>
                    </div>
                  )}
                  {couponError && <p className="coupon-error">{couponError}</p>}
                </div>

                <div className="cart-delivery-selector">
                  <label
                    className={`delivery-option${deliveryMethod === 'delivery' ? ' delivery-option--active' : ''}`}
                    onClick={() => setDeliveryMethod('delivery')}
                  >
                    <input type="radio" name="deliveryMethod" value="delivery" checked={deliveryMethod === 'delivery'} onChange={() => setDeliveryMethod('delivery')} />
                    <Truck className="delivery-option-icon" />
                    <div>
                      <strong>Entrega no endereço</strong>
                      <span>Você escolhe o método no checkout</span>
                    </div>
                  </label>
                  <label
                    className={`delivery-option${deliveryMethod === 'pickup' ? ' delivery-option--active' : ''}`}
                    onClick={() => setDeliveryMethod('pickup')}
                  >
                    <input type="radio" name="deliveryMethod" value="pickup" checked={deliveryMethod === 'pickup'} onChange={() => setDeliveryMethod('pickup')} />
                    <Storefront className="delivery-option-icon" />
                    <div>
                      <strong>Retirar na Ferragem</strong>
                      <span>Gratuito · Retirar no balcão</span>
                    </div>
                  </label>
                  {deliveryMethod === 'pickup' && (
                    <div className="pickup-address-info">
                      <MapPin />
                      <span>Rua Cabo Luís Quevedo, 4475 — Uruguaiana, RS</span>
                    </div>
                  )}
                </div>

                {deliveryMethod === 'delivery' && purchasableItems.length > 0 && (
                  <ShippingEstimator items={purchasableItems.map((i) => ({ productId: i.id, quantity: i.quantity }))} />
                )}
              </div>

              <div className="cart-summary">
                <div className="summary-card">
                  <h3 className="summary-title">Resumo da compra</h3>
                  <div className="summary-lines">
                    <div className="summary-line">
                      <span>Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'itens'})</span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="summary-line summary-line--discount">
                        <span>Cupom ({couponApplied?.code})</span>
                        <span>-{formatCurrency(discount)}</span>
                      </div>
                    )}
                    {deliveryMethod === 'delivery' ? (
                      <div className="summary-line">
                        <span>Frete</span>
                        <span className="shipping-tbd">A calcular</span>
                      </div>
                    ) : (
                      <div className="summary-line summary-line--free">
                        <span>Retirada na loja</span>
                        <span className="shipping-free">Grátis</span>
                      </div>
                    )}
                  </div>
                  <div className="summary-divider" />
                  <div className="summary-total" aria-live="polite">
                    <span>Total</span>
                    {/* O valor anima; o leitor de tela recebe so o final. */}
                    <span aria-hidden="true">{formatCurrency(totalAnimado)}</span>
                    <span className="visually-hidden">{formatCurrency(total)}</span>
                  </div>
                  {discount > 0 && (
                    <p className="summary-savings">Você está economizando {formatCurrency(discount)}!</p>
                  )}
                  <button className="checkout-btn" onClick={handleCheckout}>
                    <Lock />Ir para o pagamento
                  </button>
                  <Link to="/products" className="continue-btn">Continuar comprando</Link>
                  <div className="security-badge"><Lock />Pagamento processado pelo Mercado Pago</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </CartErrorBoundary>
  );
}
