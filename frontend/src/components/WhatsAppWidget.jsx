import { WhatsappLogo } from '@phosphor-icons/react';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { whatsappLink } from '../utils/whatsapp';
import './WhatsAppWidget.css';

/**
 * Botao flutuante que abre a conversa no WhatsApp.
 *
 * Havia aqui um painel com abas ("Contato" e "Informacoes") que nenhum
 * clique abria — o botao sempre foi direto para o WhatsApp. O painel
 * anunciava frete gratis acima de R$ 100, 10x sem juros, resposta em 2 horas
 * e status "Online" fixo: nada disso o sistema cumpre. Como codigo morto, era
 * uma promessa falsa a uma linha de ir ao ar; foi removido.
 */
export default function WhatsAppWidget() {
  const { settings } = useStoreSettings();
  const link = whatsappLink(settings, 'Olá! Vim pelo site da Ferragem Schneider e queria tirar uma dúvida.');

  return (
    <div className="whatsapp-widget">
      <a
        className="whatsapp-button"
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Conversar no WhatsApp (abre em nova aba)"
      >
        <WhatsappLogo weight="fill" aria-hidden="true" />
      </a>
    </div>
  );
}
