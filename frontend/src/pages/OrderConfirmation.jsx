import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CircleNotch, Package, ShoppingBag, Storefront, Truck, WhatsappLogo, X } from '@phosphor-icons/react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { formatarMoeda } from '../utils/format';
import { whatsappLink } from '../utils/whatsapp';
import useDocumentTitle from '../utils/useDocumentTitle';
import './OrderConfirmation.css';

const MAX_TENTATIVAS = 24; // 2 minutos, a cada 5 s

/** Retirada na loja? O pedido grava 'pickup' como metodo nessa opcao. */
const ehRetirada = (pedido) =>
  pedido?.shippingMethod === 'pickup' || /^retirada/i.test(pedido?.shippingAddress || '');

/* Confete so de CSS: 14 pecas, uma queda, sem biblioteca. Some com
   "reduzir movimento" (o CSS esconde o container). */
function Confete() {
  return (
    <div className="oc-confetti" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => <span key={i} style={{ '--i': i }} />)}
    </div>
  );
}

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const inicial = searchParams.get('payment');
  // O Mercado Pago devolve o id do pagamento no redirect.
  const collectionId = searchParams.get('collection_id') || searchParams.get('payment_id');

  const [pagamento, setPagamento] = useState(inicial);
  const [consultando, setConsultando] = useState(false);
  const [pedido, setPedido] = useState(null);
  const intervalo = useRef(null);

  const sucesso = pagamento === 'success' || pagamento === 'approved';
  const falhou = pagamento === 'failure';
  const pendente = !sucesso && !falhou;

  useDocumentTitle(sucesso ? 'Pedido confirmado' : falhou ? 'Pagamento não concluído' : 'Pedido recebido');

  useEffect(() => { window.scrollTo({ top: 0 }); }, []);

  // Dados do pedido (so com sessao: a rota de pedido exige login e o dono).
  useEffect(() => {
    if (!orderId || !localStorage.getItem('token')) return undefined;
    let ativo = true;
    api.get(`/orders/${orderId}`)
      .then((r) => ativo && setPedido(r.data))
      .catch(() => {});
    return () => { ativo = false; };
  }, [orderId]);

  // Pagamento pendente com id: consulta ate confirmar, falhar ou desistir.
  useEffect(() => {
    if (inicial !== 'pending' || !collectionId) return undefined;
    setConsultando(true);
    let tentativas = 0;
    intervalo.current = setInterval(async () => {
      tentativas += 1;
      try {
        const { data } = await api.get(`/payments/status/${collectionId}`, { semProgresso: true });
        if (data.internalStatus === 'completed') setPagamento('success');
        if (data.internalStatus === 'failed') setPagamento('failure');
        if (data.internalStatus === 'completed' || data.internalStatus === 'failed') {
          setConsultando(false);
          clearInterval(intervalo.current);
        }
      } catch {
        // Falha de rede numa consulta nao interrompe as proximas.
      }
      if (tentativas >= MAX_TENTATIVAS) {
        setConsultando(false);
        clearInterval(intervalo.current);
      }
    }, 5000);
    return () => clearInterval(intervalo.current);
  }, [inicial, collectionId]);

  const retirada = ehRetirada(pedido);
  const valor = pedido ? parseFloat(pedido.amountCharged ?? pedido.totalPrice) : null;
  const email = user?.email;
  const ajuda = whatsappLink(settings, `Olá! Tenho uma dúvida sobre o pedido #${orderId}.`);

  // Linha do tempo: "pago" so quando o pagamento foi confirmado de fato.
  // Antes, um pagamento PENDENTE ja aparecia como "Pagamento confirmado ✓".
  const etapas = [
    { rotulo: 'Pedido feito', feito: true },
    { rotulo: falhou ? 'Pagamento não concluído' : sucesso ? 'Pagamento confirmado' : 'Aguardando pagamento', feito: sucesso, erro: falhou },
    { rotulo: 'Em separação', feito: false },
    { rotulo: retirada ? 'Pronto para retirar' : 'Enviado', feito: false },
  ];

  return (
    <div className="oc-page">
      <div className="oc-card">
        {sucesso && <Confete />}

        <div className={`oc-icon oc-icon--${sucesso ? 'success' : falhou ? 'fail' : 'pending'}`} aria-hidden="true">
          {sucesso ? (
            <svg viewBox="0 0 52 52" className="oc-check">
              <circle cx="26" cy="26" r="24" />
              <path d="M15 27l7 7 15-15" />
            </svg>
          ) : falhou ? <X weight="bold" /> : <Package />}
        </div>

        <h1 className="oc-title" aria-live="polite">
          {sucesso ? 'Pedido confirmado' : falhou ? 'Pagamento não concluído' : 'Pedido recebido'}
        </h1>
        <p className="oc-subtitle">
          {orderId && <>Pedido <strong>#{orderId}</strong>{valor ? <> · {formatarMoeda(valor)}</> : null}. </>}
          {falhou && 'O pagamento não foi aprovado. Você pode tentar de novo ou escolher outra forma de pagamento.'}
          {sucesso && (retirada
            ? 'Vamos separar seus produtos. Avisamos quando estiver pronto para retirar.'
            : 'Vamos separar e enviar seus produtos.')}
          {pendente && (consultando
            ? <span className="oc-waiting"><CircleNotch className="oc-spinner" aria-hidden="true" /> Esperando a confirmação do pagamento…</span>
            : 'Assim que o pagamento for confirmado, começamos a separar.')}
        </p>

        <ol className="oc-steps" aria-label="Andamento do pedido">
          {etapas.map((e, i) => (
            <li key={e.rotulo} className={`oc-step${e.feito ? ' oc-step--done' : ''}${e.erro ? ' oc-step--error' : ''}`}>
              <span className="oc-step-dot" aria-hidden="true">{e.erro ? '!' : e.feito ? '✓' : i + 1}</span>
              <span>{e.rotulo}</span>
            </li>
          ))}
        </ol>

        {pedido && !falhou && (
          <div className="oc-delivery">
            {retirada ? <Storefront aria-hidden="true" /> : <Truck aria-hidden="true" />}
            <div>
              <strong>{retirada ? 'Retirada na loja' : (pedido.shippingMethod || 'Entrega')}</strong>
              <p>
                {retirada
                  ? 'Rua Cabo Luís Quevedo, 4475 — Uruguaiana. Leve um documento com foto e o número do pedido.'
                  : pedido.shippingAddress}
              </p>
            </div>
          </div>
        )}

        <div className="oc-actions">
          {falhou ? (
            <Link to="/checkout" className="oc-btn oc-btn--primary">Tentar de novo</Link>
          ) : (
            <Link to={orderId ? `/orders/${orderId}` : '/my-orders'} className="oc-btn oc-btn--primary">
              <Package aria-hidden="true" /> Acompanhar pedido
            </Link>
          )}
          <Link to="/products" className="oc-btn oc-btn--secondary"><ShoppingBag aria-hidden="true" /> Continuar comprando</Link>
        </div>

        {email && !falhou && (
          <p className="oc-email-note">
            {sucesso
              ? <>Enviamos a confirmação para <strong>{email}</strong>.</>
              : <>Quando o pagamento for confirmado, você recebe um e-mail em <strong>{email}</strong>.</>}
          </p>
        )}
        <a className="oc-help" href={ajuda} target="_blank" rel="noopener noreferrer">
          <WhatsappLogo aria-hidden="true" /> Dúvida sobre o pedido? Fale com a loja
        </a>
      </div>
    </div>
  );
}
