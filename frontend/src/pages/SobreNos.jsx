import './SobreNos.css';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { formatarTelefone, numeroWhatsapp, whatsappLink } from '../utils/whatsapp';
import useDocumentTitle from '../utils/useDocumentTitle';

export default function SobreNos() {
  const { settings } = useStoreSettings();
  useDocumentTitle('Sobre a loja');
  const whatsapp = whatsappLink(settings);
  // Contato do cadastro da loja (Configurações), o mesmo do rodapé. Antes
  // a página tinha telefone e e-mail escritos à mão, diferentes do cadastro.
  const instagram = (settings.store_instagram || 'ferragemschneider').replace('@', '');
  const facebook = settings.store_facebook || 'ferragemschneider';

  // Logos recortadas e reduzidas a 160px de altura (o dobro do exibido), em
  // WebP: eram PNGs de 1080×1080, 2,1 MB. `largura` vai no <img> para a
  // grade não pular enquanto as imagens chegam.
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
            <img src="/loja/loja-equipe.webp" alt="Equipe da Ferragem Schneider em frente à loja" width="700" height="1244" loading="lazy" decoding="async" />
          </div>
          <div className="sobre-imagem-bottom">
            <img src="/loja/loja-fachada.webp" alt="Fachada da loja" width="800" height="1067" loading="lazy" decoding="async" />
          </div>
        </div>
      </section>

      {/* Marcas */}
      <section className="sobre-marcas">
        <h2>Marcas que vendemos</h2>
        {/* Grade parada, não faixa rolando em laço: dá para ler cada marca no
            próprio ritmo, e o movimento contínuo era enfeite de template. */}
        <ul className="marcas-grade">
          {marcas.map((m) => (
            <li key={m.nome}>
              <img src={m.logo} alt={m.nome} width={m.largura} height="160" loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
      </section>

      {/* Contato. Os depoimentos que ficavam aqui estavam escritos no código,
          sem como conferir; quem quiser ler avaliações vai direto ao Google. */}
      <section className="sobre-contato" aria-labelledby="sobre-contato-titulo">
        <h2 id="sobre-contato-titulo">Fale com a loja</h2>
        <p>Dúvida sobre um produto, orçamento para obra ou andamento de pedido: chame no WhatsApp ou ligue.</p>
        <dl className="contato-lista">
          <div>
            <dt>Endereço</dt>
            <dd>
              {settings.store_address || 'Rua Cabo Luís Quevedo, 4475, Uruguaiana — RS'}
              {' · '}
              <a href="https://maps.app.goo.gl/TJdA3ykbUNfq1rKN6" target="_blank" rel="noreferrer">Como chegar</a>
            </dd>
          </div>
          {settings.store_phone && (
            <div>
              <dt>Telefone</dt>
              <dd><a href={`tel:+${numeroWhatsapp(settings.store_phone)}`}>{settings.store_phone}</a></dd>
            </div>
          )}
          <div>
            <dt>WhatsApp</dt>
            <dd><a href={whatsapp} target="_blank" rel="noreferrer">{formatarTelefone(settings.store_whatsapp)}</a></dd>
          </div>
          {settings.store_email && (
            <div>
              <dt>E-mail</dt>
              <dd><a href={`mailto:${settings.store_email}`}>{settings.store_email}</a></dd>
            </div>
          )}
          <div>
            <dt>Redes</dt>
            <dd>
              <a href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noreferrer">Instagram</a>
              {' · '}
              <a href={`https://www.facebook.com/${facebook}`} target="_blank" rel="noreferrer">Facebook</a>
              {' · '}
              <a
                href="https://www.google.com/search?q=Ferragem+Schneider+Uruguaiana#lrd=0x945344ccda867199:0xab4d8525fc3664ef,1,,,,"
                target="_blank"
                rel="noreferrer"
              >
                Avaliações no Google
              </a>
            </dd>
          </div>
        </dl>
      </section>

    </div>
  );
}
