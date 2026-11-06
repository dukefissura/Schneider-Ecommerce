import { useStoreSettings } from '../../context/StoreSettingsContext';
import { pixPercentFor, pixPriceFor, installmentPlanFor } from '../../utils/pricing';
import { formatarMoeda } from '../../utils/format';
import './Price.css';

/**
 * Preco de produto com as regras de utils/pricing.js — as mesmas que
 * PaymentController.resolvePixAmount aplica ao valor cobrado. Nenhuma conta de
 * preco e feita aqui: card, pagina de produto e carrinho mostram o mesmo
 * numero porque leem a mesma regra.
 *
 * - `size`: sm (card) | md | lg (pagina de produto)
 * - `showInstallments`: linha do parcelamento
 */
export default function Price({ product, quantity = 1, size = 'md', showInstallments = true, className = '' }) {
  const { settings } = useStoreSettings();
  const unitario = parseFloat(product?.price) || 0;
  const preco = unitario * quantity;
  const pixPercent = pixPercentFor(product, settings.pixDiscount);
  const pix = pixPriceFor(preco, pixPercent);
  const plano = installmentPlanFor(product, preco, settings);
  const compareAt = parseFloat(product?.compareAtPrice) || 0;
  // "De" so com comparativo real e maior: preco riscado inventado e anuncio
  // enganoso (CDC art. 37).
  const temDe = compareAt > unitario;

  return (
    <div className={`ui-price ui-price--${size} ${className}`}>
      {temDe && (
        <p className="ui-price-old">
          <span className="visually-hidden">Preço anterior: </span>
          <s>{formatarMoeda(compareAt * quantity)}</s>
        </p>
      )}
      <p className="ui-price-main">
        {pixPercent > 0 && <span className="visually-hidden">No PIX: </span>}
        {formatarMoeda(pixPercent > 0 ? pix : preco)}
      </p>
      {pixPercent > 0 && (
        <p className="ui-price-pix">à vista no PIX ({pixPercent.toLocaleString('pt-BR')}% de desconto)</p>
      )}
      {(pixPercent > 0 || (showInstallments && plano.count > 1)) && (
        <p className="ui-price-card">
          {pixPercent > 0 && <>{formatarMoeda(preco)} no cartão</>}
          {showInstallments && plano.count > 1 && (
            <>
              {pixPercent > 0 ? ' em até ' : 'Em até '}
              <strong>{plano.count}x de {formatarMoeda(plano.value)}</strong>
              {plano.hasFee ? ` (${plano.feePercent.toLocaleString('pt-BR')}% a.m.)` : ' sem juros'}
            </>
          )}
        </p>
      )}
    </div>
  );
}
