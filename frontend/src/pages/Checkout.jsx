import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { pixDiscountForItems, round2 } from '../utils/pricing';
import { formatarMoeda, plural } from '../utils/format';
import { cpfValido } from '../utils/masks';
import useCoupon from '../utils/useCoupon';
import useDocumentTitle from '../utils/useDocumentTitle';
import api from '../services/api';

import PixPayment from '../components/PixPayment';
import ImageWithFallback from '../components/ImageWithFallback';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';
import { Input } from '../components/ui/Field';
import { Checkbox, RadioGroup } from '../components/ui/Choice';
import './Checkout.css';
import { CaretDown, Check, CreditCard, Lock, MapPin, Plus, QrCode, Storefront, Tag, Truck, WarningCircle } from '@phosphor-icons/react';

const ENDERECO_LOJA = 'Rua Cabo Luís Quevedo, 4475 — Uruguaiana, RS';

const ENDERECO_VAZIO = {
  name: '', phone: '', cep: '', street: '', number: '',
  complement: '', neighborhood: '', city: '', state: '', isDefault: false,
};

const linhaEndereco = (a) =>
  `${a.street}, ${a.number}${a.complement ? `, ${a.complement}` : ''} - ${a.neighborhood}, ${a.city} - ${a.state}, ${a.cep}`;

/**
 * Etapas visiveis. Na retirada nao ha endereco nem frete para escolher:
 * antes o cliente da retirada passava por uma etapa de endereco vazia e
 * por outra de entrega que nao se aplicava a ele.
 */
const etapasPara = (retirada) => (retirada
  ? [{ id: 'pagamento', label: 'Revisão e pagamento' }]
  : [
    { id: 'endereco', label: 'Endereço' },
    { id: 'entrega', label: 'Entrega' },
    { id: 'pagamento', label: 'Revisão e pagamento' },
  ]);

function Stepper({ etapas, atual, aoVoltar, travado }) {
  const indiceAtual = etapas.findIndex((e) => e.id === atual);
  if (etapas.length < 2) return null;
  return (
    <nav className="co-stepper" aria-label="Etapas da compra">
      <p className="co-stepper-count">Etapa {indiceAtual + 1} de {etapas.length}</p>
      <ol>
        {etapas.map((e, i) => {
          const feita = i < indiceAtual;
          return (
            <li key={e.id} className={`${feita ? 'is-done' : ''}${i === indiceAtual ? ' is-current' : ''}`}>
              {/* Etapa feita volta para edicao, menos depois do pedido criado:
                  voltar e confirmar de novo gerava um segundo pedido. */}
              {feita && !travado ? (
                <button type="button" onClick={() => aoVoltar(e.id)}>
                  <span className="co-stepper-dot" aria-hidden="true"><Check size={14} weight="bold" /></span>
                  {e.label}
                </button>
              ) : (
                <span aria-current={i === indiceAtual ? 'step' : undefined}>
                  <span className="co-stepper-dot" aria-hidden="true">{feita ? <Check size={14} weight="bold" /> : i + 1}</span>
                  {e.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Formulario de endereco novo, com rua/bairro/cidade preenchidos pelo CEP. */
function FormEndereco({ onSalvo, onCancelar, podeCancelar }) {
  const [form, setForm] = useState(ENDERECO_VAZIO);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [avisoCep, setAvisoCep] = useState('');
  const numeroRef = useRef(null);
  const ultimoCep = useRef('');

  const mudar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [campo]: valor }));
    if (erros[campo]) setErros((x) => ({ ...x, [campo]: undefined }));
  };

  // Com 8 digitos, busca o endereco no servidor (que consulta o ViaCEP) e
  // leva o cursor ao numero — o unico dado que o CEP nao responde.
  const digitos = form.cep.replace(/\D/g, '');
  useEffect(() => {
    if (digitos.length !== 8 || digitos === ultimoCep.current) return undefined;
    ultimoCep.current = digitos;
    let ativo = true;
    setBuscandoCep(true);
    setAvisoCep('');
    api.get(`/shipping/cep/${digitos}`, { semProgresso: true })
      .then(({ data }) => {
        if (!ativo) return;
        setForm((f) => ({
          ...f,
          street: data.street || f.street,
          neighborhood: data.neighborhood || f.neighborhood,
          city: data.city || f.city,
          state: data.state || f.state,
        }));
        numeroRef.current?.focus();
      })
      .catch((err) => {
        if (ativo) setAvisoCep(err.response?.data?.message || 'Não conseguimos buscar o CEP. Preencha o endereço.');
      })
      .finally(() => ativo && setBuscandoCep(false));
    return () => { ativo = false; };
  }, [digitos]);

  const validar = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Informe o nome de quem vai receber.';
    if (form.phone.replace(/\D/g, '').length < 10) e.phone = 'Informe o telefone com DDD.';
    if (digitos.length !== 8) e.cep = 'O CEP tem 8 números.';
    if (!form.street.trim()) e.street = 'Informe a rua.';
    if (!form.number.trim()) e.number = 'Informe o número (ou "s/n").';
    if (!form.neighborhood.trim()) e.neighborhood = 'Informe o bairro.';
    if (!form.city.trim()) e.city = 'Informe a cidade.';
    if (!/^[A-Za-z]{2}$/.test(form.state.trim())) e.state = 'Use a sigla do estado, como RS.';
    return e;
  };

  const salvar = async (ev) => {
    ev.preventDefault();
    const e = validar();
    setErros(e);
    const primeiro = Object.keys(e)[0];
    if (primeiro) {
      document.getElementById(`end-${primeiro}`)?.focus();
      return;
    }
    setSalvando(true);
    try {
      const r = await api.post('/addresses', { ...form, state: form.state.trim().toUpperCase() });
      onSalvo(r.data);
    } catch (err) {
      setErros({ geral: err.response?.data?.message || 'Não foi possível salvar o endereço. Tente de novo.' });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={salvar} className="co-address-form" noValidate>
      {erros.geral && <p className="co-alert" role="alert"><WarningCircle size={18} aria-hidden="true" /> {erros.geral}</p>}
      <div className="co-form-grid">
        <Input id="end-name" label="Nome de quem recebe" autoComplete="name" value={form.name} onChange={mudar('name')} error={erros.name} required className="co-col-2" />
        <Input id="end-phone" label="Telefone" mask="telefone" value={form.phone} onChange={mudar('phone')} error={erros.phone} required />
        <Input
          id="end-cep"
          label="CEP"
          mask="cep"
          value={form.cep}
          onChange={mudar('cep')}
          error={erros.cep}
          hint={buscandoCep ? 'Buscando endereço…' : avisoCep || undefined}
          required
        />
        <Input id="end-street" label="Rua" autoComplete="address-line1" value={form.street} onChange={mudar('street')} error={erros.street} required className="co-col-2" />
        <Input id="end-number" ref={numeroRef} label="Número" inputMode="numeric" autoComplete="off" value={form.number} onChange={mudar('number')} error={erros.number} required />
        <Input id="end-complement" label="Complemento" optional autoComplete="address-line2" value={form.complement} onChange={mudar('complement')} />
        <Input id="end-neighborhood" label="Bairro" autoComplete="address-level3" value={form.neighborhood} onChange={mudar('neighborhood')} error={erros.neighborhood} required />
        <Input id="end-city" label="Cidade" autoComplete="address-level2" value={form.city} onChange={mudar('city')} error={erros.city} required />
        <Input id="end-state" label="Estado (sigla)" autoComplete="address-level1" maxLength={2} value={form.state} onChange={mudar('state')} error={erros.state} required />
      </div>
      <Checkbox label="Usar como endereço padrão" checked={form.isDefault} onChange={mudar('isDefault')} />
      <div className="co-form-actions">
        {podeCancelar && <Button variant="ghost" onClick={onCancelar}>Cancelar</Button>}
        <Button type="submit" loading={salvando}>Salvar endereço</Button>
      </div>
    </form>
  );
}

export default function Checkout() {
  // So os itens compraveis vao para o pedido: um produto que esgotou depois
  // de entrar no carrinho continua la, marcado, mas fica fora da compra.
  const { purchasableItems: cartItems, getTotal, removeFromCart } = useCart();
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const pagamentoFalhou = searchParams.get('payment') === 'failure';
  const retirada = location.state?.pickupInStore === true;
  const etapas = etapasPara(retirada);

  useDocumentTitle('Finalizar compra');

  const [etapa, setEtapa] = useState(etapas[0].id);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resumoAberto, setResumoAberto] = useState(false);

  // Endereco
  const [addresses, setAddresses] = useState([]);
  const [carregandoEnderecos, setCarregandoEnderecos] = useState(!retirada);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [novoEndereco, setNovoEndereco] = useState(false);

  // Entrega
  const [shippingMethod, setShippingMethod] = useState('');
  const [shippingMethods, setShippingMethods] = useState([]);

  // Pagamento
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [payerCpf, setPayerCpf] = useState('');
  const [erroCpf, setErroCpf] = useState('');
  const [pixData, setPixData] = useState(null);

  // Pedido criado: guarda o que foi cobrado, porque o carrinho e esvaziado
  // logo depois e o resumo ficaria zerado (era o que acontecia na etapa 5).
  const [pedido, setPedido] = useState(null);

  // Cupom aplicado no carrinho chega pelo state da navegacao (inclusive
  // passando pelo login) e e revalidado com os itens daqui.
  const cupom = useCoupon(cartItems, location.state?.couponCode || '');

  useEffect(() => {
    if (cartItems.length === 0 && !pedido && !pagamentoFalhou) navigate('/cart', { replace: true });
  }, [cartItems.length, pedido, navigate, pagamentoFalhou]);

  useEffect(() => {
    if (retirada) return;
    api.get('/addresses')
      .then((r) => {
        const lista = Array.isArray(r.data) ? r.data : [];
        setAddresses(lista);
        if (lista.length > 0) setSelectedAddressId((lista.find((a) => a.isDefault) || lista[0]).id);
        else setNovoEndereco(true);
      })
      .catch(() => setErro('Não foi possível carregar seus endereços. Recarregue a página.'))
      .finally(() => setCarregandoEnderecos(false));
  }, [retirada]);

  // Opcoes de entrega pela cotacao do servidor, que aplica o limite de frete
  // gratis como o pedido aplica. Recalcula se os itens mudarem.
  const chaveItens = cartItems.map((i) => `${i.id}:${i.quantity}`).join(',');
  useEffect(() => {
    if (retirada || !chaveItens) return undefined;
    let ativo = true;
    const items = chaveItens.split(',').map((par) => {
      const [productId, quantity] = par.split(':').map(Number);
      return { productId, quantity };
    });
    api.post('/shipping/quote', { items }, { semProgresso: true })
      .then((r) => {
        if (!ativo) return;
        const data = (r.data?.options || [])
          .filter((o) => o.id !== 'pickup')
          .map((o) => ({ id: String(o.id), name: o.label, description: o.estimatedDays, price: o.cost, free: o.free }));
        setShippingMethods(data);
        // Mantem a escolha do cliente se ela continua disponivel.
        setShippingMethod((atual) => (data.some((m) => m.id === atual) ? atual : data[0]?.id || ''));
      })
      .catch(() => ativo && setErro('Não foi possível calcular as opções de entrega. Recarregue a página.'));
    return () => { ativo = false; };
  }, [chaveItens, retirada]);

  // Ao trocar de etapa, o foco vai para o titulo dela: quem usa leitor de
  // tela ouve onde esta, e o teclado nao fica preso no botao que sumiu.
  // Compara com a etapa anterior em vez de pular a primeira execucao: no
  // StrictMode o efeito roda duas vezes e o foco ia para o titulo ja ao abrir.
  const tituloRef = useRef(null);
  const etapaAnterior = useRef(etapa);
  useEffect(() => {
    if (etapaAnterior.current === etapa) return;
    etapaAnterior.current = etapa;
    tituloRef.current?.focus();
  }, [etapa]);

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);
  const selectedShipping = shippingMethods.find((m) => m.id === shippingMethod);
  // Derivado do metodo escolhido, nunca guardado a parte.
  const shippingCost = retirada ? 0 : parseFloat(selectedShipping?.price) || 0;

  // Desconto PIX previsto: mesma regra que o servidor aplica ao valor
  // cobrado (utils/pricing.js espelha PaymentController.resolvePixAmount).
  const pixDiscount = pixDiscountForItems(cartItems, settings.pixDiscount);
  const subtotal = getTotal();
  const totalCartao = round2(Math.max(0, subtotal - cupom.desconto + shippingCost));
  const itemCount = cartItems.reduce((s, i) => s + i.quantity, 0);

  const resumo = pedido || {
    itens: cartItems,
    subtotal,
    desconto: cupom.desconto,
    codigoCupom: cupom.aplicado?.code,
    frete: shippingCost,
    pixDiscount,
    totalCartao,
  };
  const totalExibido = paymentMethod === 'pix'
    ? (pixData?.amountCharged ?? round2(Math.max(0, resumo.totalCartao - resumo.pixDiscount)))
    : resumo.totalCartao;

  const irPara = (id) => { setErro(''); setEtapa(id); window.scrollTo({ top: 0 }); };

  const isSubmittingRef = useRef(false);

  const criarPedido = useCallback(async () => {
    const r = await api.post('/orders', {
      // O servidor calcula subtotal, desconto, frete e total a partir do
      // catalogo e do metodo escolhido — valores enviados daqui nao contam.
      items: cartItems.map((item) => ({ productId: item.id, quantity: item.quantity })),
      shippingAddress: retirada
        ? `Retirada na loja — ${settings.store_address || ENDERECO_LOJA}`
        : linhaEndereco(selectedAddress),
      shippingMethod: retirada ? 'pickup' : shippingMethod,
      couponId: cupom.aplicado?.id,
      addressId: retirada ? null : selectedAddressId,
    });
    const o = r.data.order;
    const criado = {
      id: o.id,
      numero: o.orderNumber,
      itens: cartItems,
      subtotal: parseFloat(o.subtotal) || subtotal,
      desconto: parseFloat(o.discount) || 0,
      codigoCupom: cupom.aplicado?.code,
      frete: parseFloat(o.shippingCost) || 0,
      pixDiscount,
      totalCartao: parseFloat(o.totalPrice) || totalCartao,
    };
    setPedido(criado);
    cartItems.forEach((item) => removeFromCart(item.id));
    return criado;
  }, [cartItems, retirada, settings.store_address, selectedAddress, shippingMethod, cupom.aplicado,
    selectedAddressId, subtotal, pixDiscount, totalCartao, removeFromCart]);

  // Um clique: cria o pedido (se ainda nao existe) e ja segue para o
  // pagamento. Se o pagamento falhar, o pedido fica e o botao tenta so o
  // pagamento de novo — nunca um segundo pedido.
  const confirmar = async () => {
    if (isSubmittingRef.current) return;
    if (paymentMethod === 'pix' && !cpfValido(payerCpf)) {
      setErroCpf('Confira o CPF: ele é exigido pelo Banco Central para gerar o PIX.');
      document.getElementById('cpf-pagador')?.focus();
      return;
    }
    setErroCpf('');
    setErro('');
    isSubmittingRef.current = true;
    setEnviando(true);
    try {
      const atual = pedido || await criarPedido();
      if (paymentMethod === 'pix') {
        const resp = await api.post('/payments/create-pix', {
          orderId: atual.id,
          payerEmail: user.email,
          payerFirstName: user.name?.split(' ')[0] || '',
          payerLastName: user.name?.split(' ').slice(1).join(' ') || '',
          payerCpf,
        });
        setPixData(resp.data);
        // O botao clicado da lugar ao QR code; sem isto o foco cairia no <body>.
        requestAnimationFrame(() => tituloRef.current?.focus());
      } else {
        const resp = await api.post('/payments/create-preference', { orderId: atual.id });
        window.location.href = resp.data.sandboxInitPoint || resp.data.initPoint;
        return;
      }
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) setErro('Sua sessão expirou. Entre de novo para continuar.');
      else if (status === 409) setErro('Algum produto não tem mais estoque suficiente. Volte ao carrinho para ajustar.');
      else setErro(err.response?.data?.message || 'Não foi possível concluir agora. Tente de novo.');
    } finally {
      isSubmittingRef.current = false;
      setEnviando(false);
    }
  };

  if (pagamentoFalhou && !pedido) {
    return (
      <div className="checkout-page">
        <div className="checkout-container">
          <EmptyState
            icon={<WarningCircle size={40} />}
            tone="error"
            title="O pagamento não foi concluído"
            action={<Button as={Link} to="/my-orders">Ver meus pedidos</Button>}
          >
            Nada foi cobrado. Seu pedido continua registrado em Meus pedidos; se quiser, fale com a loja pelo WhatsApp para pagar de outra forma.
          </EmptyState>
        </div>
      </div>
    );
  }

  const travado = Boolean(pedido);
  const rotuloConfirmar = paymentMethod === 'pix'
    ? `Gerar PIX de ${formatarMoeda(totalExibido)}`
    : `Pagar ${formatarMoeda(totalExibido)} no Mercado Pago`;

  const etapaAtual = etapas.find((e) => e.id === etapa);

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <div className="checkout-title-row">
          <h1>Finalizar compra</h1>
          {!travado && <Link to="/cart" className="back-to-cart">Voltar ao carrinho</Link>}
        </div>

        <Stepper etapas={etapas} atual={etapa} aoVoltar={irPara} travado={travado} />

        {erro && (
          <p className="co-alert" role="alert">
            <WarningCircle size={18} aria-hidden="true" /> {erro}
          </p>
        )}

        <div className="checkout-layout">
          <div className="checkout-steps-panel">
            <section className="step-panel" aria-labelledby="co-etapa-titulo">
              <h2 id="co-etapa-titulo" className="step-panel-title" tabIndex={-1} ref={tituloRef}>
                {etapaAtual.label}
              </h2>

              {etapa === 'endereco' && (
                <>
                  {carregandoEnderecos && <Spinner label="Carregando endereços" />}
                  {!carregandoEnderecos && addresses.length > 0 && !novoEndereco && (
                    <RadioGroup
                      legend="Onde entregar?"
                      name="endereco"
                      value={selectedAddressId}
                      onChange={(v) => setSelectedAddressId(Number(v))}
                      className="co-address-list"
                      options={addresses.map((a) => ({
                        value: a.id,
                        label: <span>{a.name}{a.isDefault && <span className="co-tag">Padrão</span>}</span>,
                        hint: `${a.street}, ${a.number}${a.complement ? `, ${a.complement}` : ''} — ${a.neighborhood}, ${a.city}/${a.state} · CEP ${a.cep}`,
                      }))}
                    />
                  )}
                  {!carregandoEnderecos && (novoEndereco ? (
                    <FormEndereco
                      podeCancelar={addresses.length > 0}
                      onCancelar={() => setNovoEndereco(false)}
                      onSalvo={(a) => {
                        setAddresses((lista) => [...lista, a]);
                        setSelectedAddressId(a.id);
                        setNovoEndereco(false);
                      }}
                    />
                  ) : (
                    <Button variant="secondary" iconLeft={<Plus size={18} />} onClick={() => setNovoEndereco(true)}>
                      Novo endereço
                    </Button>
                  ))}
                  <div className="step-actions">
                    <Button onClick={() => irPara('entrega')} disabled={!selectedAddressId || novoEndereco}>
                      Continuar para a entrega
                    </Button>
                  </div>
                </>
              )}

              {etapa === 'entrega' && (
                <>
                  {shippingMethods.length === 0 ? (
                    <Spinner label="Calculando opções de entrega" />
                  ) : (
                    <RadioGroup
                      legend={`Entrega em ${selectedAddress?.city || 'seu endereço'}`}
                      name="entrega"
                      value={shippingMethod}
                      onChange={setShippingMethod}
                      className="co-shipping-list"
                      options={shippingMethods.map((m) => ({
                        value: m.id,
                        // Gratis o servidor ja diz no nome ("Padrao (frete gratis)");
                        // repetir "Gratis" ao lado so duplicaria.
                        label: (
                          <span className="co-option-row">
                            <span>{m.name}</span>
                            {!m.free && <strong>{formatarMoeda(m.price)}</strong>}
                          </span>
                        ),
                        hint: m.description,
                      }))}
                    />
                  )}
                  <div className="step-actions">
                    <Button variant="ghost" onClick={() => irPara('endereco')}>Voltar</Button>
                    <Button onClick={() => irPara('pagamento')} disabled={!shippingMethod}>
                      Continuar para o pagamento
                    </Button>
                  </div>
                </>
              )}

              {etapa === 'pagamento' && (
                <>
                  {!travado && (
                    <dl className="co-review">
                      <div>
                        <dt>{retirada ? <><Storefront size={18} aria-hidden="true" /> Retirada na loja</> : <><MapPin size={18} aria-hidden="true" /> Entregar em</>}</dt>
                        <dd>
                          {retirada
                            ? <>{settings.store_address || ENDERECO_LOJA} · <span className="co-free">grátis</span></>
                            : selectedAddress && linhaEndereco(selectedAddress)}
                        </dd>
                        {!retirada && <button type="button" className="co-link" onClick={() => irPara('endereco')}>Alterar</button>}
                      </div>
                      {!retirada && (
                        <div>
                          <dt><Truck size={18} aria-hidden="true" /> Entrega</dt>
                          <dd>{selectedShipping?.name}{selectedShipping?.description ? ` · ${selectedShipping.description}` : ''} · {selectedShipping?.free ? 'grátis' : formatarMoeda(shippingCost)}</dd>
                          <button type="button" className="co-link" onClick={() => irPara('entrega')}>Alterar</button>
                        </div>
                      )}
                    </dl>
                  )}

                  {!travado && (
                    <div className="co-coupon">
                      {cupom.aplicado ? (
                        <p className="co-coupon-ok">
                          <Tag size={18} aria-hidden="true" />
                          <span>Cupom <strong>{cupom.aplicado.code}</strong>: {formatarMoeda(cupom.desconto)} de desconto</span>
                          <button type="button" className="co-link" onClick={cupom.remover}>Remover</button>
                        </p>
                      ) : (
                        <form className="co-coupon-form" onSubmit={(e) => { e.preventDefault(); cupom.aplicar(); }} noValidate>
                          <Input
                            label="Cupom de desconto"
                            optional
                            value={cupom.codigo}
                            onChange={(e) => cupom.setCodigo(e.target.value)}
                            error={cupom.erro || undefined}
                            autoComplete="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                          />
                          <Button type="submit" variant="secondary" loading={cupom.carregando} disabled={!cupom.codigo.trim()}>
                            Aplicar
                          </Button>
                        </form>
                      )}
                    </div>
                  )}

                  {travado && !pixData && (
                    <p className="co-order-created" role="status">
                      <Check size={18} aria-hidden="true" /> Pedido #{pedido.numero} registrado. Falta só o pagamento.
                    </p>
                  )}

                  {!pixData && (
                    <>
                      <RadioGroup
                        legend="Forma de pagamento"
                        name="pagamento"
                        value={paymentMethod}
                        onChange={(v) => { setPaymentMethod(v); setErro(''); }}
                        className="co-payment-list"
                        options={[
                          {
                            value: 'pix',
                            label: <span className="co-option-row co-option-row--start"><QrCode size={20} aria-hidden="true" /> PIX{resumo.pixDiscount > 0 && <span className="co-tag co-tag--success">−{formatarMoeda(resumo.pixDiscount)}</span>}</span>,
                            hint: 'Aprovação na hora. O código vale por tempo limitado.',
                          },
                          {
                            value: 'mercadopago',
                            label: <span className="co-option-row co-option-row--start"><CreditCard size={20} aria-hidden="true" /> Cartão ou boleto</span>,
                            // So o que a preferencia enviada ao Mercado Pago
                            // garante: ate 12 parcelas. Juros e prazo do
                            // boleto dependem da conta da loja no MP — a tela
                            // antiga prometia "12x sem juros" e "vencimento
                            // em 1 dia útil" sem nada no codigo sustentar.
                            hint: 'No site do Mercado Pago: cartão em até 12x ou boleto. As condições aparecem lá antes de você pagar.',
                          },
                        ]}
                      />

                      {paymentMethod === 'pix' && (
                        <Input
                          id="cpf-pagador"
                          label="CPF de quem paga"
                          mask="cpf"
                          value={payerCpf}
                          onChange={(e) => { setPayerCpf(e.target.value); setErroCpf(''); }}
                          error={erroCpf || undefined}
                          hint="O Banco Central exige o CPF para gerar a cobrança PIX."
                          className="co-cpf"
                          required
                        />
                      )}

                      <div className="co-confirm">
                        <Button size="lg" fullWidth onClick={confirmar} loading={enviando} iconLeft={<Lock size={18} />}>
                          {rotuloConfirmar}
                        </Button>
                        <p className="co-terms">
                          Ao continuar, você concorda com os <Link to="/termos-de-uso">Termos de Uso</Link>. Você
                          pode desistir da compra em até 7 dias corridos após o recebimento —{' '}
                          <Link to="/termos-de-uso#arrependimento">veja como funciona</Link>.
                        </p>
                      </div>
                    </>
                  )}

                  {pixData && (
                    <PixPayment pix={pixData} orderId={pedido.id} amount={pixData.amountCharged} />
                  )}

                  {!travado && etapas.length > 1 && (
                    <div className="step-actions step-actions--start">
                      <Button variant="ghost" onClick={() => irPara('entrega')}>Voltar</Button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          {/* No celular o resumo comeca recolhido: so o total e um botao
              para abrir a lista. No desktop fica aberto e fixo ao lado. */}
          <aside className={`checkout-summary${resumoAberto ? ' is-open' : ''}`} aria-labelledby="co-resumo">
            <button
              type="button"
              className="co-summary-toggle"
              aria-expanded={resumoAberto}
              aria-controls="co-resumo-conteudo"
              onClick={() => setResumoAberto((v) => !v)}
            >
              <span>{resumoAberto ? 'Esconder' : 'Ver'} resumo ({plural(pedido ? pedido.itens.reduce((s, i) => s + i.quantity, 0) : itemCount, 'item', 'itens')})</span>
              <strong>{formatarMoeda(totalExibido)}</strong>
              <CaretDown size={18} aria-hidden="true" className="co-summary-caret" />
            </button>

            <div id="co-resumo-conteudo" className="co-summary-body">
              <h2 id="co-resumo" className="summary-heading">Resumo do pedido</h2>
              <ul className="summary-items">
                {resumo.itens.map((item) => (
                  <li key={item.id} className="summary-item">
                    <ImageWithFallback src={item.image} alt="" width={48} height={48} className="summary-item-img" />
                    <span className="summary-item-name">
                      {item.name}
                      <small>{item.quantity} × {formatarMoeda(item.price)}</small>
                    </span>
                    <span className="summary-item-price">{formatarMoeda(parseFloat(item.price) * item.quantity)}</span>
                  </li>
                ))}
              </ul>

              <dl className="summary-rows">
                <div className="summary-row">
                  <dt>Subtotal</dt>
                  <dd>{formatarMoeda(resumo.subtotal)}</dd>
                </div>
                {resumo.desconto > 0 && (
                  <div className="summary-row summary-row--discount">
                    <dt>Cupom {resumo.codigoCupom}</dt>
                    <dd>−{formatarMoeda(resumo.desconto)}</dd>
                  </div>
                )}
                <div className="summary-row">
                  <dt>{retirada ? 'Retirada na loja' : 'Entrega'}</dt>
                  <dd>
                    {retirada || (selectedShipping?.free && !pedido)
                      ? <span className="co-free">Grátis</span>
                      : etapa === 'endereco' && !pedido ? 'Na próxima etapa' : formatarMoeda(resumo.frete)}
                  </dd>
                </div>
                {/* O desconto do PIX so aparece com o PIX escolhido — e o
                    valor que o servidor abate na cobranca. */}
                {paymentMethod === 'pix' && resumo.pixDiscount > 0 && (
                  <div className="summary-row summary-row--discount">
                    <dt>Desconto no PIX</dt>
                    <dd>−{formatarMoeda(resumo.pixDiscount)}</dd>
                  </div>
                )}
              </dl>

              <p className="summary-total-row">
                <span>Total{paymentMethod === 'pix' ? ' no PIX' : ''}</span>
                <strong>{formatarMoeda(totalExibido)}</strong>
              </p>

              <p className="summary-security">
                <Lock size={14} aria-hidden="true" /> Pagamento processado pelo Mercado Pago
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
