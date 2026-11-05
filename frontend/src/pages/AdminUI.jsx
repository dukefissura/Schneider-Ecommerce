import { useState } from 'react';
import { Package, ShoppingCart, Trash } from '@phosphor-icons/react';
import AdminLayout from '../components/AdminLayout';
import {
  Accordion, Badge, Breadcrumb, Button, Checkbox, EmptyState, Input, Modal, Drawer, Pagination,
  Price, QuantityStepper, RadioGroup, Rating, Select, Skeleton, SkeletonCard, Spinner, Tabs, Tag, Textarea,
  Tooltip, confirmar, toast,
} from '../components/ui';
import ConfirmHost from '../components/ui/ConfirmHost';
import './AdminUI.css';

/* Vitrine viva dos componentes base.

   Substitui o DESIGN_SYSTEM.css, que documentava um sistema que o codigo nao
   usava. Aqui so aparece o que existe de verdade: se um componente mudar, a
   vitrine muda junto. Rota admin-only porque nao e conteudo da loja. */

const CORES = [
  ['--primary', 'Marca'], ['--primary-text', 'Texto laranja'], ['--on-primary', 'Texto sobre laranja'],
  ['--text-primary', 'Texto'], ['--text-secondary', 'Texto secundário'], ['--text-tertiary', 'Texto terciário'],
  ['--bg-secondary', 'Fundo secundário'], ['--border', 'Borda'],
  ['--success', 'Sucesso'], ['--danger', 'Erro'], ['--warning', 'Aviso'], ['--info', 'Informação'],
];

const produtoExemplo = {
  id: 0, name: 'Torneira Gourmet Monocomando', price: '389.00', compareAtPrice: '449.00',
  pixDiscountPercent: null, maxInstallments: 6, installmentFeePercent: 0,
};

function Secao({ titulo, children }) {
  return (
    <section className="admin-ui-section">
      <h2>{titulo}</h2>
      <div className="admin-ui-row">{children}</div>
    </section>
  );
}

export default function AdminUI() {
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [qtd, setQtd] = useState(2);
  const [entrega, setEntrega] = useState('retirada');
  const [pagina, setPagina] = useState(3);
  const [cep, setCep] = useState('');

  return (
    <AdminLayout title="Componentes da loja">
      <div className="admin-ui">
        <p className="admin-ui-lead">
          Peças base em <code>frontend/src/components/ui</code>. Use-as em vez de recriar botão,
          campo ou modal na tela.
        </p>

        <Secao titulo="Cores (tokens do :root)">
          {CORES.map(([token, nome]) => (
            <figure key={token} className="admin-ui-swatch">
              <span style={{ background: `var(${token})` }} />
              <figcaption><strong>{nome}</strong><code>{token}</code></figcaption>
            </figure>
          ))}
        </Secao>

        <Secao titulo="Botões">
          <Button>Primário</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Fantasma</Button>
          <Button variant="danger" iconLeft={<Trash />}>Excluir</Button>
          <Button variant="link">Link</Button>
          <Button loading>Salvando</Button>
          <Button disabled>Desabilitado</Button>
          <Button size="sm">Pequeno</Button>
          <Button size="lg" iconLeft={<ShoppingCart />}>Adicionar ao carrinho</Button>
        </Secao>

        <Secao titulo="Campos">
          <div className="admin-ui-form">
            <Input label="Nome completo" autoComplete="name" hint="Como aparece no documento." />
            <Input label="CEP" mask="cep" value={cep} onChange={(e) => setCep(e.target.value)} />
            <Input label="E-mail" type="email" error="Informe um e-mail válido, como nome@exemplo.com." defaultValue="nome@" />
            <Select label="Estado" placeholder="Selecione" options={[{ value: 'RS', label: 'Rio Grande do Sul' }, { value: 'SC', label: 'Santa Catarina' }]} />
            <Textarea label="Observação" optional />
            <Checkbox label="Quero receber avisos do pedido por WhatsApp" />
            <RadioGroup legend="Entrega" name="ui-entrega" value={entrega} onChange={setEntrega}
              options={[{ value: 'retirada', label: 'Retirar na loja', hint: 'Grátis' }, { value: 'entrega', label: 'Receber em casa' }]} />
          </div>
        </Secao>

        <Secao titulo="Preço, quantidade e avaliação">
          <Price product={produtoExemplo} size="lg" />
          <QuantityStepper value={qtd} max={5} onChange={setQtd} />
          <Rating value={4.5} count={12} />
        </Secao>

        <Secao titulo="Selos e etiquetas">
          <Badge>Neutro</Badge>
          <Badge tone="primary">Novo</Badge>
          <Badge tone="success">Pago</Badge>
          <Badge tone="warning">Aguardando</Badge>
          <Badge tone="danger">Esgotado</Badge>
          <Badge tone="info">Enviado</Badge>
          <Tag onRemove={() => toast.info('Filtro removido')}>Até R$ 100</Tag>
        </Secao>

        <Secao titulo="Avisos, confirmação e janelas">
          <Button variant="secondary" onClick={() => toast.success('Produto adicionado ao carrinho', { action: { label: 'Ver carrinho', onClick: () => {} } })}>Aviso de sucesso</Button>
          <Button variant="secondary" onClick={() => toast.error('Não foi possível salvar. Tente de novo.')}>Aviso de erro</Button>
          <Button variant="secondary" onClick={async () => {
            const ok = await confirmar({ title: 'Excluir o produto “Torneira X”?', message: 'Não dá para desfazer.', confirmLabel: 'Excluir', danger: true });
            toast.info(ok ? 'Confirmado' : 'Cancelado');
          }}>Confirmação</Button>
          <Button variant="secondary" onClick={() => setModal(true)}>Modal</Button>
          <Button variant="secondary" onClick={() => setDrawer(true)}>Painel lateral</Button>
          <Tooltip content="Dica que aparece no foco e no mouse"><Button variant="ghost">Com dica</Button></Tooltip>
        </Secao>

        <Secao titulo="Navegação">
          <Breadcrumb items={[{ label: 'Início', to: '/' }, { label: 'Hidráulica', to: '/products?categoryId=2' }, { label: 'Torneira Gourmet' }]} />
          <Pagination page={pagina} totalPages={9} onChange={setPagina} />
        </Secao>

        <Secao titulo="Abas e seções">
          <div className="admin-ui-wide">
            <Tabs label="Exemplo" tabs={[
              { id: 'a', label: 'Descrição', content: <p>Conteúdo da primeira aba.</p> },
              { id: 'b', label: 'Especificações', content: <p>Conteúdo da segunda aba.</p> },
            ]} />
            <Accordion title="Garantia e troca">Até 7 dias para arrependimento em compras online (CDC, art. 49).</Accordion>
          </div>
        </Secao>

        <Secao titulo="Carregando e vazio">
          <Spinner />
          <div className="admin-ui-skeleton"><SkeletonCard /></div>
          <div className="admin-ui-skeleton"><Skeleton width="80%" /><Skeleton width="50%" /></div>
          <div className="admin-ui-wide">
            <EmptyState icon={<Package />} title="Nenhum pedido ainda" action={<Button>Ver produtos</Button>}>
              Quando você comprar, os pedidos aparecem aqui.
            </EmptyState>
          </div>
        </Secao>

        <Modal open={modal} onClose={() => setModal(false)} title="Janela de exemplo"
          footer={<><Button variant="secondary" onClick={() => setModal(false)}>Fechar</Button><Button onClick={() => setModal(false)}>Salvar</Button></>}>
          <p>Tab fica preso aqui dentro; Esc fecha e o foco volta ao botão que abriu.</p>
        </Modal>
        <Drawer open={drawer} onClose={() => setDrawer(false)} title="Filtros">
          <p>Painel lateral para filtros e carrinho rápido.</p>
        </Drawer>
        <ConfirmHost />
      </div>
    </AdminLayout>
  );
}
