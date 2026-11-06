import { useEffect, useState } from 'react';
import api from '../../services/api';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select } from '../ui/Field';
import { toast } from '../ui/feedback';
import ProductCard from '../ProductCard';
import RichTextEditor from '../RichTextEditor';
import GerenciadorDeFotos from './GerenciadorDeFotos';
import { camposDoErro, mensagemDeErro } from '../../utils/apiError';

const VAZIO = {
  name: '', description: '', price: '', stock: '', categoryId: '', sku: '',
  compareAtPrice: '', pixDiscountPercent: '', maxInstallments: '', installmentFeePercent: '', promoLabel: '',
};

// Sem "Mais vendido" nem "Exclusivo": são afirmações que o sistema não mede.
// A home já mostra os mais vendidos de verdade (venda contada).
const ETIQUETAS = [
  { value: '', label: 'Sem etiqueta' },
  { value: 'PROMOÇÃO', label: 'Promoção' },
  { value: 'OFERTA', label: 'Oferta' },
  { value: 'NOVO', label: 'Novo' },
  { value: 'LANÇAMENTO', label: 'Lançamento' },
];

const deProduto = (p) => ({
  name: p.name || '',
  description: p.description || '',
  price: p.price ?? '',
  stock: p.stock ?? '',
  categoryId: p.categoryId ?? '',
  sku: p.sku || '',
  compareAtPrice: p.compareAtPrice ?? '',
  pixDiscountPercent: p.pixDiscountPercent ?? '',
  maxInstallments: p.maxInstallments ?? '',
  installmentFeePercent: p.installmentFeePercent ?? '',
  promoLabel: p.promoLabel || '',
});

/**
 * Criar ou editar produto. Salva os dados, apaga as fotos removidas, envia
 * as novas (com progresso) e grava a ordem final — a primeira foto vira a
 * do card.
 */
export default function FormularioProduto({ produto, categorias, onFechar, onSalvo }) {
  const editando = Boolean(produto?.id);
  const [form, setForm] = useState(() => (editando ? deProduto(produto) : VAZIO));
  const [fotos, setFotos] = useState([]);
  const [originais, setOriginais] = useState([]);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [enviando, setEnviando] = useState(null);

  useEffect(() => {
    if (!editando) return;
    api.get(`/products/${produto.id}/images`)
      .then(({ data }) => {
        const lista = (Array.isArray(data) ? data : data?.data || []).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
        setFotos(lista);
        setOriginais(lista);
      })
      .catch(() => toast.error('Não foi possível carregar as fotos do produto.'));
  }, [editando, produto?.id]);

  const mudar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (erros[campo]) setErros((x) => ({ ...x, [campo]: undefined }));
  };

  const validar = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Informe o nome.';
    if (!form.categoryId) e.categoryId = 'Escolha a categoria.';
    const preco = Number(form.price);
    if (form.price === '' || !Number.isFinite(preco) || preco <= 0) e.price = 'Informe um preço maior que zero.';
    if (form.compareAtPrice !== '' && Number(form.compareAtPrice) <= preco) e.compareAtPrice = 'O preço “De” precisa ser maior que o preço atual — senão não aparece na loja.';
    if (form.stock !== '' && (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0)) e.stock = 'Estoque inteiro, zero ou maior.';
    return e;
  };

  const salvar = async (ev) => {
    ev.preventDefault();
    const e = validar();
    setErros(e);
    const primeiro = Object.keys(e)[0];
    if (primeiro) { document.getElementById(`pf-${primeiro}`)?.focus(); return; }

    setSalvando(true);
    try {
      const dados = { ...form, price: Number(form.price), stock: Number(form.stock) || 0, categoryId: Number(form.categoryId) };
      const id = editando
        ? (await api.put(`/products/${produto.id}`, dados), produto.id)
        : (await api.post('/products', dados)).data.product.id;

      // Fotos removidas, depois as novas, depois a ordem final.
      const mantidas = new Set(fotos.filter((f) => f.id).map((f) => f.id));
      for (const f of originais) {
        if (!mantidas.has(f.id)) await api.delete(`/products/${id}/images/${f.id}`);
      }
      const novas = fotos.filter((f) => !f.id);
      let enviadas = [];
      if (novas.length) {
        const corpo = new FormData();
        novas.forEach((f) => corpo.append('images', f.arquivo));
        setEnviando(0);
        const { data } = await api.post(`/products/${id}/images`, corpo, {
          headers: { 'Content-Type': undefined },
          onUploadProgress: (p) => p.total && setEnviando(Math.round((p.loaded / p.total) * 100)),
        });
        enviadas = data.images || [];
      }
      let n = 0;
      const ordem = fotos.map((f) => (f.id ? f.id : enviadas[n++]?.id)).filter(Boolean);
      if (ordem.length) await api.post(`/products/${id}/images/reorder`, { imageOrder: ordem });

      toast.success(editando ? `“${form.name}” atualizado.` : `“${form.name}” criado.`);
      onSalvo();
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar o produto.'));
      setErros(camposDoErro(err));
      setSalvando(false);
      setEnviando(null);
    }
  };

  // Prévia com o card de verdade: mesmas regras de preço (utils/pricing.js)
  // que a loja e o servidor usam — a prévia antiga recalculava à parte.
  const rascunho = {
    id: produto?.id || 0,
    name: form.name || 'Nome do produto',
    price: Number(form.price) || 0,
    compareAtPrice: form.compareAtPrice === '' ? null : Number(form.compareAtPrice),
    pixDiscountPercent: form.pixDiscountPercent === '' ? null : Number(form.pixDiscountPercent),
    maxInstallments: form.maxInstallments === '' ? null : Number(form.maxInstallments),
    installmentFeePercent: Number(form.installmentFeePercent) || 0,
    promoLabel: form.promoLabel || null,
    stock: form.stock === '' ? 1 : Number(form.stock),
    image: fotos[0]?.previa || fotos[0]?.imageUrl || '',
    Category: categorias.find((c) => String(c.id) === String(form.categoryId)) || null,
  };

  return (
    <Modal
      open
      onClose={salvando ? undefined : onFechar}
      size="lg"
      title={editando ? `Editar “${produto.name}”` : 'Novo produto'}
      footer={(
        <>
          <Button variant="ghost" onClick={onFechar} disabled={salvando}>Cancelar</Button>
          <Button type="submit" form="form-produto" loading={salvando}>{editando ? 'Salvar alterações' : 'Criar produto'}</Button>
        </>
      )}
    >
      <form id="form-produto" className="fp" onSubmit={salvar} noValidate>
        <fieldset className="fp-grupo">
          <legend>Dados do produto</legend>
          <div className="fp-grid">
            <Input id="pf-name" label="Nome" value={form.name} onChange={mudar('name')} error={erros.name} required className="fp-col-2" />
            <Select
              id="pf-categoryId"
              label="Categoria"
              value={form.categoryId}
              onChange={mudar('categoryId')}
              error={erros.categoryId}
              placeholder="Escolha"
              options={categorias.map((c) => ({ value: c.id, label: c.name }))}
              required
            />
            <Input id="pf-sku" label="Código (SKU)" optional value={form.sku} onChange={mudar('sku')} hint={editando ? undefined : 'Vazio gera um automático.'} />
          </div>
          <div className="ui-field">
            <span className="ui-field-label" id="pf-desc-rotulo">Descrição</span>
            <RichTextEditor key={produto?.id || 'novo'} value={form.description} onChange={(html) => setForm((f) => ({ ...f, description: html }))} ariaLabelledBy="pf-desc-rotulo" />
          </div>
        </fieldset>

        <fieldset className="fp-grupo">
          <legend>Preço e pagamento</legend>
          <div className="fp-preco">
            <div className="fp-grid">
              <Input id="pf-price" label="Preço (R$)" type="number" step="0.01" min="0" inputMode="decimal" value={form.price} onChange={mudar('price')} error={erros.price} required />
              <Input id="pf-compareAtPrice" label="Preço “De” (R$)" optional type="number" step="0.01" min="0" inputMode="decimal" value={form.compareAtPrice} onChange={mudar('compareAtPrice')} error={erros.compareAtPrice} hint="Aparece riscado. Use só se o produto custou esse valor de verdade." />
              <Select label="Etiqueta no card" value={form.promoLabel} onChange={mudar('promoLabel')} options={ETIQUETAS} />
              <Input label="Desconto no PIX (%)" optional type="number" step="0.5" min="0" max="100" value={form.pixDiscountPercent} onChange={mudar('pixDiscountPercent')} hint="Vazio usa o desconto da loja." />
              <Input label="Máximo de parcelas" optional type="number" step="1" min="1" max="12" value={form.maxInstallments} onChange={mudar('maxInstallments')} hint="Até 12 (limite do Mercado Pago). Vazio usa a regra da loja." />
              <Input label="Juros ao mês (%)" optional type="number" step="0.1" min="0" max="30" value={form.installmentFeePercent} onChange={mudar('installmentFeePercent')} hint="0 mostra “sem juros”." />
            </div>
            <figure className="fp-previa">
              <figcaption>Assim aparece na loja</figcaption>
              <div className="fp-previa-card" inert>
                <ProductCard product={rascunho} onAddToCart={() => 0} />
              </div>
            </figure>
          </div>
        </fieldset>

        <fieldset className="fp-grupo">
          <legend>Estoque</legend>
          <Input
            id="pf-stock"
            label={editando ? 'Estoque atual' : 'Estoque inicial'}
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={form.stock}
            onChange={mudar('stock')}
            error={erros.stock}
            hint="Mudar aqui fica registrado no histórico do estoque. Entradas do dia a dia: tela Estoque."
            className="fp-estoque"
          />
        </fieldset>

        <fieldset className="fp-grupo">
          <legend>Fotos</legend>
          <GerenciadorDeFotos fotos={fotos} onChange={setFotos} enviando={enviando} />
        </fieldset>
      </form>
    </Modal>
  );
}
