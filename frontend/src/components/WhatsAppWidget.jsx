import { useState } from 'react';
import './WhatsAppWidget.css';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { formatarTelefone, numeroWhatsapp, whatsappLink } from '../utils/whatsapp';
import { Clock, Envelope, Phone, WhatsappLogo, X } from '@phosphor-icons/react';

export default function WhatsAppWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('contact');

  const { settings } = useStoreSettings();
  const whatsappNumber = numeroWhatsapp(settings.store_whatsapp);
  const companyName = 'Ferragem Schneider';
  const businessHours = 'Seg-Sex: 08h às 18h | Sáb: 08h às 13h';

  /**
   * Abre WhatsApp com o número da ferragem e mensagem pré-preenchida
   */
  const handleWhatsAppClick = () => {
    window.open(whatsappLink(settings, 'Olá! Gostaria de mais informações sobre os produtos da Ferragem Schneider.'), '_blank', 'noopener');
  };

  const handleCall = () => {
    window.location.href = `tel:+${whatsappNumber}`;
  };

  const handleEmail = () => {
    window.location.href = 'mailto:contato@ferragemschneider.com';
  };

  return (
    <>
      {/* WhatsApp Floating Button */}
      <div className={`whatsapp-widget ${isOpen ? 'open' : ''}`}>
        
        {/* Chat Box */}
        {isOpen && (
          <div className="whatsapp-box">
            <div className="whatsapp-header">
              <div className="header-info">
                <div className="company-badge">
                  <WhatsappLogo /> {companyName}
                </div>
                <p className="header-status"><span className="status-dot" style={{display:'inline-block',width:8,height:8,borderRadius:'50%',background:'#4ade80',marginRight:5}}></span> Online</p>
              </div>
              <button className="close-btn" onClick={() => setIsOpen(false)}>
                <X />
              </button>
            </div>

            {/* Tabs */}
            <div className="whatsapp-tabs">
              <button
                className={`tab ${activeTab === 'contact' ? 'active' : ''}`}
                onClick={() => setActiveTab('contact')}
              >
                Contato
              </button>
              <button
                className={`tab ${activeTab === 'info' ? 'active' : ''}`}
                onClick={() => setActiveTab('info')}
              >
                Informações
              </button>
            </div>

            {/* Content */}
            <div className="whatsapp-content">
              {activeTab === 'contact' && (
                <div className="contact-section">
                  <h3>Como podemos ajudar?</h3>
                  <p className="contact-desc">
                    Envie uma mensagem, ligue ou envie um email. Adoraríamos responder suas perguntas!
                  </p>

                  <div className="contact-options">
                    <button 
                      className="contact-btn whatsapp-btn" 
                      onClick={handleWhatsAppClick}
                    >
                      <WhatsappLogo /> Enviar Mensagem
                    </button>
                    <button className="contact-btn call-btn" onClick={handleCall}>
                      <Phone /> {formatarTelefone(settings.store_whatsapp)}
                    </button>
                    <button className="contact-btn email-btn" onClick={handleEmail}>
                      <Envelope /> contato@ferragem.com
                    </button>
                  </div>

                  <div className="business-hours">
                    <Clock /> {businessHours}
                  </div>
                </div>
              )}

              {activeTab === 'info' && (
                <div className="info-section">
                  <div className="info-card">
                    <h4>Frete Grátis</h4>
                    <p>Para compras acima de R$ 100 para Uruguaiana</p>
                  </div>

                  <div className="info-card">
                    <h4>🔒 Compra Segura</h4>
                    <p>Seus dados estão protegidos com encriptação SSL</p>
                  </div>

                  <div className="info-card">
                    <h4>💳 Parcelado</h4>
                    <p>Até 10x sem juros no cartão de crédito</p>
                  </div>

                  <div className="info-card">
                    <h4>⚡ Entrega Rápida</h4>
                    <p>Processamento em até 24 horas úteis</p>
                  </div>
                </div>
              )}
            </div>

            <div className="whatsapp-footer">
              <small>Resposta em até 2 horas úteis</small>
            </div>
          </div>
        )}

        {/* Floating Button */}
        <button
          className="whatsapp-button"
          onClick={handleWhatsAppClick}
          title="Clique para abrir WhatsApp"
        >
          <WhatsappLogo />
        </button>
      </div>
    </>
  );
}
