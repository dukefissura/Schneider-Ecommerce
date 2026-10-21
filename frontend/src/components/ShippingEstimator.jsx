import { useEffect, useId, useState } from 'react';
import { Storefront, Truck } from '@phosphor-icons/react';
import api from '../services/api';
import { formatarCep, cepValido } from '../utils/masks';
import './ShippingEstimator.css';

// O CEP fica no navegador so por conveniencia (citado na Politica de Cookies).
const CHAVE_CEP = 'frete_cep';

const formatarPreco = (valor) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor) || 0);

function lerCepSalvo() {
  try {
    return localStorage.getItem(CHAVE_CEP) || '';
  } catch {
    return '';
  }
}

/**
 * Estimativa de entrega antes do checkout (pagina do produto e carrinho).
 *
 * O valor vem de POST /api/shipping/quote, que usa a MESMA regra do pedido
 * (ShippingService). Nenhum frete e calculado aqui: o que a tela mostra e o
 * que o checkout cobra.
 *
 * @param {Array<{productId:number, quantity:number}>} items
 */
export default function ShippingEstimator({ items }) {
  const campoId = useId();
  const [cep, setCep] = useState(() => formatarCep(lerCepSalvo()));
  const [cotacao, setCotacao] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const chaveItens = JSON.stringify(items || []);

  const calcular = async (cepAlvo = cep) => {
    if (!cepValido(cepAlvo)) {
      setErro('Digite um CEP com 8 números.');
      return;
    }
    setErro('');
    setCarregando(true);
    try {
      const { data } = await api.post('/shipping/quote', { cep: cepAlvo, items: JSON.parse(chaveItens) });
      setCotacao(data);
      try { localStorage.setItem(CHAVE_CEP, data.cep || ''); } catch { /* sem armazenamento: so nao lembra */ }
    } catch (err) {
      setErro(err.response?.data?.message || 'Não foi possível calcular agora. Tente de novo.');
    } finally {
      setCarregando(false);
    }
  };

  // CEP lembrado de outra visita: recalcula sozinho, e de novo quando a
  // quantidade muda (o frete gratis depende do subtotal).
  useEffect(() => {
    if (cepValido(cep) && JSON.parse(chaveItens).length > 0) calcular(cep);
    // So os itens disparam o recalculo; digitar o CEP nao (ha o botao).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveItens]);

  const entregas = (cotacao?.options || []).filter((o) => o.id !== 'pickup');

  return (
    <section className="shipping-estimator" aria-labelledby={`${campoId}-titulo`}>
      <h3 id={`${campoId}-titulo`} className="shipping-estimator-title">Calcular entrega</h3>

      <form
        className="shipping-estimator-form"
        onSubmit={(e) => { e.preventDefault(); calcular(); }}
        noValidate
      >
        <label htmlFor={campoId} className="visually-hidden">CEP</label>
        <input
          id={campoId}
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          maxLength={9}
          value={cep}
          onChange={(e) => { setCep(formatarCep(e.target.value)); setErro(''); }}
          aria-invalid={Boolean(erro)}
          aria-describedby={erro ? `${campoId}-erro` : undefined}
        />
        <button type="submit" className="btn-secondary" disabled={carregando} aria-busy={carregando}>
          {carregando ? 'Calculando…' : 'Calcular'}
        </button>
      </form>
      <a
        className="shipping-estimator-help"
        href="https://buscacepinter.correios.com.br/app/endereco/index.php"
        target="_blank"
        rel="noopener noreferrer"
      >
        Não sei meu CEP
      </a>
      {erro && <p id={`${campoId}-erro`} className="shipping-estimator-error" role="alert">{erro}</p>}

      <ul className="shipping-estimator-options" aria-live="polite">
        {/* Retirada sempre visivel: e gratis e nao depende de CEP. */}
        <li>
          <Storefront size={20} aria-hidden="true" />
          <span className="shipping-estimator-label">
            Retirar na loja
            <small>Rua Cabo Luís Quevedo, 4475 — Uruguaiana</small>
          </span>
          <strong className="shipping-estimator-free">Grátis</strong>
        </li>
        {entregas.map((o) => (
          <li key={o.id}>
            <Truck size={20} aria-hidden="true" />
            <span className="shipping-estimator-label">
              {o.label}
              {o.estimatedDays && <small>{o.estimatedDays}</small>}
            </span>
            {o.free
              ? <strong className="shipping-estimator-free">Grátis</strong>
              : <strong>{formatarPreco(o.cost)}</strong>}
          </li>
        ))}
      </ul>

      {cotacao?.missingForFreeShipping > 0 && (
        <p className="shipping-estimator-note">
          Faltam {formatarPreco(cotacao.missingForFreeShipping)} em produtos para o frete grátis.
        </p>
      )}
    </section>
  );
}
