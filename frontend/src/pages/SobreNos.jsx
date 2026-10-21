import './SobreNos.css';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { whatsappLink } from '../utils/whatsapp';
import { Envelope, MapPin, Phone } from '@phosphor-icons/react';

export default function SobreNos() {
  const { settings } = useStoreSettings();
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
          <h1>TUDO PARA SUA OBRA,<br />DO ALICERCE AO ACABAMENTO!</h1>
          <p>
            Na Ferragem Schneider, oferecemos tudo o que você precisa para transformar seu projeto em realidade.
            Com uma ampla linha de materiais de construção, atendimento especializado e compromisso com a qualidade,
            somos o parceiro ideal para sua obra, seja ela grande ou pequena.
            Localizados em Uruguaiana, estamos prontos para ajudar você a construir com confiança e praticidade, do início ao fim!
          </p>
          <a href={whatsapp} target="_blank" rel="noreferrer" className="sobre-hero-btn">
            ENTRE EM CONTATO!
          </a>
        </div>
      </section>

      {/* Quem Somos */}      <section className="sobre-quem">
        <div className="sobre-quem-text">
          <h2>CONSTRUINDO HISTÓRIAS,<br />REALIZANDO SONHOS!</h2>
          <p>
            A Ferragem Schneider é mais do que uma loja de materiais de construção, somos uma empresa comprometida
            em transformar projetos em realidade com qualidade, confiança e dedicação. Localizados em Uruguaiana,
            há anos atendemos nossos clientes com uma ampla variedade de produtos, desde os alicerces até os acabamentos,
            sempre garantindo excelência e satisfação.
          </p>
          <p>
            Nosso diferencial está no cuidado com cada detalhe, oferecemos não apenas materiais de primeira linha,
            mas também um atendimento próximo e personalizado, porque acreditamos que cada cliente e cada obra têm suas particularidades.
            Estamos prontos para ajudar você a realizar o seu sonho, seja em uma pequena reforma ou em uma grande construção.
          </p>
          <p>
            Na Ferragem Schneider, nosso propósito vai além de fornecer produtos, queremos construir laços e ser parte
            da sua história. Com dedicação e compromisso, seguimos inovando para atender cada vez melhor, sempre com foco
            na confiança que nossos clientes depositam em nós. Venha nos conhecer e descubra por que somos a escolha certa
            para sua construção!
          </p>
          <div className="sobre-stats">
            <div className="stat-item">
              <span className="stat-label">Atendimento</span>
              <div className="stat-bar"><div className="stat-fill" style={{width:'100%'}}></div></div>
              <span className="stat-pct">100%</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Eficiência</span>
              <div className="stat-bar"><div className="stat-fill" style={{width:'98%'}}></div></div>
              <span className="stat-pct">98%</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Trabalho em equipe</span>
              <div className="stat-bar"><div className="stat-fill" style={{width:'95%'}}></div></div>
              <span className="stat-pct">95%</span>
            </div>
          </div>
        </div>
        <div className="sobre-quem-images">
          <div className="sobre-imagem-top">
            <img src="/loja/loja-fachada.jpg" alt="Fachada da Ferragem Schneider" />
          </div>
          <div className="sobre-quem-since">
            <p>DESDE</p>
            <h2>2011</h2>
            <p>CONSTRUINDO<br />SONHOS!</p>
          </div>
          <div className="sobre-imagem-bottom">
            <img src="/loja/loja-equipe.jpg" alt="Equipe da Ferragem Schneider" />
          </div>
        </div>
      </section>

      {/* Marcas */}
      <section className="sobre-marcas">
        <h2>TRABALHAMOS COM DIVERSAS<br />MARCAS DO MERCADO!</h2>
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
            <span className="avaliacoes-label">AVALIAÇÕES</span>
            <h2>O QUE NOSSOS<br />CLIENTES DIZEM:</h2>
            <a
              href="https://www.google.com/search?q=Ferragem+Schneider+Uruguaiana#lrd=0x945344ccda867199:0xab4d8525fc3664ef,1,,,,"
              target="_blank"
              rel="noreferrer"
              className="sobre-hero-btn"
            >
              VER TODAS AVALIAÇÕES
            </a>
          </div>
          <div className="avaliacoes-cards">
            {avaliacoes.map((av, i) => (
              <div key={i} className={`avaliacao-card avaliacao-card-${i}`}>
                <span className="avaliacao-quote">&quot;</span>
                <p>&quot;{av.texto}&quot;</p>
                <strong>{av.nome}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contato */}
      <section className="sobre-contato">
        <h2>ENTRE EM CONTATO CONOSCO!</h2>
        <p>Tire suas dúvidas, solicite orçamentos ou receba suporte rápido e dedicado. Estamos prontos para ajudar você!</p>
        <div className="contato-cards">
          <div className="contato-card">
            <MapPin className="contato-icon" />
            <h4>ENDEREÇO:</h4>
            <p>Rua Cabo Luiz Quevedo, 4475, Uruguaiana-RS</p>
          </div>
          <div className="contato-card">
            <Phone className="contato-icon" />
            <h4>TELEFONE:</h4>
            <p>Tel: (55) 3411-5076<br />Cel: (55) 9 9966-8178</p>
          </div>
          <div className="contato-card">
            <Envelope className="contato-icon" />
            <h4>EMAIL:</h4>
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
