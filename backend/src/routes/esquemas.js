/**
 * Formato do corpo de cada rota que recebe dados (middleware/validar.js).
 * Os limites seguem as colunas do banco e o que as telas enviam; as regras
 * de negócio (estoque, posse, senha forte, cupom válido) continuam nos
 * controllers.
 */
const { r } = require('../middleware/validar');

const itemDoCarrinho = r.objeto({
  productId: r.id({ obrigatorio: true }),
  quantity: r.inteiro({ obrigatorio: true, min: 1, max: 999 }),
});
const itens = (op = {}) => r.lista(itemDoCarrinho, { max: 200, ...op });

const endereco = {
  name: r.texto({ obrigatorio: true, max: 100, rotulo: 'Nome do endereço' }),
  phone: r.telefone({ obrigatorio: true, rotulo: 'Telefone' }),
  cep: r.cep({ obrigatorio: true, rotulo: 'CEP' }),
  street: r.texto({ obrigatorio: true, max: 200, rotulo: 'Rua' }),
  number: r.texto({ obrigatorio: true, max: 20, rotulo: 'Número' }),
  complement: r.texto({ max: 100, rotulo: 'Complemento' }),
  neighborhood: r.texto({ obrigatorio: true, max: 100, rotulo: 'Bairro' }),
  city: r.texto({ obrigatorio: true, max: 100, rotulo: 'Cidade' }),
  state: r.texto({ obrigatorio: true, min: 2, max: 2, rotulo: 'UF' }),
  isDefault: r.booleano(),
};

const produto = (obrigatorio) => ({
  name: r.texto({ obrigatorio, max: 200, rotulo: 'Nome' }),
  description: r.longo({ max: 50000, rotulo: 'Descrição' }),
  price: r.decimal({ obrigatorio, min: 0.01, max: 1000000, rotulo: 'Preço' }),
  stock: r.inteiro({ min: 0, max: 1000000, rotulo: 'Estoque' }),
  categoryId: r.id({ obrigatorio, rotulo: 'Categoria' }),
  sku: r.texto({ max: 100, rotulo: 'Código (SKU)' }),
  image: r.texto({ max: 500, rotulo: 'Imagem' }),
  active: r.booleano(),
  compareAtPrice: r.decimal({ min: 0, max: 1000000, rotulo: 'Preço “De”' }),
  pixDiscountPercent: r.decimal({ min: 0, max: 50, rotulo: 'Desconto no PIX' }),
  // Mesmo teto da preferência do Mercado Pago (installments: 12).
  maxInstallments: r.inteiro({ min: 1, max: 12, rotulo: 'Máximo de parcelas' }),
  installmentFeePercent: r.decimal({ min: 0, max: 30, rotulo: 'Juros ao mês' }),
  promoLabel: r.texto({ max: 50, rotulo: 'Etiqueta' }),
});

const cupom = (obrigatorio) => ({
  code: r.texto({ obrigatorio, min: 3, max: 50, rotulo: 'Código' }),
  description: r.texto({ max: 255, rotulo: 'Descrição' }),
  discountType: r.umDe(['percentage', 'fixed'], { obrigatorio, rotulo: 'Tipo de desconto' }),
  discountValue: r.decimal({ obrigatorio, min: 0.01, max: 100000, rotulo: 'Valor do desconto' }),
  maxUses: r.inteiro({ min: 1, max: 1000000, rotulo: 'Limite de usos' }),
  minOrderValue: r.decimal({ min: 0, max: 1000000, rotulo: 'Pedido mínimo' }),
  validFrom: r.data({ obrigatorio, rotulo: 'Início' }),
  validUntil: r.data({ obrigatorio, rotulo: 'Fim' }),
  isActive: r.booleano(),
});

const metodoDeEntrega = (obrigatorio) => ({
  name: r.texto({ obrigatorio, max: 100, rotulo: 'Nome' }),
  description: r.texto({ max: 255 }),
  estimatedDays: r.texto({ max: 100, rotulo: 'Prazo' }),
  price: r.decimal({ obrigatorio, min: 0, max: 100000, rotulo: 'Preço' }),
  sortOrder: r.inteiro({ min: -1000, max: 1000 }),
  isActive: r.booleano(),
});

module.exports = {
  cadastro: {
    name: r.texto({ obrigatorio: true, min: 2, max: 100, rotulo: 'Nome' }),
    email: r.email({ obrigatorio: true, rotulo: 'E-mail' }),
    password: r.senha({ obrigatorio: true, rotulo: 'Senha' }),
    phone: r.telefone({ rotulo: 'Telefone' }),
    cpf: r.cpf({ rotulo: 'CPF' }),
  },
  login: {
    email: r.email({ obrigatorio: true, rotulo: 'E-mail' }),
    password: r.senha({ obrigatorio: true, rotulo: 'Senha' }),
  },
  esqueciSenha: { email: r.email({ obrigatorio: true, rotulo: 'E-mail' }) },
  novaSenha: {
    token: r.texto({ obrigatorio: true, max: 200 }),
    email: r.email({ obrigatorio: true, rotulo: 'E-mail' }),
    newPassword: r.senha({ obrigatorio: true, rotulo: 'Nova senha' }),
    confirmPassword: r.senha({ rotulo: 'Confirmação' }),
  },
  perfil: {
    name: r.texto({ min: 2, max: 100, rotulo: 'Nome' }),
    phone: r.telefone({ rotulo: 'Telefone' }),
    cpf: r.cpf({ rotulo: 'CPF' }),
  },
  trocarSenha: {
    currentPassword: r.senha({ obrigatorio: true, rotulo: 'Senha atual' }),
    newPassword: r.senha({ obrigatorio: true, rotulo: 'Nova senha' }),
  },
  papel: { role: r.umDe(['admin', 'customer'], { obrigatorio: true, rotulo: 'Acesso' }) },

  endereco,

  carrinho: { items: itens({ obrigatorio: true }) },
  pedido: {
    items: itens({ obrigatorio: true, min: 1 }),
    shippingAddress: r.texto({ obrigatorio: true, max: 500, rotulo: 'Endereço de entrega' }),
    shippingMethod: r.id({ tambem: ['pickup'], rotulo: 'Forma de entrega' }),
    couponId: r.id({ rotulo: 'Cupom' }),
  },
  situacaoDoPedido: {
    status: r.umDe(['pending', 'processing', 'ready_for_pickup', 'shipped', 'delivered', 'cancelled'], { obrigatorio: true, rotulo: 'Situação' }),
    trackingNumber: r.texto({ max: 100 }),
    carrier: r.texto({ max: 100 }),
    estimatedDelivery: r.data(),
  },
  rastreio: {
    trackingCode: r.texto({ max: 100, rotulo: 'Código de rastreio' }),
    trackingUrl: r.texto({ max: 500, rotulo: 'Link de rastreio' }),
    notes: r.texto({ max: 2000, rotulo: 'Observações' }),
  },
  situacaoDoPagamento: { paymentStatus: r.umDe(['pending', 'completed', 'failed'], { obrigatorio: true, rotulo: 'Pagamento' }) },

  pagamento: { orderId: r.id({ obrigatorio: true, rotulo: 'Pedido' }) },
  pix: {
    orderId: r.id({ obrigatorio: true, rotulo: 'Pedido' }),
    payerEmail: r.email({ obrigatorio: true, rotulo: 'E-mail' }),
    payerFirstName: r.texto({ max: 100 }),
    payerLastName: r.texto({ max: 100 }),
    payerCpf: r.cpf({ obrigatorio: true, rotulo: 'CPF' }),
  },

  avaliacao: {
    productId: r.id({ obrigatorio: true, rotulo: 'Produto' }),
    rating: r.inteiro({ obrigatorio: true, min: 1, max: 5, rotulo: 'Nota' }),
    title: r.texto({ obrigatorio: true, max: 100, rotulo: 'Título' }),
    comment: r.texto({ max: 2000, rotulo: 'Comentário' }),
  },
  edicaoDeAvaliacao: {
    rating: r.inteiro({ min: 1, max: 5, rotulo: 'Nota' }),
    title: r.texto({ max: 100, rotulo: 'Título' }),
    comment: r.texto({ max: 2000, rotulo: 'Comentário' }),
  },
  publicacao: { approved: r.booleano({ obrigatorio: true }) },
  favorito: { productId: r.id({ obrigatorio: true, rotulo: 'Produto' }) },
  aviso: { email: r.email({ obrigatorio: true, rotulo: 'E-mail' }) },

  validarCupom: {
    code: r.texto({ obrigatorio: true, max: 50, rotulo: 'Cupom' }),
    orderTotal: r.decimal({ min: 0 }),
    items: itens(),
  },
  cupomNovo: cupom(true),
  cupomEdicao: cupom(false),

  // CEP opcional: o checkout cota só com os itens (retirada e frete grátis).
  cotacao: { cep: r.cep({ rotulo: 'CEP' }), items: itens() },
  freteGratis: { free_shipping_threshold: r.decimal({ min: 0, max: 1000000, rotulo: 'Frete grátis a partir de' }) },
  metodoNovo: metodoDeEntrega(true),
  metodoEdicao: metodoDeEntrega(false),

  ajusteDeEstoque: {
    productId: r.id({ obrigatorio: true, rotulo: 'Produto' }),
    type: r.umDe(['in', 'out', 'adjustment'], { obrigatorio: true, rotulo: 'Tipo' }),
    quantity: r.inteiro({ obrigatorio: true, min: 0, max: 1000000, rotulo: 'Quantidade' }),
    reason: r.texto({ max: 255, rotulo: 'Motivo' }),
  },
  estoqueMinimo: { minStock: r.inteiro({ min: 0, max: 1000000, rotulo: 'Estoque mínimo' }) },

  categoria: (obrigatorio) => ({
    name: r.texto({ obrigatorio, max: 100, rotulo: 'Nome' }),
    description: r.texto({ max: 1000, rotulo: 'Descrição' }),
    image: r.texto({ max: 500, rotulo: 'Imagem' }),
  }),
  banner: (obrigatorio) => ({
    title: r.texto({ obrigatorio, max: 200, rotulo: 'Descrição da imagem' }),
    imageUrl: r.texto({ obrigatorio, max: 500, rotulo: 'Imagem' }),
    linkUrl: r.texto({ max: 500, rotulo: 'Link' }),
    position: r.inteiro({ min: 0, max: 1000 }),
    isActive: r.booleano(),
  }),
  produtoNovo: produto(true),
  produtoEdicao: produto(false),
};
