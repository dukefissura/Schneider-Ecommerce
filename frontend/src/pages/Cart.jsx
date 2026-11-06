import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';

import { CartErrorBoundary } from './CartErrorBoundary';
import ImageWithFallback from '../components/ImageWithFallback';
import ProductCard from '../components/ProductCard';
import ShippingEstimator from '../components/ShippingEstimator';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import QuantityStepper from '../components/ui/QuantityStepper';
import { RadioGroup } from '../components/ui/Choice';
import { toast } from '../components/ui/feedback';
import useAnimatedNumber from '../utils/useAnimatedNumber';
import useAddToCart from '../utils/useAddToCart';
import useCoupon from '../utils/useCoupon';
import useDocumentTitle from '../utils/useDocumentTitle';
import { contarItens, estaEsgotado, limiteDeEstoque, precoMudou } from '../utils/cartItems';
import { formatarMoeda, plural } from '../utils/format';
import api from '../services/api';
import './Cart.css';
import { BookmarkSimple, Info, Lock, MapPin, ShoppingCart, Tag, Trash, WarningCircle } from '@phosphor-icons/react';
import { caminhoDoProduto } from '../utils/slug';

const ENDERECO_PADRAO = 'Rua Cabo Luís Quevedo, 4475 — Uruguaiana, RS';
const SUGESTOES = 4;

/** Sugestoes para o carrinho vazio: os mais vendidos de verdade. */
function useSugestoes(ativo) {
  const [produtos, setProdutos] = useState([]);
  useEffect(() => {
    if (!ativo) return undefined;
    let vivo = true;
    api.get('/products', { params: { limit: SUGESTOES, sortBy: 'bestsellers' }, semProgresso: true })
      .then((r) => vivo && setProdutos(r.data?.data || []))
      .catch(() => vivo && setProdutos([]));
    return () => { vivo = false; };
  }, [ativo]);
  return produtos;
}

function CampoCupom({ cupom }) {
  // Aplicar troca o formulario pela confirmacao (e remover, o contrario): o
  // botao clicado some e o foco cairia no <body>. Leva o foco para o
  // controle que tomou o lugar dele — so quando foi o cliente quem clicou;
  // a revalidacao automatica (quantidade mudou) nao rouba o foco.
  const removerRef = useRef(null);
  const campoRef = useRef(null);
  const focarApos = useRef(null);
  const codigoAplicado = cupom.aplicado?.code || cupom.pendente;
  useEffect(() => {
    const alvo = focarApos.current;
    focarApos.current = null;
    if (alvo === 'remover' && codigoAplicado) removerRef.current?.focus();
    if (alvo === 'campo' && !codigoAplicado) campoRef.current?.focus();
  }, [codigoAplicado]);

  if (cupom.pendente) {
    return (
      <div className="cart-coupon is-applied">
        <p className="cart-coupon-ok">
          <Tag size={18} aria-hidden="true" />
          <span>Cupom <strong>{cupom.pendente}</strong> guardado. O desconto é conferido no checkout, depois que você entrar na conta.</span>
        </p>
        <button type="button" className="cart-link-btn" onClick={() => { focarApos.current = 'campo'; cupom.remover(); }} ref={removerRef}>Remover cupom</button>
      </div>
    );
  }

  if (cupom.aplicado) {
    return (
      <div className="cart-coupon is-applied">
        <p className="cart-coupon-ok">
          <Tag size={18} aria-hidden="true" />
          <span>
            Cupom <strong>{cupom.aplicado.code}</strong> aplicado: {formatarMoeda(cupom.desconto)} de desconto
          </span>
        </p>
        <button type="button" className="cart-link-btn" onClick={() => { focarApos.current = 'campo'; cupom.remover(); }} ref={removerRef}>Remover cupom</button>
      </div>
    );
  }
  return (
    <form
      className="cart-coupon"
      onSubmit={(e) => { e.preventDefault(); focarApos.current = 'remover'; cupom.aplicar(); }}
      noValidate
    >
      <label htmlFor="cupom" className="cart-coupon-label">Cupom de desconto</label>
      <div className="cart-coupon-row">
        <input
          ref={campoRef}
          id="cupom"
          className="ui-input"
          value={cupom.codigo}
          onChange={(e) => cupom.setCodigo(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={cupom.erro ? true : undefined}
          aria-describedby={cupom.erro ? 'cupom-erro' : undefined}
        />
        <Button type="submit" variant="secondary" loading={cupom.carregando} disabled={!cupom.codigo.trim()}>
          Aplicar
        </Button>
      </div>
      {cupom.erro && <p id="cupom-erro" className="cart-coupon-error" role="alert">{cupom.erro}</p>}
    </form>
  );
}

export default function Cart() {
  const {
    cartItems, purchasableItems, removedProductIds, dismissRemovedNotice,
    removeFromCart, restoreItem, updateQuantity, getTotal,
  } = useCart();
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const navigate = useNavigate();
  const adicionarAoCarrinho = useAddToCart();
  const [removingId, setRemovingId] = useState(null);
  const [deliveryMethod, setDeliveryMethod] = useState('delivery');
  const [resumoVisivel, setResumoVisivel] = useState(true);
  const resumoRef = useRef(null);
  const cupom = useCoupon(purchasableItems, '', { podeValidar: Boolean(user) });

  useDocumentTitle('Carrinho');

  const vazio = cartItems.length === 0;
  const sugestoes = useSugestoes(vazio);
  const esgotados = cartItems.filter(estaEsgotado);
  const comPrecoNovo = cartItems.filter((i) => !estaEsgotado(i) && precoMudou(i));

  const subtotal = getTotal();
  const total = Math.max(0, subtotal - cupom.desconto);
  const totalAnimado = useAnimatedNumber(total);
  const itemCount = contarItens(purchasableItems);
  const podeFinalizar = purchasableItems.length > 0;

  // Barra de total no celular enquanto o resumo (que fica no fim da lista)
  // ainda nao apareceu. A margem estende a area observada para cima: "fora"
  // e so "abaixo da tela".
  useEffect(() => {
    const alvo = resumoRef.current;
    if (!alvo || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      ([e]) => setResumoVisivel(e.isIntersecting),
      { rootMargin: '100000px 0px 0px 0px' },
    );
    obs.observe(alvo);
    return () => obs.disconnect();
  }, [vazio]);

  // Vai direto para /checkout: sem login, o PrivateRoute manda para o login
  // guardando o destino (e este state), e o cliente volta ao checkout com o
  // carrinho e o cupom. Antes o cupom aplicado aqui se perdia no caminho.
  const handleCheckout = () => {
    navigate('/checkout', {
      state: { pickupInStore: deliveryMethod === 'pickup', couponCode: cupom.aplicado?.code || cupom.pendente || undefined },
    });
  };

  // O item desliza para fora e o aviso oferece "Desfazer", que o devolve na
  // mesma posicao.
  const handleRemove = (item, mensagem = `${item.name} saiu do carrinho.`) => {
    const posicao = cartItems.findIndex((i) => i.id === item.id);
    setRemovingId(item.id);
    setTimeout(() => {
      removeFromCart(item.id);
      setRemovingId(null);
      toast.info(mensagem, {
        action: { label: 'Desfazer', onClick: () => restoreItem(item, posicao) },
      });
    }, 220);
  };

  // "Salvar para depois" e favoritar e tirar do carrinho: a lista de
  // favoritos ja existe na conta, sem uma segunda lista para manter.
  const salvarParaDepois = async (item) => {
    try {
      await api.post('/favorites', { productId: item.id });
    } catch (err) {
      // 409 = ja estava nos favoritos; segue tirando do carrinho.
      if (err.response?.status !== 409) {
        toast.error('Não foi possível salvar o produto. Tente de novo.');
        return;
      }
    }
    handleRemove(item, `${item.name} foi para os seus favoritos.`);
  };

  if (vazio) {
    return (
      <CartErrorBoundary>
        <div className="cart-page">
          <div className="container">
            <h1 className="cart-title">Carrinho</h1>
            <EmptyState
              icon={<ShoppingCart size={40} />}
              title="Seu carrinho está vazio"
              headingLevel={2}
              action={<Button as={Link} to="/products">Ver produtos</Button>}
            >
              Os produtos que você adicionar aparecem aqui, e ficam guardados mesmo se você fechar o site.
            </EmptyState>
            {sugestoes.length > 0 && (
              <section className="cart-suggestions" aria-labelledby="cart-sugestoes">
                <h2 id="cart-sugestoes">Mais vendidos da loja</h2>
                <div className="cart-suggestions-grid">
                  {sugestoes.map((p) => (
                    <ProductCard key={p.id} product={p} onAddToCart={adicionarAoCarrinho} />
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </CartErrorBoundary>
    );
  }

  return (
    <CartErrorBoundary>
      <div className={`cart-page${podeFinalizar ? ' has-total-bar' : ''}`}>
        <div className="container">
          <div className="cart-page-header">
            <h1 className="cart-title">Carrinho</h1>
            {/* Conta todos, como o icone do carrinho; o resumo conta so os
                que vao para o pedido. */}
            <span className="cart-item-count">{plural(contarItens(cartItems), 'item', 'itens')}</span>
          </div>

          {removedProductIds.length > 0 && (
            <div className="cart-notice" role="status">
              <Info size={20} aria-hidden="true" />
              <p>
                {removedProductIds.length === 1
                  ? 'Um produto saiu do seu carrinho porque não está mais à venda.'
                  : `${removedProductIds.length} produtos saíram do seu carrinho porque não estão mais à venda.`}
              </p>
              <button type="button" className="cart-link-btn" onClick={dismissRemovedNotice}>Entendi</button>
            </div>
          )}

          {esgotados.length > 0 && (
            <div className="cart-notice cart-notice--warning" role="status">
              <WarningCircle size={20} aria-hidden="true" />
              <p>
                {esgotados.length === 1
                  ? 'Um produto esgotou e fica fora do pedido.'
                  : `${esgotados.length} produtos esgotaram e ficam fora do pedido.`}
                {' '}Você pode removê-{esgotados.length === 1 ? 'lo' : 'los'} ou deixar no carrinho para depois.
              </p>
            </div>
          )}

          {comPrecoNovo.length > 0 && (
            <div className="cart-notice" role="status">
              <Info size={20} aria-hidden="true" />
              <p>
                {comPrecoNovo.length === 1 ? 'O preço de um produto mudou' : `O preço de ${comPrecoNovo.length} produtos mudou`}
                {' '}desde que entrou no carrinho. O valor abaixo já é o atual.
              </p>
            </div>
          )}

          <div className="cart-content">
            <div className="cart-main">
              <ul className="cart-items-list">
                {cartItems.map((item) => {
                  const esgotado = estaEsgotado(item);
                  const limite = limiteDeEstoque(item);
                  const linha = parseFloat(item.price) * item.quantity;
                  return (
                    <li
                      key={item.id}
                      className={`cart-item${removingId === item.id ? ' cart-item--removing' : ''}${esgotado ? ' is-out' : ''}`}
                    >
                      <Link to={caminhoDoProduto(item)} className="cart-item-image" tabIndex={-1} aria-hidden="true">
                        <ImageWithFallback src={item.image} alt="" width={96} height={96} />
                      </Link>

                      <div className="cart-item-body">
                        <Link to={caminhoDoProduto(item)} className="cart-item-name">{item.name}</Link>
                        <p className="cart-item-unit">
                          {formatarMoeda(item.price)} cada
                          {!esgotado && precoMudou(item) && (
                            <span className="cart-item-was"> · antes {formatarMoeda(item.priceAtAdd)}</span>
                          )}
                        </p>
                        {esgotado && <p className="cart-item-out">Esgotado — fica fora do pedido</p>}
                        {!esgotado && Number.isFinite(limite) && item.quantity >= limite && (
                          <p className="cart-item-limit">Você já tem todo o estoque disponível.</p>
                        )}

                        <div className="cart-item-actions">
                          {user && (
                            <button type="button" className="cart-link-btn" onClick={() => salvarParaDepois(item)}>
                              <BookmarkSimple size={16} aria-hidden="true" /> Salvar para depois
                            </button>
                          )}
                          <button
                            type="button"
                            className="cart-link-btn cart-link-btn--danger"
                            onClick={() => handleRemove(item)}
                            aria-label={`Remover ${item.name} do carrinho`}
                          >
                            <Trash size={16} aria-hidden="true" /> Remover
                          </button>
                        </div>
                      </div>

                      <div className="cart-item-qty">
                        {/* Trava em 1: remover e so pelo botao, que oferece
                            desfazer. Antes o "−" chegava a zero e o item sumia. */}
                        <QuantityStepper
                          value={item.quantity}
                          onChange={(q) => updateQuantity(item.id, q)}
                          max={Number.isFinite(limite) ? limite : undefined}
                          label={`Quantidade de ${item.name}`}
                          disabled={esgotado}
                        />
                      </div>

                      <p className="cart-item-total">
                        {esgotado ? <span className="cart-item-total-out">—</span> : formatarMoeda(linha)}
                      </p>
                    </li>
                  );
                })}
              </ul>

              <Link to="/products" className="cart-continue">Continuar comprando</Link>
            </div>

            <aside className="cart-summary" aria-labelledby="cart-resumo" ref={resumoRef}>
              <h2 id="cart-resumo" className="summary-title">Resumo da compra</h2>

              <RadioGroup
                legend="Como você quer receber?"
                name="entrega"
                value={deliveryMethod}
                onChange={setDeliveryMethod}
                options={[
                  { value: 'delivery', label: 'Entrega no endereço', hint: 'Você escolhe o método no checkout' },
                  { value: 'pickup', label: 'Retirar na loja', hint: 'Grátis' },
                ]}
              />
              {deliveryMethod === 'pickup' && (
                <p className="pickup-address">
                  <MapPin size={18} aria-hidden="true" />
                  <span>{settings.store_address || ENDERECO_PADRAO}</span>
                </p>
              )}
              {deliveryMethod === 'delivery' && podeFinalizar && (
                <ShippingEstimator items={purchasableItems.map((i) => ({ productId: i.id, quantity: i.quantity }))} />
              )}

              <CampoCupom cupom={cupom} />

              <dl className="summary-lines">
                <div className="summary-line">
                  <dt>Subtotal ({plural(itemCount, 'item', 'itens')})</dt>
                  <dd>{formatarMoeda(subtotal)}</dd>
                </div>
                {cupom.desconto > 0 && (
                  <div className="summary-line summary-line--discount">
                    <dt>Cupom {cupom.aplicado.code}</dt>
                    <dd>−{formatarMoeda(cupom.desconto)}</dd>
                  </div>
                )}
                <div className="summary-line">
                  <dt>{deliveryMethod === 'pickup' ? 'Retirada na loja' : 'Frete'}</dt>
                  <dd className={deliveryMethod === 'pickup' ? 'is-free' : 'is-muted'}>
                    {deliveryMethod === 'pickup' ? 'Grátis' : 'Calculado no checkout'}
                  </dd>
                </div>
              </dl>

              <div className="summary-total" aria-live="polite">
                <span>Total</span>
                {/* O valor anima; o leitor de tela recebe so o final. */}
                <span aria-hidden="true">{formatarMoeda(totalAnimado)}</span>
                <span className="visually-hidden">{formatarMoeda(total)}</span>
              </div>

              <Button
                size="lg"
                fullWidth
                onClick={handleCheckout}
                disabled={!podeFinalizar}
                iconLeft={<Lock size={18} />}
              >
                Ir para o pagamento
              </Button>
              {!podeFinalizar && (
                <p className="summary-blocked">Todos os produtos do carrinho estão esgotados.</p>
              )}
              <p className="security-badge"><Lock size={14} aria-hidden="true" /> Pagamento processado pelo Mercado Pago</p>
            </aside>
          </div>
        </div>

        {podeFinalizar && (
          <div className={`cart-total-bar${resumoVisivel ? '' : ' is-visible'}`} aria-hidden={resumoVisivel}>
            <div>
              <span className="cart-total-bar-label">Total</span>
              <strong>{formatarMoeda(total)}</strong>
            </div>
            <Button onClick={handleCheckout} tabIndex={resumoVisivel ? -1 : undefined}>
              Ir para o pagamento
            </Button>
          </div>
        )}
      </div>
    </CartErrorBoundary>
  );
}
