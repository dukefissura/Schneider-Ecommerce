import React from 'react';
import { Link } from 'react-router-dom';
import LegalPage from '../components/LegalPage';

/**
 * Termos de Uso.
 *
 * Escrito sobre o funcionamento real da loja: cadastro com verificação de
 * e-mail, pedidos com preço e frete calculados no servidor, pagamento via
 * Mercado Pago (PIX e cartão), cancelamento apenas de pedidos pendentes e
 * avaliações restritas a quem tem conta.
 *
 * Prazos de entrega e política comercial de troca estão em
 * docs/PENDENCIAS_LEGAIS.md — dependem de decisão do negócio. O prazo de
 * 7 dias de arrependimento citado aqui é o do art. 49 do CDC, que é lei.
 */

const SECOES = [
  { id: 'aceitacao', label: 'Aceitação' },
  { id: 'conta', label: 'Sua conta' },
  { id: 'produtos', label: 'Produtos e preços' },
  { id: 'pedidos', label: 'Pedidos e pagamento' },
  { id: 'entrega', label: 'Entrega e retirada' },
  { id: 'arrependimento', label: 'Arrependimento e troca' },
  { id: 'cancelamento', label: 'Cancelamento' },
  { id: 'avaliacoes', label: 'Avaliações' },
  { id: 'uso-proibido', label: 'Uso proibido' },
  { id: 'propriedade', label: 'Propriedade intelectual' },
  { id: 'responsabilidade', label: 'Responsabilidade' },
  { id: 'foro', label: 'Lei aplicável' },
];

export default function TermosDeUso() {
  return (
    <LegalPage
      eyebrow="Termos"
      title="Termos de Uso"
      updatedAt="28 de julho de 2026"
      sections={SECOES}
    >
      <section id="aceitacao">
        <h2>Aceitação</h2>
        <p>
          Estes termos regem o uso da loja online da Ferragem Schneider. Ao
          navegar, criar conta ou comprar, você concorda com eles. Se não
          concordar, não utilize a loja.
        </p>
        <p>
          O tratamento dos seus dados está descrito na{' '}
          <Link to="/politica-de-privacidade">Política de Privacidade</Link>,
          que faz parte destes termos.
        </p>
      </section>

      <section id="conta">
        <h2>Sua conta</h2>
        <ul>
          <li>É necessário ter <strong>18 anos ou mais</strong> para comprar.</li>
          <li>Os dados informados devem ser verdadeiros e mantidos atualizados.</li>
          <li>
            O cadastro exige <strong>confirmação do e-mail</strong>. Sem ela,
            o acesso não é liberado.
          </li>
          <li>
            A senha é pessoal. Você responde pelo que acontece na sua conta;
            se suspeitar de acesso indevido, troque a senha — isso encerra as
            sessões em todos os aparelhos.
          </li>
          <li>
            Contas com dados falsos ou usadas de forma abusiva podem ser
            suspensas.
          </li>
        </ul>
      </section>

      <section id="produtos">
        <h2>Produtos e preços</h2>
        <ul>
          <li>
            Fotos são ilustrativas. Podem existir variações de cor e acabamento
            entre a imagem e o produto físico.
          </li>
          <li>
            Preços e estoque podem mudar sem aviso. Vale o valor exibido no
            momento em que o pedido é concluído.
          </li>
          <li>
            O desconto para pagamento via PIX é aplicado automaticamente e
            aparece destacado na página do produto e no resumo do pedido.
          </li>
          <li>
            Parcelamento, quando disponível, segue as condições exibidas no
            checkout e as regras do meio de pagamento.
          </li>
        </ul>
        <div className="legal-callout">
          <p>
            Erros evidentes de preço — como um valor incompatível com o produto
            por falha de digitação ou de sistema — não obrigam a loja à venda.
            Nesse caso o pedido é cancelado e o valor pago,{' '}
            <strong>integralmente devolvido</strong>.
          </p>
        </div>
      </section>

      <section id="pedidos">
        <h2>Pedidos e pagamento</h2>
        <p>
          O pedido é uma proposta de compra. A venda se conclui com a{' '}
          <strong>confirmação do pagamento</strong> e a disponibilidade do
          item em estoque.
        </p>
        <ul>
          <li>
            Os valores de produtos e de frete são calculados no servidor, a
            partir do catálogo e da opção de entrega escolhida.
          </li>
          <li>
            Os pagamentos são processados pelo <strong>Mercado Pago</strong>.
            Dados do cartão são informados no ambiente dele e não trafegam
            pelos nossos servidores.
          </li>
          <li>
            Pedidos com pagamento não confirmado permanecem pendentes e podem
            ser cancelados automaticamente.
          </li>
          <li>
            O estoque é reservado quando o pedido é criado e devolvido ao
            catálogo em caso de cancelamento.
          </li>
        </ul>
      </section>

      <section id="entrega">
        <h2>Entrega e retirada</h2>
        <ul>
          <li>
            O prazo e o valor do frete aparecem no checkout, conforme o método
            escolhido e o destino.
          </li>
          <li>
            Prazos começam a contar da <strong>confirmação do pagamento</strong>,
            não da data do pedido.
          </li>
          <li>
            É responsabilidade do cliente informar o endereço corretamente.
            Reenvios por endereço incorreto podem gerar novo frete.
          </li>
          <li>
            Na opção de <strong>retirada na loja</strong>, não há cobrança de
            frete e a retirada ocorre no endereço informado ao final desta
            página.
          </li>
          <li>
            Havendo código de rastreio, ele fica disponível na página do pedido.
          </li>
        </ul>
      </section>

      <section id="arrependimento">
        <h2>Arrependimento e troca</h2>
        <div className="legal-callout">
          <p>
            <strong>Direito de arrependimento (art. 49 do CDC).</strong> Em
            compras online você pode desistir em até{' '}
            <strong>7 dias corridos</strong> contados do recebimento, sem
            precisar justificar, com devolução integral do valor pago,
            inclusive o frete.
          </p>
        </div>
        <p>
          O produto deve ser devolvido em condições de revenda, com todos os
          acessórios e a embalagem original. Para exercer o direito, entre em
          contato pelos canais no fim desta página.
        </p>
        <h3>Produto com defeito</h3>
        <p>
          Em caso de vício ou defeito, aplicam-se os arts. 18 e 26 do CDC:{' '}
          <strong>30 dias</strong> para produtos não duráveis e{' '}
          <strong>90 dias</strong> para duráveis, contados do recebimento.
          Havendo garantia do fabricante, ela é somada a esse prazo.
        </p>
      </section>

      <section id="cancelamento">
        <h2>Cancelamento</h2>
        <ul>
          <li>
            Você pode cancelar pela loja enquanto o pedido estiver{' '}
            <strong>pendente</strong>. Depois de iniciada a separação, o
            cancelamento passa a depender de contato com o atendimento.
          </li>
          <li>
            Cancelamentos devolvem os itens ao estoque e liberam novamente o
            cupom eventualmente utilizado.
          </li>
          <li>
            O estorno segue o prazo do meio de pagamento: para PIX costuma ser
            mais rápido; para cartão, depende da administradora e pode levar
            até duas faturas.
          </li>
          <li>
            A loja pode cancelar pedidos por falta de estoque, suspeita de
            fraude ou erro evidente de preço, sempre com devolução integral.
          </li>
        </ul>
      </section>

      <section id="avaliacoes">
        <h2>Avaliações</h2>
        <ul>
          <li>Somente clientes cadastrados podem avaliar, uma vez por produto.</li>
          <li>
            Avaliações de quem comprou o produto recebem o selo de{' '}
            <strong>compra verificada</strong>.
          </li>
          <li>
            O conteúdo é público e exibido junto ao seu nome. Ao publicar, você
            autoriza essa exibição.
          </li>
          <li>
            Removemos avaliações com ofensas, discurso de ódio, dados pessoais
            de terceiros, propaganda ou conteúdo alheio ao produto.
          </li>
        </ul>
      </section>

      <section id="uso-proibido">
        <h2>Uso proibido</h2>
        <p>Ao usar a loja, você se compromete a não:</p>
        <ul>
          <li>Tentar acessar contas, dados ou áreas administrativas de terceiros.</li>
          <li>Explorar falhas, burlar limites de requisição ou manipular preços, cupons e fretes.</li>
          <li>Usar robôs ou raspagem automatizada para extrair conteúdo do site.</li>
          <li>Publicar conteúdo ilegal, ofensivo ou que viole direitos de terceiros.</li>
          <li>Realizar compras fraudulentas ou com meios de pagamento de terceiros sem autorização.</li>
        </ul>
        <p>
          O descumprimento pode levar à suspensão da conta e, conforme o caso,
          às medidas legais cabíveis.
        </p>
      </section>

      <section id="propriedade">
        <h2>Propriedade intelectual</h2>
        <p>
          A marca, o logotipo, os textos, o layout e as imagens próprias da
          loja pertencem à Ferragem Schneider ou aos respectivos titulares. É
          vedada a reprodução sem autorização. Marcas de fabricantes exibidas
          no catálogo pertencem aos seus donos e aparecem apenas para
          identificar os produtos.
        </p>
      </section>

      <section id="responsabilidade">
        <h2>Responsabilidade</h2>
        <ul>
          <li>
            Buscamos manter a loja disponível, mas pode haver interrupções por
            manutenção ou por falhas de terceiros — hospedagem, meio de
            pagamento ou transporte.
          </li>
          <li>
            Não respondemos por danos decorrentes do uso incorreto dos produtos
            ou do descumprimento das instruções do fabricante.
          </li>
          <li>
            Materiais de construção e ferramentas exigem uso adequado e
            equipamentos de proteção. Siga sempre as orientações do fabricante.
          </li>
          <li>
            Nada aqui afasta os direitos assegurados pelo Código de Defesa do
            Consumidor.
          </li>
        </ul>
      </section>

      <section id="foro">
        <h2>Lei aplicável</h2>
        <p>
          Estes termos são regidos pelas leis brasileiras, em especial o Código
          de Defesa do Consumidor (Lei nº 8.078/1990), o Marco Civil da
          Internet (Lei nº 12.965/2014) e a LGPD (Lei nº 13.709/2018).
        </p>
        <p>
          Fica eleito o foro do domicílio do consumidor para dirimir
          controvérsias, conforme o art. 101, I, do CDC.
        </p>
        <p>
          Podemos alterar estes termos; a data no topo indica a última revisão.
          Alterações relevantes serão comunicadas na loja.
        </p>
      </section>
    </LegalPage>
  );
}
