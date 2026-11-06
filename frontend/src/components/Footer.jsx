import { Link } from 'react-router-dom';
import { useStoreSettings } from '../context/StoreSettingsContext';
import './Footer.css';
import { formatarTelefone, whatsappLink } from '../utils/whatsapp';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  // Do contexto: antes o rodape fazia a propria requisicao a
  // /store-settings, repetindo a que o contexto ja faz em toda pagina.
  const { settings: s } = useStoreSettings();

  const handleLogoFallback = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = '/logo-ferragem-schneider.svg';
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-section about">
            <img
              src={s.footer_logo_url || '/logo-ferragem-schneider.png'}
              alt={s.store_name || 'Ferragem Schneider'}
              className="footer-logo"
              width="520"
              height="253"
              loading="lazy"
              decoding="async"
              onError={handleLogoFallback}
            />
            <h4>Sobre</h4>
            <p>{s.store_description || 'Ferragens e material de construção em Uruguaiana, com retirada na loja.'}</p>
          </div>
          <div className="footer-section links">
            <h4>Links úteis</h4>
            <ul>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/products">Produtos</Link></li>
              <li><Link to="/cart">Carrinho</Link></li>
              <li><Link to="/sobre">Sobre nós</Link></li>
            </ul>
          </div>
          <div className="footer-section links">
            <h4>Legal</h4>
            <ul>
              <li><Link to="/politica-de-privacidade">Política de Privacidade</Link></li>
              <li><Link to="/termos-de-uso">Termos de Uso</Link></li>
              <li><Link to="/politica-de-cookies">Cookies</Link></li>
            </ul>
          </div>
          <div className="footer-section contact">
            <h4>Contato</h4>
            <ul className="company-info">
              <li>
                <span className="label">Razão social:</span>
                <span>{s.store_name || 'Ferragem Schneider'}</span>
              </li>
              {(s.store_address) && (
                <li>
                  <span className="label">Endereço:</span>
                  <span>{s.store_address}</span>
                </li>
              )}
              {(s.store_phone) && (
                <li>
                  <span className="label">Telefone:</span>
                  <span>{s.store_phone}</span>
                </li>
              )}
              {(s.store_email) && (
                <li>
                  <span className="label">E-mail:</span>
                  <span>{s.store_email}</span>
                </li>
              )}
              {(s.store_cnpj) && (
                <li>
                  <span className="label">CNPJ:</span>
                  <span>{s.store_cnpj}</span>
                </li>
              )}
              {(s.store_whatsapp) && (
                <li>
                  <span className="label">WhatsApp:</span>
                  <a href={whatsappLink(s)} target="_blank" rel="noreferrer">{formatarTelefone(s.store_whatsapp)}</a>
                </li>
              )}
            </ul>
            {(s.store_instagram || s.store_facebook) && (
              <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                {s.store_instagram && (
                  <a href={`https://instagram.com/${s.store_instagram.replace('@','')}`} target="_blank" rel="noreferrer" style={{ color: '#e1306c', fontWeight: 600, fontSize: 13 }}>Instagram</a>
                )}
                {s.store_facebook && (
                  <a href={s.store_facebook.startsWith('http') ? s.store_facebook : `https://facebook.com/${s.store_facebook}`} target="_blank" rel="noreferrer" style={{ color: '#1877f2', fontWeight: 600, fontSize: 13 }}>Facebook</a>
                )}
              </div>
            )}
          </div>
          <div className="footer-section security">
            <h4>Segurança</h4>
            <p>Pagamento processado pelo Mercado Pago</p>
            <p>Conexão protegida (HTTPS)</p>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; {currentYear} {s.store_name || 'Ferragem Schneider'}. Todos os direitos reservados.</p>
          <p className="footer-dev-credit">
            Desenvolvido por Wedev{' '}
            <a href="https://wedevteam.com.br" target="_blank" rel="noreferrer">wedevteam.com.br</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
