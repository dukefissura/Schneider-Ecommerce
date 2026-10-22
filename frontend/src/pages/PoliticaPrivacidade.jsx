import { Link } from 'react-router-dom';
import LegalPage from '../components/LegalPage';

/**
 * Política de Privacidade — LGPD (Lei 13.709/2018).
 *
 * O conteúdo descreve o tratamento que o sistema REALMENTE faz, levantado a
 * partir do código: campos dos modelos User/Address/Order/Review/Notification,
 * integrações do backend (Mercado Pago, Resend, Google, Meta, Cloudinary,
 * ViaCEP via CepService) e
 * armazenamento do navegador (ver PoliticaCookies) e carrinho salvo na conta
 * (tabela cart_items: so produto e quantidade).
 *
 * Pontos que dependem de decisão do negócio estão listados em
 * docs/PENDENCIAS_LEGAIS.md — não invente valores aqui.
 */

const SECOES = [
  { id: 'quem-somos', label: 'Quem trata seus dados' },
  { id: 'dados', label: 'Dados que coletamos' },
  { id: 'finalidades', label: 'Para que usamos' },
  { id: 'bases-legais', label: 'Bases legais' },
  { id: 'compartilhamento', label: 'Com quem compartilhamos' },
  { id: 'armazenamento', label: 'Armazenamento no navegador' },
  { id: 'retencao', label: 'Por quanto tempo guardamos' },
  { id: 'direitos', label: 'Seus direitos' },
  { id: 'seguranca', label: 'Segurança' },
  { id: 'menores', label: 'Crianças e adolescentes' },
  { id: 'alteracoes', label: 'Alterações' },
];

export default function PoliticaPrivacidade() {
  return (
    <LegalPage
      eyebrow="Privacidade"
      title="Política de Privacidade"
      updatedAt="22 de outubro de 2026"
      sections={SECOES}
    >
      <section id="quem-somos">
        <h2>Quem trata seus dados</h2>
        <p>
          Esta política explica como a loja online da Ferragem Schneider coleta,
          usa, compartilha e protege seus dados pessoais, em conformidade com a{' '}
          <strong>Lei Geral de Proteção de Dados (Lei nº 13.709/2018)</strong>.
        </p>
        <p>
          Somos o <strong>controlador</strong> dos dados: decidimos quais
          informações são coletadas e para quê. Os dados de contato da empresa
          estão no final desta página.
        </p>
      </section>

      <section id="dados">
        <h2>Dados que coletamos</h2>
        <p>
          Coletamos apenas o necessário para você comprar e acompanhar seus
          pedidos. Nada é comprado de terceiros nem coletado sem que você
          informe.
        </p>

        <div className="legal-table-wrap" tabIndex={0} role="region" aria-label="Tabela — no celular, deslize para o lado para ver todas as colunas">
          <table className="legal-table">
            <thead>
              <tr>
                <th>Quando</th>
                <th>Dados</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Ao criar sua conta</td>
                <td>Nome, e-mail, senha (guardada criptografada), telefone e CPF quando informados</td>
              </tr>
              <tr>
                <td>Ao entrar com Google ou Facebook</td>
                <td>Nome e e-mail da conta usada. Não recebemos sua senha nem publicamos nada em seu nome</td>
              </tr>
              <tr>
                <td>Ao cadastrar um endereço</td>
                <td>Nome do destinatário, telefone, CEP, rua, número, complemento, bairro, cidade e estado</td>
              </tr>
              <tr>
                <td>Ao montar o carrinho com a conta aberta</td>
                <td>Produtos e quantidades, guardados na sua conta para o carrinho aparecer em outros aparelhos</td>
              </tr>
              <tr>
                <td>Ao calcular a entrega</td>
                <td>O CEP informado, usado só para a cotação. Não fica salvo em nosso servidor; o navegador o lembra para a próxima vez</td>
              </tr>
              <tr>
                <td>Ao fazer um pedido</td>
                <td>Itens, valores, forma de pagamento, endereço de entrega, código de rastreio e situação do pedido</td>
              </tr>
              <tr>
                <td>Ao pagar</td>
                <td>Nome, e-mail e CPF são enviados ao Mercado Pago. <strong>Dados de cartão não passam por nós nem são armazenados em nossos servidores</strong></td>
              </tr>
              <tr>
                <td>Ao pedir “Avise-me quando chegar”</td>
                <td>O e-mail informado e o produto, usados só para mandar um aviso quando o produto voltar ao estoque</td>
              </tr>
              <tr>
                <td>Ao avaliar um produto</td>
                <td>Nota, título e comentário, exibidos publicamente junto ao seu nome</td>
              </tr>
              <tr>
                <td>Ao navegar</td>
                <td>Registros técnicos de acesso (endereço IP e data/hora), gerados automaticamente pelo servidor; e estatísticas de visita do Cloudflare Web Analytics: página visitada (sem os parâmetros da URL), site de origem, navegador, sistema, tipo de aparelho, país e tempos de carregamento — sem cookies e sem identificar você</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="legal-callout">
          <p>
            <strong>Não fazemos rastreamento publicitário.</strong> A loja não
            utiliza Google Analytics, pixel do Facebook nem qualquer ferramenta
            de perfilamento ou publicidade comportamental. Para contar visitas
            e medir a velocidade das páginas usamos o Cloudflare Web Analytics,
            que não grava cookies nem nada no seu navegador e não acompanha
            você em outros sites.
          </p>
        </div>
      </section>

      <section id="finalidades">
        <h2>Para que usamos</h2>
        <ul>
          <li><strong>Criar e manter sua conta</strong>, permitindo login e acesso ao histórico de pedidos.</li>
          <li><strong>Processar pedidos e pagamentos</strong>, calcular frete e emitir a cobrança.</li>
          <li><strong>Comunicar o andamento</strong> por e-mail: confirmação de pedido, envio, entrega e cancelamento.</li>
          <li><strong>Verificar seu e-mail</strong> no cadastro e permitir a recuperação de senha.</li>
          <li><strong>Avisar que um produto voltou</strong>, quando você pede o aviso na página de um produto esgotado — um e-mail só.</li>
          <li><strong>Exibir avaliações</strong> de produtos, identificando as compras verificadas.</li>
          <li><strong>Medir o uso do site</strong> em números agregados — quantas visitas, quais páginas, quanto tempo levam para carregar — para melhorar a loja.</li>
          <li><strong>Prevenir fraudes e abusos</strong>, por meio de limites de tentativas e registros de acesso.</li>
          <li><strong>Cumprir obrigações legais</strong>, como a guarda de registros fiscais e de acesso.</li>
        </ul>
        <p>
          Não usamos seus dados para publicidade direcionada e não os vendemos a
          ninguém.
        </p>
      </section>

      <section id="bases-legais">
        <h2>Bases legais</h2>
        <p>Cada uso se apoia em uma hipótese prevista no art. 7º da LGPD:</p>
        <div className="legal-table-wrap" tabIndex={0} role="region" aria-label="Tabela — no celular, deslize para o lado para ver todas as colunas">
          <table className="legal-table">
            <thead>
              <tr>
                <th>Uso</th>
                <th>Base legal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Conta, pedidos, pagamento e entrega</td>
                <td>Execução de contrato (art. 7º, V)</td>
              </tr>
              <tr>
                <td>E-mails sobre o andamento do pedido</td>
                <td>Execução de contrato (art. 7º, V)</td>
              </tr>
              <tr>
                <td>Guarda de nota fiscal e registros de acesso</td>
                <td>Cumprimento de obrigação legal (art. 7º, II)</td>
              </tr>
              <tr>
                <td>Prevenção a fraude e segurança da conta</td>
                <td>Legítimo interesse (art. 7º, IX)</td>
              </tr>
              <tr>
                <td>Estatísticas de visita (Cloudflare Web Analytics)</td>
                <td>Legítimo interesse (art. 7º, IX): números agregados, sem cookies e sem identificar quem visita</td>
              </tr>
              <tr>
                <td>Aviso de volta ao estoque</td>
                <td>Consentimento (art. 7º, I), dado ao pedir o aviso</td>
              </tr>
              <tr>
                <td>Avaliações públicas de produtos</td>
                <td>Consentimento (art. 7º, I), dado ao publicar</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="compartilhamento">
        <h2>Com quem compartilhamos</h2>
        <p>
          Compartilhamos o mínimo necessário, e somente com quem participa da
          operação da loja. Todos atuam como <strong>operadores</strong>,
          tratando os dados conforme nossas instruções.
        </p>
        <div className="legal-table-wrap" tabIndex={0} role="region" aria-label="Tabela — no celular, deslize para o lado para ver todas as colunas">
          <table className="legal-table">
            <thead>
              <tr>
                <th>Quem</th>
                <th>Para quê</th>
                <th>O que recebe</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Mercado Pago</td>
                <td>Processar pagamentos</td>
                <td>Nome, e-mail, CPF e valor do pedido</td>
              </tr>
              <tr>
                <td>Resend</td>
                <td>Enviar os e-mails da loja</td>
                <td>Nome e e-mail</td>
              </tr>
              <tr>
                <td>Google e Meta (Facebook)</td>
                <td>Login social, quando você escolhe essa opção</td>
                <td>A autenticação ocorre no provedor; recebemos nome e e-mail</td>
              </tr>
              <tr>
                <td>Cloudflare</td>
                <td>Entregar o site e contar as visitas (Web Analytics)</td>
                <td>O acesso ao site passa pela rede dela, com o endereço IP. As estatísticas de visita guardam página (sem os parâmetros da URL), site de origem, navegador, sistema, tipo de aparelho, país e tempos de carregamento, sem cookies</td>
              </tr>
              <tr>
                <td>Railway</td>
                <td>Hospedagem da aplicação e do banco de dados</td>
                <td>Infraestrutura onde os dados ficam armazenados</td>
              </tr>
              <tr>
                <td>Cloudinary</td>
                <td>Hospedagem das imagens dos produtos</td>
                <td>Não recebe dados pessoais de clientes</td>
              </tr>
              <tr>
                <td>ViaCEP</td>
                <td>Preencher rua, bairro e cidade a partir do CEP no checkout</td>
                <td>Só o CEP digitado. A consulta sai do nosso servidor: o ViaCEP não recebe seu nome, IP nem outro dado seu</td>
              </tr>
              <tr>
                <td>Transportadoras e Correios</td>
                <td>Entregar seu pedido</td>
                <td>Nome, endereço e telefone do destinatário</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Também podemos compartilhar dados com autoridades quando houver
          obrigação legal ou ordem judicial.
        </p>
        <h3>Transferência internacional</h3>
        <p>
          Alguns desses fornecedores mantêm servidores fora do Brasil. Nesses
          casos a transferência ocorre conforme os arts. 33 a 36 da LGPD, com
          base na execução do contrato com você e nas garantias contratuais
          oferecidas por cada fornecedor.
        </p>
      </section>

      <section id="armazenamento">
        <h2>Armazenamento no navegador</h2>
        <div className="legal-callout">
          <p>
            <strong>Esta loja não utiliza cookies.</strong> Usamos apenas o
            armazenamento local do navegador, e somente para funções da loja:
            manter você conectado, preservar o carrinho, lembrar o CEP da
            última cotação de entrega e mostrar os produtos que você viu
            (essa lista não sai do seu navegador).
          </p>
        </div>
        <p>
          Os detalhes de cada item guardado, e como apagá-los, estão na{' '}
          <Link to="/politica-de-cookies">Política de Cookies e Armazenamento Local</Link>.
        </p>
      </section>

      <section id="retencao">
        <h2>Por quanto tempo guardamos</h2>
        <ul>
          <li>
            <strong>Dados da conta:</strong> enquanto ela existir. Ao solicitar
            a exclusão, removemos os dados que não precisamos manter por lei.
          </li>
          <li>
            <strong>Pedidos e notas fiscais:</strong> pelo prazo exigido pela
            legislação fiscal e pelo Código de Defesa do Consumidor, mesmo após
            o encerramento da conta.
          </li>
          <li>
            <strong>Carrinho salvo na conta:</strong> até você esvaziá-lo,
            finalizar a compra ou excluir a conta.
          </li>
          <li>
            <strong>Registros de acesso:</strong> por 6 meses, conforme o art.
            15 do Marco Civil da Internet (Lei nº 12.965/2014).
          </li>
          <li>
            <strong>Pedido de aviso de estoque:</strong> apagado quando o aviso
            é enviado, quando você o cancela ou, se o produto não voltar, depois
            de 6 meses. Também é apagado se você excluir sua conta.
          </li>
          <li>
            <strong>Avaliações publicadas:</strong> permanecem visíveis
            enquanto o produto estiver no catálogo, salvo pedido de remoção.
          </li>
        </ul>
      </section>

      <section id="direitos">
        <h2>Seus direitos</h2>
        <p>
          O art. 18 da LGPD garante a você, a qualquer momento e sem custo:
        </p>
        <ul>
          <li><strong>Confirmação e acesso</strong> — saber se tratamos seus dados e obter uma cópia.</li>
          <li><strong>Correção</strong> — atualizar dados incompletos ou desatualizados.</li>
          <li><strong>Anonimização, bloqueio ou eliminação</strong> — de dados desnecessários ou tratados fora da lei.</li>
          <li><strong>Portabilidade</strong> — receber seus dados em formato estruturado.</li>
          <li><strong>Eliminação</strong> — dos dados tratados com base em consentimento.</li>
          <li><strong>Informação</strong> — sobre com quem compartilhamos seus dados.</li>
          <li><strong>Revogação do consentimento</strong>, quando esta for a base legal.</li>
          <li><strong>Oposição</strong> a tratamentos feitos com base em legítimo interesse.</li>
        </ul>
        <p>
          Boa parte disso você resolve sozinho na área{' '}
          <Link to="/profile">Minha conta</Link>: alterar dados cadastrais,
          endereços e senha, consultar seus pedidos e excluir a conta (em
          “Senha e conta”). Para os demais pedidos,
          escreva para o e-mail no fim desta página. Respondemos em até{' '}
          <strong>15 dias</strong>.
        </p>
        <p>
          Você também pode apresentar reclamação à{' '}
          <a href="https://www.gov.br/anpd/pt-br" target="_blank" rel="noopener noreferrer">
            Autoridade Nacional de Proteção de Dados (ANPD)
          </a>.
        </p>
      </section>

      <section id="seguranca">
        <h2>Segurança</h2>
        <p>Entre as medidas adotadas:</p>
        <ul>
          <li>Tráfego criptografado por HTTPS em toda a loja.</li>
          <li>Senhas guardadas com <strong>hash bcrypt</strong> — nem nós conseguimos lê-las.</li>
          <li>Sessões com expiração automática e encerramento em todos os aparelhos quando a senha muda.</li>
          <li>Limite de tentativas de login e de recuperação de senha, contra ataques de força bruta.</li>
          <li>Acesso às informações administrativas restrito a contas autorizadas.</li>
          <li>Dados de cartão processados exclusivamente pelo Mercado Pago, sem passar pelos nossos servidores.</li>
        </ul>
        <p>
          Nenhum sistema é totalmente imune. Caso ocorra um incidente com risco
          relevante a você, comunicaremos você e a ANPD, conforme o art. 48 da
          LGPD.
        </p>
      </section>

      <section id="menores">
        <h2>Crianças e adolescentes</h2>
        <p>
          A loja é destinada a maiores de 18 anos. Não coletamos
          intencionalmente dados de menores. Se identificarmos um cadastro
          nessa condição sem autorização dos responsáveis, a conta será
          removida.
        </p>
      </section>

      <section id="alteracoes">
        <h2>Alterações</h2>
        <p>
          Esta política pode ser atualizada. A data no topo da página indica a
          última revisão. Mudanças relevantes serão comunicadas por e-mail ou
          por aviso na loja.
        </p>
      </section>
    </LegalPage>
  );
}
