import './SobreNos.css';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { whatsappLink } from '../utils/whatsapp';
import { Envelope, MapPin, Phone } from '@phosphor-icons/react';
import useDocumentTitle from '../utils/useDocumentTitle';

export default function SobreNos() {
  const { settings } = useStoreSettings();
  useDocumentTitle('Sobre a loja');
  const whatsapp = whatsappLink(settings);
  const avaliacoes = [
    { nome: 'Leandro Rodrigues', texto: 'Excelente atendimento, Parabéns a toda equipe.' },
    { nome: 'Marina Martinelli', texto: 'Estabelecimento nota 10. Ambiente limpo. Gostei.' },
    { nome: 'Osvaldo Muller', texto: 'Ótimo lugar muito bem atendido funcionários ótimos.' },
    { nome: 'Maria Fernanda Salgado Gonsalez', texto: 'ÓTIMO ATENDIMENTO SUPER RECOMENDO!!' },
  ];

  const marcas = [
    { nome: 'Marca 1', logo: '/marcas/1.png' },
    { nome: 'Marca 2', logo: '/marcas/2.png' },
    { nome: 'Marca 3', logo: '/marcas/3.png' },
    { nome: 'Marca 4', logo: '/marcas/4.png' },
    { nome: 'Marca 5', logo: '/marcas/5.png' },
    { nome: 'Marca 6', logo: '/marcas/6.png' },
    { nome: 'Marca 7', logo: '/marcas/7.png' },
    { nome: 'Marca 8', logo: '/marcas/8.png' },
    { nome: 'Marca 9', logo: '/marcas/9.png' },
    { nome: 'Marca 10', logo: '/marcas/10.png' },
    { nome: 'Marca 11', logo: '/marcas/11.png' },
    { nome: 'Marca 12', logo: '/marcas/12.png' },
    { nome: 'Marca 13', logo: '/marcas/13.png' },
    { nome: 'Marca 14', logo: '/marcas/14.png' },
    { nome: 'Marca 15', logo: '/marcas/15.png' },
    { nome: 'Marca 16', logo: '/marcas/16.png' },
    { nome: 'Marca 17', logo: '/marcas/17.png' },
  ];

  return (
    <div className="sobre-page">

      {/* Hero */}
      <section className="sobre-hero">
        <div className="sobre-hero-content">
          <h1>Ferragem e material de construção em Uruguaiana</h1>
          <p>
            Ferragens, material elétrico e hidráulico, tintas e ferramentas, da fundação ao
            acabamento. Compre pelo site e receba em casa, ou retire no balcão sem custo.
          </p>
          <a href={whatsapp} target="_blank" rel="noreferrer" className="sobre-hero-btn">
            Falar no WhatsApp
          </a>
        </div>
      </section>

      {/* Quem Somos */}      <section className="sobre-quem">
        <div className="sobre-quem-text">
          <h2>Atendendo Uruguaiana desde 2011</h2>
          {/* O texto antigo falava em "transformar projetos em realidade",
              "parceiro ideal" e "realizar o seu sonho", e exibia barras de
              "Atendimento 100%, Eficiência 98%" — métricas que ninguém
              mediu. Aqui fica só o que dá para conferir. */}
          <p>
            A Ferragem Schneider vende material de construção em Uruguaiana desde 2011. No balcão,
            a equipe ajuda a escolher a peça certa para a obra ou o conserto.
          </p>
          <p>
            Pelo site você vê preço e estoque, paga no PIX ou no cartão pelo Mercado Pago e escolhe
            entre receber em casa ou retirar na loja sem custo.
          </p>
        </div>
        <div className="sobre-quem-images">
          <div className="sobre-imagem-top">
            <img src="/loja/loja-fachada.jpg" alt="Fachada da Ferragem Schneider" />
          </div>
          <div className="sobre-quem-since">
            <p>Desde</p>
            <h2>2011</h2>
            <p>em Uruguaiana</p>
          </div>
          <div className="sobre-imagem-bottom">
            <img src="/loja/loja-equipe.jpg" alt="Equipe da Ferragem Schneider" />
          </div>
        </div>
      </section>

      {/* Marcas */}
      <section className="sobre-marcas">
        <h2>Marcas que vendemos</h2>
        <hr className="marcas-divider" />
        <div className="marcas-track-wrap">
          <div className="marcas-track">
            {[...marcas, ...marcas].map((m, i) => (
              <div key={i} className="marca-item">
                <img
                  src={m.logo}
                  alt={m.nome}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'block';
                  }}
                />
                <span className="marca-nome" style={{display:'none'}}>{m.nome}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Avaliações */}
      <section className="sobre-avaliacoes">
        <div className="sobre-avaliacoes-inner">
          <div className="avaliacoes-left">
            <span className="avaliacoes-label">Avaliações no Google</span>
            <h2>O que dizem os clientes</h2>
            <a
              href="https://www.google.com/search?q=Ferragem+Schneider+Uruguaiana#lrd=0x945344ccda867199:0xab4d8525fc3664ef,1,,,,"
              target="_blank"
              rel="noreferrer"
              className="sobre-hero-btn"
            >
              Ver todas no Google
            </a>
          </div>
          <div className="avaliacoes-cards">
            {avaliacoes.map((av, i) => (
              <div key={i} className={`avaliacao-card avaliacao-card-${i}`}>
                <span className="avaliacao-quote" aria-hidden="true">&ldquo;</span>
                <p>{av.texto}</p>
                <strong>{av.nome}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contato */}
      <section className="sobre-contato">
        <h2>Fale com a loja</h2>
        <p>Dúvida sobre um produto, orçamento para obra ou andamento de pedido: chame no WhatsApp ou ligue.</p>
        <div className="contato-cards">
          <div className="contato-card">
            <MapPin className="contato-icon" />
            <h4>Endereço</h4>
            <p>Rua Cabo Luiz Quevedo, 4475, Uruguaiana-RS</p>
          </div>
          <div className="contato-card">
            <Phone className="contato-icon" />
            <h4>Telefone</h4>
            <p>Tel: (55) 3411-5076<br />Cel: (55) 9 9966-8178</p>
          </div>
          <div className="contato-card">
            <Envelope className="contato-icon" />
            <h4>E-mail</h4>
            <p>financeiro@ferragemschneider.com</p>
          </div>
        </div>
        <div className="contato-social">
          <a href="https://www.facebook.com/ferragemschneider" target="_blank" rel="noreferrer">Facebook</a>
          <a href="https://www.instagram.com/ferragemschneider/" target="_blank" rel="noreferrer">Instagram</a>
          <a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
          <a href="https://maps.app.goo.gl/TJdA3ykbUNfq1rKN6" target="_blank" rel="noreferrer">Ver no Maps</a>
        </div>
      </section>

    </div>
  );
}
