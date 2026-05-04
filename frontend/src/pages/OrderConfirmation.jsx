import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FaCheckCircle, FaBoxOpen, FaUser, FaShoppingBag } from 'react-icons/fa';
import './OrderConfirmation.css';

export default function OrderConfirmation() {
  const [searchParams] = useSearchParams();
  const payment = searchParams.get('payment');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const isPending = payment === 'pending';
  const isFailed = payment === 'failure';

  return (
    <div className="oc-page">
      <div className="oc-card">
        {isFailed ? (
          <>
            <div className="oc-icon oc-icon--fail">✕</div>
            <h1 className="oc-title">Pagamento não concluído</h1>
            <p className="oc-subtitle">Houve um problema ao processar o pagamento.<br/>Tente novamente ou escolha outra forma de pagamento.</p>
          </>
        ) : isPending ? (
          <>
            <div className="oc-icon oc-icon--pending"><FaBoxOpen /></div>
            <h1 className="oc-title">Pedido recebido!</h1>
            <p className="oc-subtitle">Seu pagamento está sendo processado.<br/>Você receberá uma confirmação por e-mail em breve.</p>
          </>
        ) : (
          <>
            <div className="oc-icon oc-icon--success"><FaCheckCircle /></div>
            <h1 className="oc-title">Obrigado pela compra!</h1>
            <p className="oc-subtitle">Seu pedido foi confirmado com sucesso.<br/>Acompanhe o status da entrega pelo seu perfil.</p>
          </>
        )}

        <div className="oc-steps">
          <div className="oc-step oc-step--done">
            <span className="oc-step-dot">✓</span>
            <span>Pedido realizado</span>
          </div>
          <div className="oc-step-line"></div>
          <div className={`oc-step ${!isFailed ? 'oc-step--done' : ''}`}>
            <span className="oc-step-dot">{isFailed ? '2' : '✓'}</span>
            <span>Pagamento {isFailed ? 'pendente' : 'confirmado'}</span>
          </div>
          <div className="oc-step-line"></div>
          <div className="oc-step">
            <span className="oc-step-dot">3</span>
            <span>Em separação</span>
          </div>
          <div className="oc-step-line"></div>
          <div className="oc-step">
            <span className="oc-step-dot">4</span>
            <span>Enviado</span>
          </div>
        </div>

        <div className="oc-actions">
          {isFailed ? (
            <Link to="/checkout" className="oc-btn oc-btn--primary">Tentar novamente</Link>
          ) : (
            <Link to="/my-orders" className="oc-btn oc-btn--primary"><FaUser style={{marginRight:8}}/>Ver meus pedidos</Link>
          )}
          <Link to="/products" className="oc-btn oc-btn--secondary"><FaShoppingBag style={{marginRight:8}}/>Continuar comprando</Link>
        </div>

        <p className="oc-email-note">✉️ Um e-mail de confirmação será enviado para você</p>
      </div>
    </div>
  );
}