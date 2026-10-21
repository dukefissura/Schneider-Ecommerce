import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { pixDiscountForItems, round2 } from '../utils/pricing';

import api from '../services/api';
import ImageWithFallback from '../components/ImageWithFallback';
import './Checkout.css';
import { Barcode, CaretRight, Check, CheckCircle, ClipboardText, Copy, CreditCard, Lock, MapPin, Plus, QrCode, Storefront, Tag, Truck, WarningCircle } from '@phosphor-icons/react';

const STEPS = [
  { id: 1, label: 'Endereço', icon: MapPin },
  { id: 2, label: 'Entrega', icon: Truck },
  { id: 3, label: 'Cupom', icon: Tag },
  { id: 4, label: 'Revisão', icon: ClipboardText },
  { id: 5, label: 'Pagamento', icon: CreditCard },
];

export default function Checkout() {
  // So os itens compraveis vao para o pedido: um produto que esgotou depois
  // de entrar no carrinho continua la, marcado, mas fica fora da compra.
  const { purchasableItems: cartItems, getTotal, removeFromCart } = useCart();
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const isPickup = location.state?.pickupInStore === true;

  const [step, setStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('pix'); // 'pix' | 'credit_card' | 'boleto'
  const [pixData, setPixData] = useState(null);
  const [pixCopied, setPixCopied] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [payerCpf, setPayerCpf] = useState('');
  const [orderCreatedId, setOrderCreatedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showNewAddress, setShowNewAddress] = useState(false);

  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  const [shippingMethod, setShippingMethod] = useState('standard');
  const [shippingMethods, setShippingMethods] = useState([]);
  // Derivado do metodo escolhido, nunca guardado a parte: dois estados que
  // precisam andar juntos acabam divergindo.
  const shippingCost = isPickup
    ? 0
    : parseFloat(shippingMethods.find((m) => String(m.id) === String(shippingMethod))?.price) || 0;

  const [addressForm, setAddressForm] = useState({
    name: '', phone: '', cep: '', street: '', number: '',
    complement: '', neighborhood: '', city: '', state: '', isDefault: false
  });

  useEffect(() => {
    if (cartItems.length === 0 && !orderCreatedId) { navigate('/cart'); return; }
    if (!isPickup) fetchAddresses();
  }, [cartItems.length, navigate, isPickup, orderCreatedId]);

  // Opcoes de entrega pela cotacao do servidor, que aplica o limite de frete
  // gratis como o pedido aplica. Antes a tela listava o preco cheio do metodo
  // (GET /shipping/methods) e o pedido cobrava zero acima do limite: total
  // exibido diferente do cobrado. Recalcula se os itens mudarem.
  const chaveItens = cartItems.map((i) => `${i.id}:${i.quantity}`).join(',');
  useEffect(() => {
    if (isPickup || !chaveItens) return undefined;
    let ativo = true;
    const items = chaveItens.split(',').map((par) => {
      const [productId, quantity] = par.split(':').map(Number);
      return { productId, quantity };
    });
    api.post('/shipping/quote', { items })
      .then((r) => {
        if (!ativo) return;
        const data = (r.data?.options || [])
          .filter((o) => o.id !== 'pickup')
          .map((o) => ({ id: o.id, name: o.label, description: o.estimatedDays, price: o.cost, free: o.free }));
        setShippingMethods(data);
        // Mantem a escolha do cliente se ela continua disponivel.
        setShippingMethod((atual) => {
          const escolhido = data.find((m) => String(m.id) === String(atual)) || data[0];
          return escolhido ? String(escolhido.id) : atual;
        });
      })
      .catch((e) => console.error('Erro ao carregar métodos de entrega', e));
    return () => { ativo = false; };
  }, [chaveItens, isPickup]);

  const fetchAddresses = async () => {
    try {
      const r = await api.get('/addresses');
      setAddresses(r.data);
      if (r.data.length > 0) {
        const def = r.data.find(a => a.isDefault);
        setSelectedAddressId(def ? def.id : r.data[0].id);
      } else {
        setShowNewAddress(true);
      }
    } catch {
      setError('Erro ao carregar endereços.');
    }
  };

  const handleAddressFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAddressForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const r = await api.post('/addresses', addressForm);
      setAddresses(prev => [...prev, r.data]);
      setSelectedAddressId(r.data.id);
      setShowNewAddress(false);
      setAddressForm({ name: '', phone: '', cep: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '', isDefault: false });
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao salvar endereço');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponError('');
    setCouponLoading(true);
    try {
      const r = await api.post('/coupons/validate', { code: couponCode, orderTotal: getTotal() });
      setCouponApplied(r.data.coupon);
    } catch (err) {
      setCouponError(err.response?.data?.message || 'Cupom inválido ou expirado');
    } finally {
      setCouponLoading(false);
    }
  };

  // Desconto PIX previsto para o carrinho atual. Usa a mesma regra que o
  // servidor aplica ao valor cobrado (utils/pricing.js espelha
  // PaymentController.resolvePixAmount) — antes o badge anunciava "5% OFF" e
  // nem o resumo nem a cobranca descontavam nada.
  const pixDiscount = pixDiscountForItems(cartItems, settings.pixDiscount);

  const calculateTotal = () => {
    let t = getTotal();
    if (couponApplied) t -= couponApplied.discount;
    t += shippingCost;
    // O desconto do PIX incide so sobre os itens, nunca sobre o frete.
    if (paymentMethod === 'pix') t -= pixDiscount;
    return round2(Math.max(0, t));
  };

  // Ref-based guard prevents duplicate orders from rapid double-clicks,
  // even before React re-renders and disables the button.
  const isSubmittingRef = useRef(false);

  const handleCreateOrder = async () => {
    if (isSubmittingRef.current) return;
    if (!isPickup && !selectedAddressId) { setError('Selecione um endereço de entrega'); return; }
    if (!Array.isArray(cartItems) || cartItems.length === 0) { setError('Carrinho está vazio'); return; }
    const invalidItems = cartItems.filter(item => !item.quantity || item.quantity < 1 || !Number.isInteger(item.quantity));
    if (invalidItems.length > 0) { setError('Alguns itens possuem quantidade inválida'); return; }

    setError('');
    isSubmittingRef.current = true;
    setLoading(true);
    try {
      let shippingAddressText;
      let addressId;
      if (isPickup) {
        shippingAddressText = 'Retirada na loja — Rua Cabo Luís Quevedo, 4475, Uruguaiana — RS';
        addressId = null;
      } else {
        const addr = addresses.find(a => a.id === selectedAddressId);
        shippingAddressText = `${addr.street}, ${addr.number}${addr.complement ? ', ' + addr.complement : ''} - ${addr.neighborhood}, ${addr.city} - ${addr.state}, ${addr.cep}`;
        addressId = selectedAddressId;
      }
      // O servidor calcula subtotal, desconto, frete e total a partir do
      // catalogo e do metodo de entrega escolhido — enviar valores aqui nao
      // teria efeito (e permitiria manipular o preco, se fosse aceito).
      const orderData = {
        items: cartItems.map(item => ({ productId: item.id, quantity: item.quantity })),
        shippingAddress: shippingAddressText,
        shippingMethod: isPickup ? 'pickup' : shippingMethod,
        couponId: couponApplied?.id,
        addressId
      };
      const r = await api.post('/orders', orderData);
      setOrderCreatedId(r.data.order.id);
      cartItems.forEach((item) => removeFromCart(item.id));
      setStep(5);
    } catch (err) {
      const status = err.response?.status;
      const message = err.response?.data?.message || 'Erro ao criar pedido';
      if (status === 401) setError('Sua sessão expirou. Por favor, faça login novamente.');
      else if (status === 409) setError('Estoque insuficiente para alguns produtos.');
      else setError(message);
    } finally {
      isSubmittingRef.current = false;
      setLoading(false);
    }
  };

  const handleCreatePixPayment = async () => {
    if (!payerCpf.trim()) {
      setPaymentError('Informe seu CPF para gerar o PIX.');
      return;
    }
    setPaymentError('');
    setPaymentLoading(true);
    try {
      const resp = await api.post('/payments/create-pix', {
        orderId: orderCreatedId,
        payerEmail: user.email,
        payerFirstName: user.name?.split(' ')[0] || '',
        payerLastName: user.name?.split(' ').slice(1).join(' ') || '',
        payerCpf,
      });
      setPixData(resp.data);
    } catch (err) {
      setPaymentError(err.response?.data?.message || 'Erro ao gerar PIX.');
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleMercadoPagoRedirect = async () => {
    setPaymentError('');
    setPaymentLoading(true);
    try {
      const resp = await api.post('/payments/create-preference', { orderId: orderCreatedId });
      window.location.href = resp.data.sandboxInitPoint || resp.data.initPoint;
    } catch (err) {
      setPaymentError(err.response?.data?.message || 'Erro ao iniciar pagamento.');
      setPaymentLoading(false);
    }
  };

  const copyPix = () => {
    if (pixData?.pixCopyPaste) {
      navigator.clipboard.writeText(pixData.pixCopyPaste);
      setPixCopied(true);
      setTimeout(() => setPixCopied(false), 2500);
    }
  };

  const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v || 0));
  const subtotal = getTotal();
  const discount = couponApplied ? couponApplied.discount : 0;
  const total = calculateTotal();
  const itemCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  const selectedAddress = addresses.find(a => a.id === selectedAddressId);
  const selectedShipping = shippingMethods.find(m => String(m.id) === String(shippingMethod));

  const canAdvance = () => {
    if (step === 1) return isPickup || (!!selectedAddressId && !showNewAddress);
    return true;
  };

  const nextStep = () => { if (step < 5) setStep(s => s + 1); };
  const prevStep = () => { if (step > 1) setStep(s => s - 1); };

  return (
    <div className="checkout-page">
      <div className="checkout-container">

        {/* Page Title */}
        <div className="checkout-title-row">
          <h1>Finalizar compra</h1>
          <Link to="/cart" className="back-to-cart">← Voltar ao carrinho</Link>
        </div>

        {/* Stepper */}
        <div className="checkout-stepper">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isDone = step > s.id;
            const isActive = step === s.id;
            return (
              <React.Fragment key={s.id}>
                <div
                  className={`stepper-item${isActive ? ' stepper-item--active' : ''}${isDone ? ' stepper-item--done' : ''}`}
                  onClick={() => isDone && setStep(s.id)}
                  style={{ cursor: isDone ? 'pointer' : 'default' }}
                >
                  <div className="stepper-circle">
                    {isDone ? <Check /> : <Icon />}
                  </div>
                  <span className="stepper-label">{s.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`stepper-line${isDone ? ' stepper-line--done' : ''}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {error && (
          <div className="checkout-alert">
            <WarningCircle size={18} aria-hidden="true" /> {error}
          </div>
        )}

        <div className="checkout-layout">
          {/* LEFT: Steps */}
          <div className="checkout-steps-panel">

            {/* STEP 1: ADDRESS */}
            {step === 1 && (
              <div className="step-panel">
                <div className="step-panel-header">
                  <MapPin className="step-panel-icon" />
                  <h2>Endereço de entrega</h2>
                </div>

                {addresses.length > 0 && !showNewAddress && (
                  <div className="addresses-grid">
                    {addresses.map(addr => (
                      <label key={addr.id} className={`address-card${selectedAddressId === addr.id ? ' address-card--selected' : ''}`}>
                        <input type="radio" name="address" value={addr.id} checked={selectedAddressId === addr.id} onChange={() => setSelectedAddressId(addr.id)} />
                        <div className="address-card-check"><Check /></div>
                        <div className="address-card-body">
                          <strong>{addr.name}</strong>
                          <p>{addr.street}, {addr.number}{addr.complement ? `, ${addr.complement}` : ''}</p>
                          <p>{addr.neighborhood}, {addr.city} – {addr.state}</p>
                          <p className="address-cep">CEP: {addr.cep}</p>
                        </div>
                        {addr.isDefault && <span className="address-default-badge">Padrão</span>}
                      </label>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className={`btn-add-address${showNewAddress ? ' btn-add-address--cancel' : ''}`}
                  onClick={() => setShowNewAddress(!showNewAddress)}
                >
                  {showNewAddress ? 'Cancelar' : <><Plus aria-hidden="true" /> Novo endereço</>}
                </button>

                {showNewAddress && (
                  <form onSubmit={handleSaveAddress} className="address-form">
                    <div className="form-row">
                      <div className="form-group">
                        <label>Nome Completo *</label>
                        <input type="text" name="name" value={addressForm.name} onChange={handleAddressFormChange} required placeholder="Ex: João Silva" />
                      </div>
                      <div className="form-group">
                        <label>Telefone *</label>
                        <input type="tel" name="phone" value={addressForm.phone} onChange={handleAddressFormChange} required placeholder="(11) 99999-9999" />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>CEP *</label>
                        <input type="text" name="cep" value={addressForm.cep} onChange={handleAddressFormChange} required placeholder="00000-000" />
                      </div>
                      <div className="form-group">
                        <label>Rua *</label>
                        <input type="text" name="street" value={addressForm.street} onChange={handleAddressFormChange} required />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Número *</label>
                        <input type="text" name="number" value={addressForm.number} onChange={handleAddressFormChange} required />
                      </div>
                      <div className="form-group">
                        <label>Complemento</label>
                        <input type="text" name="complement" value={addressForm.complement} onChange={handleAddressFormChange} placeholder="Apto 101..." />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Bairro *</label>
                        <input type="text" name="neighborhood" value={addressForm.neighborhood} onChange={handleAddressFormChange} required />
                      </div>
                      <div className="form-group">
                        <label>Cidade *</label>
                        <input type="text" name="city" value={addressForm.city} onChange={handleAddressFormChange} required />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Estado *</label>
                        <input type="text" name="state" value={addressForm.state} onChange={handleAddressFormChange} maxLength="2" placeholder="SP" required />
                      </div>
                      <div className="form-group form-group--center">
                        <label className="checkbox-label">
                          <input type="checkbox" name="isDefault" checked={addressForm.isDefault} onChange={handleAddressFormChange} />
                          Usar como endereço padrão
                        </label>
                      </div>
                    </div>
                    <button type="submit" className="btn-save-address" disabled={loading}>
                      {loading ? 'Salvando...' : 'Salvar Endereço'}
                    </button>
                  </form>
                )}

                <div className="step-actions">
                  <div />
                  <button className="btn-next" onClick={nextStep} disabled={!canAdvance()}>
                    Continuar <CaretRight />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: SHIPPING */}
            {step === 2 && (
              <div className="step-panel">
                <div className="step-panel-header">
                  <Truck className="step-panel-icon" />
                  <h2>Opção de entrega</h2>
                </div>
                <div className="shipping-options">
                  {shippingMethods.map(method => (
                    <label
                      key={method.id}
                      className={`shipping-card${String(shippingMethod) === String(method.id) ? ' shipping-card--selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="shipping"
                        value={method.id}
                        checked={String(shippingMethod) === String(method.id)}
                        onChange={() => setShippingMethod(String(method.id))}
                      />
                      <div className="shipping-card-check"><Check /></div>
                      <Truck className="shipping-card-icon" />
                      <div className="shipping-card-body">
                        <strong>{method.name}</strong>
                        <span>{method.description}</span>
                      </div>
                      <span className="shipping-card-price">{method.free ? 'Grátis' : fmt(parseFloat(method.price))}</span>
                    </label>
                  ))}
                </div>
                <div className="step-actions">
                  <button className="btn-back" onClick={prevStep}>← Voltar</button>
                  <button className="btn-next" onClick={nextStep}>Continuar <CaretRight /></button>
                </div>
              </div>
            )}

            {/* STEP 3: COUPON */}
            {step === 3 && (
              <div className="step-panel">
                <div className="step-panel-header">
                  <Tag className="step-panel-icon" />
                  <h2>Cupom de desconto</h2>
                </div>
                <p className="step-subtitle">Tem um cupom? Aplique abaixo para obter desconto.</p>
                {couponApplied ? (
                  <div className="coupon-applied-box">
                    <div className="coupon-applied-left">
                      <Tag />
                      <div>
                        <strong>{couponApplied.code}</strong>
                        <span>
                          {couponApplied.discountType === 'percentage'
                            ? `${couponApplied.discountValue}% de desconto`
                            : `${fmt(couponApplied.discountValue)} de desconto`}
                        </span>
                      </div>
                    </div>
                    <button className="coupon-remove-btn" onClick={() => { setCouponApplied(null); setCouponCode(''); }}>Remover</button>
                  </div>
                ) : (
                  <div className="coupon-field">
                    <input
                      type="text"
                      className="coupon-input"
                      placeholder="SEUCUPOM"
                      value={couponCode}
                      onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponError(''); }}
                      onKeyDown={e => e.key === 'Enter' && handleApplyCoupon()}
                    />
                    <button className="coupon-btn" onClick={handleApplyCoupon} disabled={couponLoading || !couponCode.trim()}>
                      {couponLoading ? '...' : 'Aplicar'}
                    </button>
                  </div>
                )}
                {couponError && <p className="coupon-error">{couponError}</p>}
                <div className="step-actions">
                  <button className="btn-back" onClick={prevStep}>← Voltar</button>
                  <button className="btn-next" onClick={nextStep}>Continuar <CaretRight /></button>
                </div>
              </div>
            )}

            {/* STEP 4: REVIEW */}
            {step === 4 && (
              <div className="step-panel">
                <div className="step-panel-header">
                  <ClipboardText className="step-panel-icon" />
                  <h2>Revisão do pedido</h2>
                </div>

                {/* Review: Address */}
                {isPickup ? (
                  <div className="review-section">
                    <div className="review-section-header">
                      <span><Storefront /> Retirada na Ferragem</span>
                    </div>
                    <div className="review-content">
                      <strong>Rua Cabo Luís Quevedo, 4475</strong>
                      <p>Uruguaiana — RS</p>
                      <p style={{color:'#16a34a',fontWeight:700}}>Retirada gratuita</p>
                    </div>
                  </div>
                ) : (
                  <>
                  <div className="review-section">
                    <div className="review-section-header">
                      <span><MapPin /> Endereço</span>
                      <button className="review-edit-btn" onClick={() => setStep(1)}>Editar</button>
                    </div>
                    {selectedAddress && (
                      <div className="review-content">
                        <strong>{selectedAddress.name}</strong>
                        <p>{selectedAddress.street}, {selectedAddress.number}{selectedAddress.complement ? `, ${selectedAddress.complement}` : ''}</p>
                        <p>{selectedAddress.neighborhood}, {selectedAddress.city} – {selectedAddress.state}, {selectedAddress.cep}</p>
                      </div>
                    )}
                  </div>
                  <div className="review-section">
                    <div className="review-section-header">
                      <span><Truck /> Entrega</span>
                      <button className="review-edit-btn" onClick={() => setStep(2)}>Editar</button>
                    </div>
                    <div className="review-content">
                      <strong>{selectedShipping?.name}</strong>
                      <p>{selectedShipping?.description} – {fmt(shippingCost)}</p>
                    </div>
                  </div>
                  </>
                )}
                {/* Review: Items */}
                <div className="review-section">
                  <div className="review-section-header">
                    <span>Produtos ({itemCount})</span>
                  </div>
                  <div className="review-items">
                    {cartItems.map(item => (
                      <div key={item.id} className="review-item">
                        <ImageWithFallback src={item.image} alt={item.name} width={56} height={56} className="review-item-img" />
                        <div className="review-item-info">
                          <p className="review-item-name">{item.name}</p>
                          <p className="review-item-qty">Qtd: {item.quantity}</p>
                        </div>
                        <p className="review-item-price">{fmt(item.price * item.quantity)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="step-actions">
                  <button className="btn-back" onClick={prevStep}>← Voltar</button>
                  <button className="btn-place-order" onClick={handleCreateOrder} disabled={loading}>
                    {loading ? (
                      <span className="btn-spinner">Processando...</span>
                    ) : (
                      <><Lock /> Finalizar pedido</>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: PAYMENT */}
            {step === 5 && (
              <div className="step-panel">
                <div className="step-panel-header">
                  <CreditCard className="step-panel-icon" />
                  <h2>Pagamento</h2>
                </div>

                {/* Payment method selector */}
                <div className="payment-methods">
                  <label className={`payment-method-card${paymentMethod === 'pix' ? ' payment-method-card--selected' : ''}`}>
                    <input type="radio" name="pm" value="pix" checked={paymentMethod === 'pix'} onChange={() => { setPaymentMethod('pix'); setPixData(null); setPaymentError(''); }} />
                    <QrCode className="pm-icon pm-icon--pix" />
                    <div className="pm-body">
                      <strong>PIX</strong>
                      <span>Aprovação imediata</span>
                    </div>
                    {/* Valor real do desconto deste carrinho, nao um "5% OFF"
                        fixo: o percentual varia por produto e a badge antiga
                        prometia um numero que nem o resumo nem a cobranca
                        aplicavam. Sem desconto, nao ha badge. */}
                    {pixDiscount > 0 && (
                      <span className="pm-badge pix">-{fmt(pixDiscount)}</span>
                    )}
                  </label>

                  <label className={`payment-method-card${paymentMethod === 'credit_card' ? ' payment-method-card--selected' : ''}`}>
                    <input type="radio" name="pm" value="credit_card" checked={paymentMethod === 'credit_card'} onChange={() => { setPaymentMethod('credit_card'); setPixData(null); setPaymentError(''); }} />
                    <CreditCard className="pm-icon pm-icon--card" />
                    <div className="pm-body">
                      <strong>Cartão de crédito</strong>
                      <span>Até 12x sem juros</span>
                    </div>
                  </label>

                  <label className={`payment-method-card${paymentMethod === 'boleto' ? ' payment-method-card--selected' : ''}`}>
                    <input type="radio" name="pm" value="boleto" checked={paymentMethod === 'boleto'} onChange={() => { setPaymentMethod('boleto'); setPixData(null); setPaymentError(''); }} />
                    <Barcode className="pm-icon pm-icon--boleto" />
                    <div className="pm-body">
                      <strong>Boleto bancário</strong>
                      <span>Vencimento em 1 dia útil</span>
                    </div>
                  </label>
                </div>

                {paymentError && <p className="coupon-error" style={{ marginTop: 14 }}>{paymentError}</p>}

                {/* PIX flow */}
                {paymentMethod === 'pix' && !pixData && (
                  <div className="pix-form">
                    <p className="step-subtitle">Informe seu CPF para gerar o código PIX.</p>
                    <div className="form-group" style={{ maxWidth: 280 }}>
                      <label>CPF *</label>
                      <input type="text" placeholder="000.000.000-00" value={payerCpf} onChange={e => setPayerCpf(e.target.value)} maxLength={14} />
                    </div>
                    <button className="btn-next" style={{ marginTop: 16 }} onClick={handleCreatePixPayment} disabled={paymentLoading}>
                      {paymentLoading ? 'Gerando PIX...' : <><QrCode /> Gerar Código PIX</>}
                    </button>
                  </div>
                )}

                {/* PIX QR Code */}
                {paymentMethod === 'pix' && pixData && (
                  <div className="pix-result">
                    {pixData.pixQrCodeBase64 && (
                      <img src={`data:image/png;base64,${pixData.pixQrCodeBase64}`} alt="QR Code PIX" className="pix-qrcode" />
                    )}
                    <p className="pix-instruction">Escaneie o QR code ou copie o código abaixo no seu app de banco:</p>
                    <div className="pix-copy-row">
                      <code className="pix-code">{pixData.pixCopyPaste?.substring(0, 40)}...</code>
                      <button className="pix-copy-btn" onClick={copyPix}>
                        {pixCopied ? <><CheckCircle /> Copiado!</> : <><Copy /> Copiar</>}
                      </button>
                    </div>
                    <button className="btn-next" style={{ width: '100%', marginTop: 20 }} onClick={() => navigate(`/order-confirmation/${orderCreatedId}`)}>
                      <CheckCircle /> Já realizei o pagamento
                    </button>
                  </div>
                )}

                {/* Cartão / Boleto → redirect to MP */}
                {(paymentMethod === 'credit_card' || paymentMethod === 'boleto') && (
                  <div className="mp-redirect">
                    <p className="step-subtitle">Você será redirecionado ao Mercado Pago para concluir o pagamento com segurança.</p>
                    <div className="mp-logos">
                      <span style={{display:"inline-flex",alignItems:"center",gap:"6px",fontWeight:700,fontSize:18,color:"#009ee3"}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="12" fill="#009ee3"/><path d="M6 12.5c0-3.314 2.686-6 6-6s6 2.686 6 6" stroke="#fff" strokeWidth="2" strokeLinecap="round"/><circle cx="12" cy="12.5" r="2" fill="#fff"/></svg> Mercado Pago</span>
                    </div>
                    <button className="btn-place-order" style={{ marginTop: 20 }} onClick={handleMercadoPagoRedirect} disabled={paymentLoading}>
                      {paymentLoading ? 'Redirecionando...' : <><Lock /> Pagar com Mercado Pago</>}
                    </button>
                  </div>
                )}

                <div className="step-actions" style={{ marginTop: 24 }}>
                  <button className="btn-back" onClick={() => { setStep(4); setPixData(null); }}>← Voltar</button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Order Summary */}
          <aside className="checkout-summary">
            <h3 className="summary-heading">Resumo do pedido</h3>

            <div className="summary-items">
              {cartItems.map(item => (
                <div key={item.id} className="summary-item">
                  <div className="summary-item-left">
                    <span className="summary-item-qty-badge">{item.quantity}×</span>
                    <p className="summary-item-name">{item.name}</p>
                  </div>
                  <p className="summary-item-price">{fmt(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>

            <div className="summary-sep" />

            <div className="summary-rows">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>{fmt(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="summary-row summary-row--discount">
                  <span>Desconto ({couponApplied?.code})</span>
                  <span>-{fmt(discount)}</span>
                </div>
              )}
              {isPickup ? (
                <div className="summary-row">
                  <span>Retirada na loja</span>
                  <span style={{color:'#16a34a',fontWeight:700}}>Grátis</span>
                </div>
              ) : (
                <div className="summary-row">
                  <span>Frete</span>
                  <span>{shippingCost > 0 ? fmt(shippingCost) : 'A calcular'}</span>
                </div>
              )}
              {/* O desconto do PIX so aparece quando o PIX esta selecionado —
                  e exatamente o valor que o servidor abate na cobranca. */}
              {paymentMethod === 'pix' && pixDiscount > 0 && (
                <div className="summary-row summary-row--discount">
                  <span>Desconto no PIX</span>
                  <span>-{fmt(pixDiscount)}</span>
                </div>
              )}
            </div>

            <div className="summary-sep" />

            <div className="summary-total-row">
              <span>Total</span>
              <strong>{fmt(total)}</strong>
            </div>

            <div className="summary-security">
              <Lock />
              <span>Pagamento processado pelo Mercado Pago</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
