import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useStoreSettings } from '../context/StoreSettingsContext';
import useDocumentTitle from '../utils/useDocumentTitle';
import '../pages/Legal.css';

/**
 * Casca compartilhada das páginas legais (Privacidade, Termos, Cookies).
 *
 * Centraliza o cabeçalho, o sumário e o bloco de contato do controlador para
 * que os três documentos não repitam CNPJ, endereço e e-mail em texto solto —
 * esses dados vêm das configurações da loja e mudam num lugar só.
 *
 * @param {{ eyebrow: string, title: string, updatedAt: string,
 *           sections: {id: string, label: string}[], children: React.ReactNode }} props
 */
export default function LegalPage({ eyebrow, title, updatedAt, sections = [], children }) {
  const { settings } = useStoreSettings();
  useDocumentTitle(title);

  // Documento longo: entrar no meio da página seria desorientador — a não
  // ser que o link aponte uma seção (#arrependimento, vindo do checkout).
  // O rAF deixa o App rolar ao topo na troca de rota antes de descer até ela.
  const { hash } = useLocation();
  useEffect(() => {
    const alvo = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (!alvo) {
      window.scrollTo(0, 0);
      return undefined;
    }
    const quadro = requestAnimationFrame(() => alvo.scrollIntoView());
    return () => cancelAnimationFrame(quadro);
  }, [hash]);

  const empresa = settings.store_name || 'Ferragem Schneider';
  const cnpj = settings.store_cnpj;
  const endereco = settings.store_address;
  const email = settings.store_email;
  const telefone = settings.store_phone;

  return (
    <main className="legal-page">
      <div className="legal-container">
        <header className="legal-header">
          <span className="legal-eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p className="legal-meta">Última atualização: {updatedAt}</p>
        </header>

        <article className="legal-content">
          {children}

          <section id="contato">
            <h2>Como falar conosco</h2>
            <p>
              Para exercer seus direitos, tirar dúvidas sobre este documento ou
              registrar uma reclamação relacionada aos seus dados pessoais,
              use qualquer um dos canais abaixo.
            </p>
            <div className="legal-contact">
              <dl>
                <dt>Empresa</dt>
                <dd>{empresa}</dd>
                {cnpj && (<><dt>CNPJ</dt><dd>{cnpj}</dd></>)}
                {endereco && (<><dt>Endereço</dt><dd>{endereco}</dd></>)}
                {email && (
                  <>
                    <dt>E-mail</dt>
                    <dd><a href={`mailto:${email}`}>{email}</a></dd>
                  </>
                )}
                {telefone && (<><dt>Telefone</dt><dd>{telefone}</dd></>)}
              </dl>
            </div>
          </section>
        </article>

        {sections.length > 0 && (
          <nav className="legal-toc" aria-label="Sumário do documento">
            <p className="legal-toc-title">Nesta página</p>
            <ol>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.label}</a>
                </li>
              ))}
              <li><a href="#contato">Como falar conosco</a></li>
            </ol>
          </nav>
        )}
      </div>
    </main>
  );
}
