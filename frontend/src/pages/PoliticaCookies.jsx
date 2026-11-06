import { Link } from 'react-router-dom';
import LegalPage from '../components/LegalPage';

/**
 * Política de Cookies e Armazenamento Local.
 *
 * Levantamento feito sobre o código e sobre a resposta do servidor em
 * produção:
 *   - `document.cookie`: 0 ocorrências no frontend
 *   - nenhum cabeçalho Set-Cookie vindo do servidor
 *   - nenhum script de rastreamento (GA, GTM, Pixel, Hotjar...). O único
 *     de estatística é o Cloudflare Web Analytics, injetado pela Cloudflare
 *     (configuração automática, liberado na CSP do server.js): segundo a
 *     documentação dela, não usa cookies nem localStorage e não registra a
 *     query string da URL.
 *   - localStorage: `token`, `user`, `cart_guest`, `cart_<id>`,
 *     `cart_pending_<id>`, `frete_cep`, `vistos` e `tema`
 *   - sessionStorage: `login_destino` (so durante o login social)
 *
 * Por isso NÃO existe banner de consentimento: os itens usados são
 * estritamente necessários e não dependem de consentimento prévio. Se um dia
 * entrar ferramenta que grave no navegador ou rastreie entre sites (analytics
 * com cookie, pixel de anúncio), este documento e a ausência do banner
 * precisam ser revistos.
 */

const SECOES = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'cookies', label: 'Usamos cookies?' },
  { id: 'o-que-guardamos', label: 'O que guardamos' },
  { id: 'terceiros', label: 'Conteúdo de terceiros' },
  { id: 'gerenciar', label: 'Como apagar' },
];

export default function PoliticaCookies() {
  return (
    <LegalPage
      eyebrow="Cookies"
      title="Política de Cookies e Armazenamento Local"
      updatedAt="22 de outubro de 2026"
      sections={SECOES}
    >
      <section id="resumo">
        <h2>Resumo</h2>
        <div className="legal-callout">
          <p>
            <strong>Esta loja não usa cookies e não rastreia você entre sites.</strong>{' '}
            Não há Google Analytics, pixel do Facebook nem qualquer ferramenta
            de publicidade ou perfilamento. Contamos as visitas com o
            Cloudflare Web Analytics, que não grava nada no seu navegador.
          </p>
          <p>
            Guardamos poucos itens no armazenamento local do seu navegador,
            todos ligados a funções que você usa na loja — e nenhum deles nos
            permite acompanhar você em outros sites.
          </p>
        </div>
        <p>
          É por isso que você não encontra aqui aquele aviso de cookies: não há
          rastreamento de pessoas (a contagem de visitas não grava nada no
          navegador nem identifica quem visita), e o único item que não é indispensável — a lista de
          produtos vistos — nunca sai do seu navegador e se apaga com um
          clique. Preferimos não exibir um banner que não corresponderia ao
          que realmente fazemos.
        </p>
      </section>

      <section id="cookies">
        <h2>Usamos cookies?</h2>
        <p>
          Não. Cookies são pequenos arquivos que um site grava no navegador e
          reenvia ao servidor a cada requisição — é o mecanismo que costuma
          sustentar o rastreamento entre sites. Nossa loja não grava nenhum.
        </p>
        <p>
          No lugar deles usamos o <strong>armazenamento local</strong>{' '}
          (<em>localStorage</em>), que tem uma diferença importante: ele{' '}
          <strong>não é enviado automaticamente</strong> ao servidor a cada
          acesso e fica restrito a este domínio. Nenhum outro site consegue
          lê-lo.
        </p>
      </section>

      <section id="o-que-guardamos">
        <h2>O que guardamos</h2>
        <div className="legal-table-wrap" tabIndex={0} role="region" aria-label="Tabela — no celular, deslize para o lado para ver todas as colunas">
          <table className="legal-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Para quê</th>
                <th>Até quando</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>token</code></td>
                <td>Mantém você conectado, sem precisar digitar a senha a cada página. Expira em 2 horas e é invalidado quando você troca a senha.</td>
                <td>Até você sair da conta</td>
              </tr>
              <tr>
                <td><code>cart_guest</code></td>
                <td>Carrinho de quem ainda não entrou na conta. Ao entrar, os itens passam para a conta e este item é apagado.</td>
                <td>Até entrar na conta, esvaziar o carrinho ou finalizar a compra</td>
              </tr>
              <tr>
                <td><code>cart_&lt;id&gt;</code></td>
                <td>Cópia do carrinho da sua conta, para a página abrir sem esperar o servidor.</td>
                <td>Até esvaziar o carrinho ou finalizar a compra</td>
              </tr>
              <tr>
                <td><code>cart_pending_&lt;id&gt;</code></td>
                <td>Marca que uma alteração no carrinho ainda não chegou ao servidor (por exemplo, sem internet), para enviá-la na próxima visita.</td>
                <td>Até o servidor confirmar a alteração</td>
              </tr>
              <tr>
                <td><code>frete_cep</code></td>
                <td>O último CEP que você usou para calcular a entrega, para não precisar digitá-lo de novo. Só é gravado quando você calcula.</td>
                <td>Até você limpar os dados do site</td>
              </tr>
              <tr>
                <td><code>vistos</code></td>
                <td>Os números dos últimos 12 produtos que você abriu neste aparelho, para a seção “Vistos por você”. Não sai do seu navegador: preço e foto são buscados na hora.</td>
                <td>Até você clicar em “Limpar” na seção ou limpar os dados do site</td>
              </tr>
              <tr>
                <td><code>tema</code></td>
                <td>Se você escolheu o tema claro ou o escuro no botão do cabeçalho. Sem escolha, o site segue o do seu aparelho e nada é gravado.</td>
                <td>Até você limpar os dados do site</td>
              </tr>
              <tr>
                <td><code>login_destino</code> <small>(sessão)</small></td>
                <td>Durante o login com Google ou Facebook, lembra a página de onde você saiu (por exemplo, o checkout) para voltar a ela.</td>
                <td>Até o login terminar ou a aba ser fechada</td>
              </tr>
              <tr>
                <td><code>rolagem:&lt;endereço&gt;</code> <small>(sessão)</small></td>
                <td>Na lista de produtos, a posição em que você estava, para o “voltar” do navegador devolver você ao mesmo ponto.</td>
                <td>Até a aba ser fechada</td>
              </tr>
              <tr>
                <td>Cache do site <small>(service worker)</small></td>
                <td>Arquivos do próprio site (código e estilos) e a página “Sem conexão”, para abrir mais rápido e avisar quando a internet cair. Não guarda nenhum dado seu.</td>
                <td>Até a próxima versão do site ou você limpar os dados do site</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Servem a funções da loja — manter a sessão, montar o pedido, lembrar
          o CEP e o tema, mostrar o que você viu — e nenhum é usado para
          publicidade ou perfilamento. Nenhum é enviado a terceiros.
        </p>
      </section>

      <section id="terceiros">
        <h2>Conteúdo de terceiros</h2>
        <p>
          Algumas partes da loja carregam recursos de outros serviços. Eles
          podem registrar o acesso conforme as próprias políticas:
        </p>
        <ul>
          <li>
            <strong>Mercado Pago</strong> — ao pagar, você interage com o
            ambiente deles, que possui cookies e políticas próprias.
          </li>
          <li>
            <strong>Google e Meta</strong> — apenas se você escolher entrar com
            Google ou Facebook. A autenticação acontece no site do provedor.
          </li>
          <li>
            <strong>Cloudinary</strong> — entrega as imagens dos produtos.
          </li>
          <li>
            <strong>Cloudflare Web Analytics</strong> — conta as visitas e mede
            a velocidade das páginas: página visitada (sem os parâmetros da
            URL), site de origem, navegador, sistema, tipo de aparelho, país e
            tempos de carregamento. Não usa cookies nem armazenamento no
            navegador e não acompanha você em outros sites.
          </li>
        </ul>
        <p>
          Nenhum deles recebe de nós dados para publicidade, e nenhum é
          carregado para rastrear seu comportamento.
        </p>
      </section>

      <section id="gerenciar">
        <h2>Como apagar</h2>
        <p>Você controla esses dados a qualquer momento:</p>
        <ul>
          <li>
            <strong>Sair da conta</strong> remove <code>token</code> e{' '}
            <code>user</code> imediatamente, e invalida a sessão também no
            servidor.
          </li>
          <li>
            <strong>Esvaziar o carrinho</strong> apaga os itens do carrinho,
            neste aparelho e na sua conta.
          </li>
          <li>
            <strong>Limpar</strong>, na seção “Vistos por você” da página de
            um produto, apaga a lista de produtos vistos.
          </li>
          <li>
            <strong>Limpar os dados do site</strong> pelo navegador remove
            tudo de uma vez. No Chrome e no Edge: Configurações → Privacidade e
            segurança → Cookies e dados de sites. No Firefox: Configurações →
            Privacidade e Segurança → Cookies e dados de sites.
          </li>
        </ul>
        <p>
          Apagar esses itens não exclui sua conta nem seu histórico de pedidos —
          apenas encerra a sessão neste aparelho. Para excluir dados da conta,
          veja a{' '}
          <Link to="/politica-de-privacidade">Política de Privacidade</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
