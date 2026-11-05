import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, X } from '@phosphor-icons/react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';
import CampoImagem from '../components/admin/CampoImagem';
import Button from '../components/admin/Botao';
import { Input, Select, Textarea } from '../components/admin/Campo';
import { Checkbox } from '../components/admin/Escolha';
import { toast } from '../components/ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import { formatarMoeda } from '../utils/format';
import { installmentPlanFor } from '../utils/pricing';
import './AdminSettings.css';

/*
 * Só o que aparece na loja ou entra no valor cobrado. Saíram:
 * - "Modo manutenção" e a mensagem: eram gravados e nenhuma tela lia — o
 *   admin ligava achando que a loja fechava, e ela seguia vendendo.
 * - "Texto do botão CTA": a home não tem esse botão.
 * - O título dos mini banners: a home não mostra (vira só texto alternativo).
 * Entraram o desconto no PIX e o valor de referência da parcela, que a loja
 * inteira usa (utils/pricing.js e PaymentController.resolvePixAmount) e só
 * davam para mudar direto no banco.
 */

const TEXTOS = [
  'store_name', 'store_cnpj', 'store_email', 'store_phone', 'store_phone_link', 'store_address',
  'store_whatsapp', 'store_instagram', 'store_facebook', 'store_description',
  'header_logo_url', 'footer_logo_url',
  'home_promo_title', 'home_departments_title', 'home_cta_title', 'home_cta_text',
  'pixDiscount', 'installmentDivider',
];

const ICONES = [
  { value: 'truck', label: 'Caminhão (entrega)' },
  { value: 'lock', label: 'Cadeado (pagamento)' },
  { value: 'check', label: 'Visto (garantia)' },
  { value: 'exchange', label: 'Setas (troca)' },
  { value: 'star', label: 'Estrela' },
  { value: 'tag', label: 'Etiqueta (desconto)' },
  { value: 'shield', label: 'Escudo' },
  { value: 'undo', label: 'Seta de retorno' },
];

const lista = (bruto) => {
  try {
    const v = JSON.parse(bruto || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

// Sempre quatro espaços: com menos itens gravados, não havia onde cadastrar
// um novo. Espaço sem imagem (ou sem texto) não aparece na loja.
const quatro = (itens, vazio) => [...itens, ...Array(4).fill(vazio)].slice(0, 4);

function deConfiguracoes(data) {
  const textos = Object.fromEntries(TEXTOS.map((k) => [k, data[k] ?? '']));
  return {
    ...textos,
    faixa: quatro(lista(data.trust_strip_items).map(String), ''),
    indicadores: quatro(lista(data.trust_indicators).map((i) => ({ icon: i?.icon || 'check', text: String(i?.text || '') })), { icon: 'check', text: '' }),
    mini: quatro(lista(data.home_mini_banners).map((b) => ({
      image: b?.image || b?.slides?.[0]?.image || '',
      alt: b?.alt || b?.slides?.[0]?.alt || b?.title || '',
      link: b?.link || '/products',
    })), { image: '', alt: '', link: '/products' }),
    medios: quatro(lista(data.home_medium_banners).map((b) => ({ image: b?.image || '', alt: b?.alt || '', link: b?.link || '/products' })), { image: '', alt: '', link: '/products' }),
    atalhos: lista(data.quick_category_ids).map(Number).filter(Boolean),
    destaques: lista(data.home_featured_product_ids).map(Number).filter(Boolean),
  };
}

function paraServidor(c) {
  const textos = Object.fromEntries(TEXTOS.map((k) => [k, String(c[k] ?? '').trim()]));
  const banner = (b) => ({ image: b.image, alt: b.alt.trim(), link: b.link.trim() || '/products' });
  return {
    ...textos,
    trust_strip_items: JSON.stringify(c.faixa.map((t) => t.trim()).filter(Boolean)),
    trust_indicators: JSON.stringify(c.indicadores.filter((i) => i.text.trim()).map((i) => ({ icon: i.icon, text: i.text.trim() }))),
    // `slides` mantém o formato antigo que a home ainda sabe ler.
    home_mini_banners: JSON.stringify(c.mini.filter((b) => b.image).map((b) => ({ ...banner(b), slides: [{ image: b.image, alt: b.alt.trim() }] }))),
    home_medium_banners: JSON.stringify(c.medios.filter((b) => b.image).map((b, i) => ({ id: i + 1, ...banner(b) }))),
    quick_category_ids: JSON.stringify(c.atalhos),
    home_featured_product_ids: JSON.stringify(c.destaques),
  };
}

const PIX_NA_FAIXA = /desconto.*pix|pix.*desconto|%.*pix/i;

function validar(c) {
  const e = {};
  if (!c.store_name.trim()) e.store_name = 'Informe o nome da loja.';
  const pix = Number(String(c.pixDiscount).replace(',', '.'));
  if (c.pixDiscount === '' || !Number.isFinite(pix) || pix < 0 || pix > 50) e.pixDiscount = 'Use de 0 a 50.';
  const divisor = Number(String(c.installmentDivider).replace(',', '.'));
  if (c.installmentDivider === '' || !Number.isFinite(divisor) || divisor < 0) e.installmentDivider = 'Informe um valor em reais (0 desliga o parcelamento automático).';
  if (c.store_whatsapp && !/^\d{10,13}$/.test(c.store_whatsapp.replace(/\D/g, ''))) e.store_whatsapp = 'DDD e número, com ou sem o 55.';
  // Regra da loja: nada anunciado que o valor cobrado não cumpre.
  if (pix === 0) {
    const i = c.faixa.findIndex((t) => PIX_NA_FAIXA.test(t));
    if (i >= 0) e[`faixa-${i}`] = 'Com o desconto no PIX em 0%, a loja não pode anunciar desconto no PIX.';
  }
  c.mini.forEach((b, i) => { if (b.image && !b.alt.trim()) e[`mini-${i}`] = 'Descreva a imagem.'; });
  c.medios.forEach((b, i) => { if (b.image && !b.alt.trim()) e[`medio-${i}`] = 'Descreva a imagem.'; });
  return e;
}

const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

function Secao({ id, titulo, nota, children }) {
  return (
    <section className="admin-section as-secao" aria-labelledby={id}>
      <h2 id={id} className="adm-titulo-secao">{titulo}</h2>
      {nota && <p className="adm-nota">{nota}</p>}
      {children}
    </section>
  );
}

function Banners({ chave, itens, erros, onMudar, titulo, nota, dica }) {
  return (
    <Secao id={`as-${chave}`} titulo={titulo} nota={nota}>
      <div className="as-banners">
        {itens.map((b, i) => (
          <fieldset key={i} className="as-banner">
            <legend>Espaço {i + 1}{!b.image && <span className="adm-nota"> · vazio, não aparece</span>}</legend>
            <CampoImagem label="Imagem" value={b.image} onChange={(url) => onMudar(i, { image: url })} dica={dica} />
            <Input label="Descrição da imagem" value={b.alt} onChange={(e) => onMudar(i, { alt: e.target.value })} error={erros[`${chave === 'mini' ? 'mini' : 'medio'}-${i}`]} hint="O que o banner diz, em texto." />
            <Input label="Link" value={b.link} onChange={(e) => onMudar(i, { link: e.target.value })} placeholder="/products?categoryId=2" />
          </fieldset>
        ))}
      </div>
    </Secao>
  );
}

export default function AdminSettings() {
  const [salvo, setSalvo] = useState(null);
  const [cfg, setCfg] = useState(null);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [salvoEm, setSalvoEm] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [produtos, setProdutos] = useState(new Map());

  useEffect(() => {
    api.get('/store-settings')
      .then(({ data }) => { const c = deConfiguracoes(data || {}); setSalvo(c); setCfg(c); })
      .catch((err) => toast.error(mensagemDeErro(err, 'Não foi possível carregar as configurações.')));
    api.get('/categories')
      .then(({ data }) => setCategorias((Array.isArray(data) ? data : data?.data || []).filter((c) => c?.name)))
      .catch(() => {});
  }, []);

  // Nomes dos destaques: só os fixados (?ids=), em vez das 200 primeiras
  // linhas do catálogo, onde produto além da 200ª nem aparecia.
  const idsDestaques = cfg?.destaques.join(',') || '';
  useEffect(() => {
    if (!idsDestaques) return;
    api.get('/products', { params: { ids: idsDestaques, limit: 48 }, semProgresso: true })
      .then(({ data }) => setProdutos(new Map((data?.data || []).map((p) => [p.id, p]))))
      .catch(() => {});
  }, [idsDestaques]);

  const alterado = useMemo(() => cfg && salvo && JSON.stringify(cfg) !== JSON.stringify(salvo), [cfg, salvo]);

  // Sair com alterações pendentes perdia tudo sem aviso.
  useEffect(() => {
    if (!alterado) return undefined;
    const avisar = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [alterado]);

  if (!cfg) {
    return <AdminLayout title="Configurações da loja"><p className="adm-nota">Carregando…</p></AdminLayout>;
  }

  const mudar = (k) => (e) => {
    setCfg((c) => ({ ...c, [k]: e.target.value }));
    if (erros[k]) setErros((x) => ({ ...x, [k]: undefined }));
  };
  const mudarItem = (k, i, valor) => setCfg((c) => ({ ...c, [k]: c[k].map((v, j) => (j === i ? (typeof v === 'object' ? { ...v, ...valor } : valor) : v)) }));
  const mover = (i, delta) => setCfg((c) => {
    const d = [...c.destaques];
    const j = i + delta;
    if (j < 0 || j >= d.length) return c;
    [d[i], d[j]] = [d[j], d[i]];
    return { ...c, destaques: d };
  });

  const salvar = async (ev) => {
    ev.preventDefault();
    const e = validar(cfg);
    setErros(e);
    if (Object.keys(e).length) {
      toast.error('Confira os campos marcados.');
      // Depois do próximo desenho: antes dele o campo ainda não está marcado.
      setTimeout(() => document.querySelector('.as-form [aria-invalid="true"]')?.focus(), 0);
      return;
    }
    setSalvando(true);
    try {
      await api.put('/store-settings', paraServidor(cfg));
      setSalvo(cfg);
      setSalvoEm(new Date());
      toast.success('Configurações salvas. A loja mostra as mudanças em até 1 minuto.');
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível salvar.'));
    } finally {
      setSalvando(false);
    }
  };

  // Exemplo com as regras de verdade (utils/pricing.js), para o admin ver o
  // efeito do número antes de salvar.
  const exemplo = (preco) => {
    const plano = installmentPlanFor({}, preco, { installmentDivider: cfg.installmentDivider });
    return plano.count > 1 ? `${formatarMoeda(preco)} aparece em ${plano.count}x de ${formatarMoeda(plano.value)}` : `${formatarMoeda(preco)} aparece sem parcelas`;
  };

  return (
    <AdminLayout title="Configurações da loja">
      <form className="as-form" onSubmit={salvar} noValidate>
        <Secao id="as-pagamento" titulo="Pagamento" nota="Valem para a loja inteira e para o valor cobrado. Produto com valor próprio (no cadastro do produto) usa o dele.">
          <div className="as-grade">
            <Input label="Desconto no PIX (%)" type="number" step="0.5" min="0" max="50" inputMode="decimal" value={cfg.pixDiscount} onChange={mudar('pixDiscount')} error={erros.pixDiscount} hint="0 desliga. O servidor aplica este desconto ao gerar o PIX." />
            <Input label="Parcela de até (R$)" type="number" step="1" min="0" inputMode="decimal" value={cfg.installmentDivider} onChange={mudar('installmentDivider')} error={erros.installmentDivider} hint={`A loja anuncia parcelas até este valor, no máximo 12x. Ex.: ${exemplo(300)}; ${exemplo(1500)}.`} />
          </div>
        </Secao>

        <Secao id="as-loja" titulo="Dados da loja" nota="Aparecem no rodapé, nas páginas legais e no checkout (endereço de retirada).">
          <div className="as-grade">
            <Input label="Nome" value={cfg.store_name} onChange={mudar('store_name')} error={erros.store_name} required />
            <Input label="CNPJ" value={cfg.store_cnpj} onChange={mudar('store_cnpj')} />
            <Input label="E-mail de contato" type="email" value={cfg.store_email} onChange={mudar('store_email')} />
            <Input label="Telefone (como aparece)" value={cfg.store_phone} onChange={mudar('store_phone')} placeholder="(55) 3412-2982" />
            <Input label="Telefone para ligar" optional value={cfg.store_phone_link} onChange={mudar('store_phone_link')} hint="DDD e número, só dígitos. Vazio usa o WhatsApp." inputMode="numeric" />
            <Input label="WhatsApp" value={cfg.store_whatsapp} onChange={mudar('store_whatsapp')} error={erros.store_whatsapp} hint="DDD e número. Recebe as conversas dos botões da loja." inputMode="tel" />
            <Input label="Endereço" value={cfg.store_address} onChange={mudar('store_address')} className="as-largo" hint="É onde o cliente retira o pedido." />
            <Textarea label="Descrição curta" rows={2} value={cfg.store_description} onChange={mudar('store_description')} className="as-largo" hint="Aparece no rodapé." />
            <Input label="Instagram" optional value={cfg.store_instagram} onChange={mudar('store_instagram')} placeholder="@ferragem.schneider" />
            <Input label="Facebook" optional value={cfg.store_facebook} onChange={mudar('store_facebook')} placeholder="ferragem.schneider" />
          </div>
          <div className="as-grade">
            <CampoImagem label="Logo do cabeçalho" obrigatorio value={cfg.header_logo_url} onChange={(url) => setCfg((c) => ({ ...c, header_logo_url: url }))} dica="PNG ou SVG com fundo transparente, até 5 MB." />
            <CampoImagem label="Logo do rodapé" obrigatorio value={cfg.footer_logo_url} onChange={(url) => setCfg((c) => ({ ...c, footer_logo_url: url }))} dica="PNG ou SVG com fundo transparente, até 5 MB." />
          </div>
        </Secao>

        <Secao id="as-faixa" titulo="Faixa do topo" nota="Frases curtas acima do cabeçalho. Escreva só o que a loja cumpre — cada uma é uma promessa ao cliente. Campo vazio não aparece.">
          <div className="as-grade">
            {cfg.faixa.map((t, i) => (
              <Input key={i} label={`Frase ${i + 1}`} optional value={t} onChange={(e) => { mudarItem('faixa', i, e.target.value); setErros((x) => ({ ...x, [`faixa-${i}`]: undefined })); }} error={erros[`faixa-${i}`]} maxLength={60} />
            ))}
          </div>
        </Secao>

        <Secao id="as-indicadores" titulo="Garantias na página do produto" nota="Ao lado do botão de comprar. Campo vazio não aparece.">
          <div className="as-grade">
            {cfg.indicadores.map((item, i) => (
              <fieldset key={i} className="as-indicador">
                <legend>Item {i + 1}</legend>
                <Select label="Ícone" value={item.icon} onChange={(e) => mudarItem('indicadores', i, { icon: e.target.value })} options={ICONES} />
                <Input label="Texto" optional value={item.text} onChange={(e) => mudarItem('indicadores', i, { text: e.target.value })} maxLength={60} />
              </fieldset>
            ))}
          </div>
        </Secao>

        <Secao id="as-home" titulo="Textos da página inicial">
          <div className="as-grade">
            <Input label="Título dos destaques" value={cfg.home_promo_title} onChange={mudar('home_promo_title')} hint="Seção com os produtos fixados abaixo." />
            <Input label="Título dos departamentos" value={cfg.home_departments_title} onChange={mudar('home_departments_title')} />
            <Input label="Título do fim da página" value={cfg.home_cta_title} onChange={mudar('home_cta_title')} className="as-largo" />
            <Textarea label="Texto do fim da página" rows={2} value={cfg.home_cta_text} onChange={mudar('home_cta_text')} className="as-largo" />
          </div>
        </Secao>

        <Secao id="as-destaques" titulo="Produtos em destaque na página inicial" nota={<>Na ordem abaixo. Para fixar um produto, use o ícone de casa na tela <Link to="/admin/products" className="adm-link">Produtos</Link>. Sem nenhum, a seção não aparece.</>}>
          {cfg.destaques.length === 0 ? (
            <p className="adm-nota">Nenhum produto fixado.</p>
          ) : (
            <ol className="as-destaques">
              {cfg.destaques.map((id, i) => {
                const p = produtos.get(id);
                const nome = p?.name || `Produto ${id}`;
                return (
                  <li key={id}>
                    <span className="adm-pessoa"><strong>{nome}</strong><small>{p ? formatarMoeda(p.price) : 'fora da loja ou excluído — não aparece'}</small></span>
                    <span className="adm-acoes">
                      <Button variant="ghost" size="icon" className="adm-icone" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir “${nome}”`}><ArrowUp size={16} aria-hidden="true" /></Button>
                      <Button variant="ghost" size="icon" className="adm-icone" onClick={() => mover(i, 1)} disabled={i === cfg.destaques.length - 1} aria-label={`Descer “${nome}”`}><ArrowDown size={16} aria-hidden="true" /></Button>
                      <Button variant="ghost" size="icon" className="adm-icone adm-perigo" onClick={() => setCfg((c) => ({ ...c, destaques: c.destaques.filter((x) => x !== id) }))} aria-label={`Tirar “${nome}” dos destaques`}><X size={16} aria-hidden="true" /></Button>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </Secao>

        <Secao id="as-atalhos" titulo="Atalhos de departamento no cabeçalho" nota="A barra abaixo da busca, no computador, na ordem em que você marcar. Sem nenhum marcado, mostra os 7 primeiros departamentos.">
          <div className="as-atalhos">
            {categorias.map((cat) => (
              <Checkbox
                key={cat.id}
                label={cfg.atalhos.includes(cat.id) ? `${cat.name} (${cfg.atalhos.indexOf(cat.id) + 1}º)` : cat.name}
                checked={cfg.atalhos.includes(cat.id)}
                onChange={(e) => setCfg((c) => ({ ...c, atalhos: e.target.checked ? [...c.atalhos, cat.id] : c.atalhos.filter((x) => x !== cat.id) }))}
              />
            ))}
          </div>
        </Secao>

        <Banners
          chave="mini"
          titulo="Banners pequenos da página inicial"
          nota="Logo abaixo do carrossel. O carrossel do topo fica na tela Banners."
          dica="Use o mesmo tamanho nas quatro, para a fileira ficar alinhada. Até 5 MB."
          itens={cfg.mini}
          erros={erros}
          onMudar={(i, v) => mudarItem('mini', i, v)}
        />
        <Banners
          chave="medios"
          titulo="Banners largos da página inicial"
          nota="No meio da página, entre os produtos."
          dica="Larga, com o mesmo tamanho nas quatro (ex.: 1200×300). Até 5 MB."
          itens={cfg.medios}
          erros={erros}
          onMudar={(i, v) => mudarItem('medios', i, v)}
        />

        <div className="as-barra" role="status">
          <span className={alterado ? 'as-pendente' : ''}>
            {alterado ? 'Alterações não salvas' : salvoEm ? `Salvo às ${hora.format(salvoEm)}` : 'Tudo salvo'}
          </span>
          <Button variant="ghost" onClick={() => { setCfg(salvo); setErros({}); }} disabled={!alterado || salvando}>Desfazer alterações</Button>
          <Button type="submit" loading={salvando} disabled={!alterado}>Salvar</Button>
        </div>
      </form>
    </AdminLayout>
  );
}
