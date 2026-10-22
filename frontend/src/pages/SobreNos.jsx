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

  // Logos recortadas e reduzidas a 160px de altura (o dobro do exibido), em
  // WebP: eram PNGs de 1080×1080, 2,1 MB numa faixa de 80px. `largura` vai
  // no <img> para a faixa não pular enquanto as imagens chegam.
  const marcas = [
    { nome: 'Votorantim Cimentos', logo: '/marcas/votorantim-cimentos.webp', largura: 665 },
    { nome: 'Tramontina', logo: '/marcas/tramontina.webp', largura: 407 },
    { nome: 'Cimento Cauê', logo: '/marcas/cimento-caue.webp', largura: 439 },
    { nome: 'Vonder', logo: '/marcas/vonder.webp', largura: 570 },
    { nome: 'Zagonel', logo: '/marcas/zagonel.webp', largura: 413 },
    { nome: 'Lorenzetti', logo: '/marcas/lorenzetti.webp', largura: 1122 },
    { nome: 'Fame', logo: '/marcas/fame.webp', largura: 448 },
    { nome: 'Tigre', logo: '/marcas/tigre.webp', largura: 533 },
    { nome: 'Amanco', logo: '/marcas/amanco.webp', largura: 630 },
    { nome: 'D Tools', logo: '/marcas/d-tools.webp', largura: 482 },
    { nome: 'Blukit', logo: '/marcas/blukit.webp', largura: 226 },
    { nome: 'Eucatex', logo: '/marcas/eucatex.webp', largura: 413 },
    { nome: 'Herc', logo: '/marcas/herc.webp', largura: 226 },
    { nome: 'Corfio', logo: '/marcas/corfio.webp', largura: 381 },
    { nome: 'Quartzolit', logo: '/marcas/quartzolit.webp', largura: 652 },
    { nome: 'Makita', logo: '/marcas/makita.webp', largura: 492 },
    { nome: 'Bosch', logo: '/marcas/bosch.webp', largura: 676 },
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
            <img src="/loja/loja-fachada.webp" alt="Fachada da Ferragem Schneider" width="700" height="1244" loading="lazy" decoding="async" />
          </div>
          <div className="sobre-quem-since">
            <p>Desde</p>
            <h2>2011</h2>
            <p>em Uruguaiana</p>
          </div>
          <div className="sobre-imagem-bottom">
            <img src="/loja/loja-equipe.webp" alt="Equipe da Ferragem Schneider" width="800" height="1067" loading="lazy" decoding="async" />
          </div>
        </div>
      </section>

      {/* Marcas */}
      <section className="sobre-marcas">
        <h2>Marcas que vendemos</h2>
        <hr className="marcas-divider" />
        <div className="marcas-track-wrap">
          <div className="marcas-track">
            {/* A lista vai duas vezes para o laço não ter emenda; a cópia é
                só visual — o leitor de tela lê cada marca uma vez. */}
            {[...marcas, ...marcas].map((m, i) => (
              <div key={i} className="marca-item" aria-hidden={i >= marcas.length || undefined}>
                <img src={m.logo} alt={i >= marcas.length ? '' : m.nome} width={m.largura} height="160" loading="lazy" decoding="async" />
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
