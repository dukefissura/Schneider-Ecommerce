import { useState, useEffect } from 'react';
import api from '../services/api';
import AdminLayout from '../components/AdminLayout';

// Espacos vazios em vez dos banners antigos, que prometiam retirada "em ate
// 1 hora", "entrega rapida" e "atendimento 100% humanizado" — nada disso o
// sistema mede. Banner sem imagem nao aparece na home.
const VAZIO_MINI = { title: '', link: '/products', image: '', alt: '' };
const VAZIO_MEDIO = { image: '', alt: '', link: '/products' };

const DEFAULT_MINI_BANNERS = [
  { title: 'Torneiras & Duchas', link: '/products', image: '/banners/banner-torneiras-duchas.png', alt: 'Torneiras e duchas' },
  { title: 'Tomadas & Interruptores', link: '/products', image: '/banners/banner-interruptores.png', alt: 'Tomadas e interruptores' },
  VAZIO_MINI,
  VAZIO_MINI,
];

const DEFAULT_MEDIUM_BANNERS = [
  { image: '/banners/banner-medio-2.png', alt: 'Parcele suas compras em até 12x nos cartões', link: '/products' },
  VAZIO_MEDIO,
  VAZIO_MEDIO,
  VAZIO_MEDIO,
];

// Sempre quatro espacos no editor: com menos itens gravados, o admin nao
// tinha onde cadastrar um banner novo.
const completarQuatro = (lista, padrao) => [...lista, ...padrao.slice(lista.length)].slice(0, 4);

// Estes textos sao promessas comerciais: so entram aqui os que o codigo
// sustenta. "Ate 10x sem juros" saiu porque o parcelamento e fixado em 12 no
// PaymentController e quem define juros e a configuracao da conta do Mercado
// Pago — nao ha nada no servidor que garanta a ausencia deles.
// Espelha os DEFAULTS do StoreSettingController — ver la o porque de cada um.
const DEFAULT_TRUST_ITEMS = [
  'Retire grátis na loja em Uruguaiana',
  'Parcele no cartão em até 12x',
  'Desconto no PIX',
  'Pagamento pelo Mercado Pago',
];

const DEFAULT_TRUST_INDICATORS = [
  // Sem promessa de frete gratis enquanto o limite nao for definido: o pedido
  // cobra o preco cheio do metodo escolhido.
  { icon: 'truck',    text: 'Entrega ou retirada na loja' },
  { icon: 'lock',     text: 'Pagamento pelo Mercado Pago' },
  { icon: 'check',    text: 'Garantia legal de 90 dias' },
  { icon: 'exchange', text: 'Desistência em até 7 dias na compra online' },
];

const TRUST_ICON_OPTIONS = [
  { value: 'truck',    label: 'Caminhão (entrega)' },
  { value: 'lock',     label: 'Cadeado (pagamento)' },
  { value: 'check',    label: 'Visto (garantia)' },
  { value: 'exchange', label: 'Setas (troca)' },
  { value: 'star',     label: 'Estrela' },
  { value: 'tag',      label: 'Etiqueta (desconto)' },
  { value: 'shield',   label: 'Escudo' },
  { value: 'undo',     label: 'Seta de retorno' },
];

function parseJsonArray(raw, fallback) {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export default function AdminSettings() {
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [miniBanners, setMiniBanners] = useState(DEFAULT_MINI_BANNERS);
  const [mediumBanners, setMediumBanners] = useState(DEFAULT_MEDIUM_BANNERS);
  const [trustItems, setTrustItems] = useState(DEFAULT_TRUST_ITEMS);
  const [trustIndicators, setTrustIndicators] = useState(DEFAULT_TRUST_INDICATORS);
  const [allCategories, setAllCategories] = useState([]);
  const [quickCategoryIds, setQuickCategoryIds] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [featuredProductIds, setFeaturedProductIds] = useState([]);
  const [productSearch, setProductSearch] = useState('');

  useEffect(() => {
    api.get('/categories').then(r => {
      const raw = Array.isArray(r.data) ? r.data : (r.data?.data || []);
      setAllCategories(raw.filter(c => c && c.name));
    }).catch(() => {});
    api.get('/products?limit=200').then(r => {
      setAllProducts(r.data?.data || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    api.get('/store-settings').then(r => {
      const data = r.data || {};
      setForm(data);

      const parsedMini = completarQuatro(parseJsonArray(data.home_mini_banners, DEFAULT_MINI_BANNERS), DEFAULT_MINI_BANNERS)
        .map((item, idx) => ({
          title: item?.title || DEFAULT_MINI_BANNERS[idx].title,
          link: item?.link || '/products',
          image: item?.image || item?.slides?.[0]?.image || DEFAULT_MINI_BANNERS[idx].image,
          alt: item?.alt || item?.slides?.[0]?.alt || DEFAULT_MINI_BANNERS[idx].alt,
        }));

      const parsedMedium = completarQuatro(parseJsonArray(data.home_medium_banners, DEFAULT_MEDIUM_BANNERS), DEFAULT_MEDIUM_BANNERS)
        .map((item, idx) => ({
          image: item?.image || DEFAULT_MEDIUM_BANNERS[idx].image,
          alt: item?.alt || DEFAULT_MEDIUM_BANNERS[idx].alt,
          link: item?.link || '/products',
        }));

      const parsedTrust = parseJsonArray(data.trust_strip_items, DEFAULT_TRUST_ITEMS)
        .slice(0, 4)
        .map((item, idx) => String(item || DEFAULT_TRUST_ITEMS[idx]));

      setMiniBanners(parsedMini);
      setMediumBanners(parsedMedium);
      setTrustItems(parsedTrust);

      const parsedIndicators = parseJsonArray(data.trust_indicators, DEFAULT_TRUST_INDICATORS)
        .slice(0, 4)
        .map((item, idx) => ({
          icon: item?.icon || DEFAULT_TRUST_INDICATORS[idx].icon,
          text: String(item?.text || DEFAULT_TRUST_INDICATORS[idx].text),
        }));
      setTrustIndicators(parsedIndicators);

      const parsedQCIds = parseJsonArray(data.quick_category_ids, []).map(Number).filter(Boolean);
      setQuickCategoryIds(parsedQCIds);
      const parsedFPIds = parseJsonArray(data.home_featured_product_ids, []).map(Number).filter(Boolean);
      setFeaturedProductIds(parsedFPIds);
    }).catch(() => setError('Erro ao carregar configurações')).finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const uploadImage = async (file, fieldName) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Formato não suportado. Use JPEG, PNG, GIF ou WEBP.');
      return '';
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Imagem muito grande. Máximo: 5MB.');
      return '';
    }

    setError('');
    setUploadingField(fieldName);

    try {
      const imageData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve(ev.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const response = await api.post('/upload/image', { imageData });
      return response.data?.imageUrl || '';
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao enviar imagem');
      return '';
    } finally {
      setUploadingField('');
    }
  };

  const handleSingleImageUpload = async (event, key) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const imageUrl = await uploadImage(file, key);
    if (imageUrl) set(key, imageUrl);
  };

  const handleMiniBannerUpload = async (event, index) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const imageUrl = await uploadImage(file, `mini-${index}`);
    if (imageUrl) {
      setMiniBanners(prev => prev.map((item, idx) => idx === index ? { ...item, image: imageUrl } : item));
    }
  };

  const handleMediumBannerUpload = async (event, index) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const imageUrl = await uploadImage(file, `medium-${index}`);
    if (imageUrl) {
      setMediumBanners(prev => prev.map((item, idx) => idx === index ? { ...item, image: imageUrl } : item));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        ...form,
        trust_strip_items: JSON.stringify(trustItems),
        trust_indicators: JSON.stringify(trustIndicators),
        quick_category_ids: JSON.stringify(quickCategoryIds),
        home_featured_product_ids: JSON.stringify(featuredProductIds),
        home_mini_banners: JSON.stringify(
          miniBanners.map((item) => ({
            title: item.title,
            link: item.link,
            slides: [{ image: item.image, alt: item.alt }],
          }))
        ),
        home_medium_banners: JSON.stringify(
          mediumBanners.map((item, idx) => ({
            id: idx + 1,
            image: item.image,
            alt: item.alt,
            link: item.link,
          }))
        ),
      };

      await api.put('/store-settings', payload);
      setSuccess('Configurações salvas.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Configurações da Loja">
      {success && <div className="admin-toast success">{success}</div>}

      <form onSubmit={handleSave}>
        {error && <div className="admin-alert error" style={{ marginBottom: 16 }}>{error}</div>}

        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Identidade da Loja</h2>
          </div>
          <div className="settings-grid">
            <div className="form-group">
              <label className="form-label">Nome da Loja</label>
              <input className="form-control" value={form.store_name || ''} onChange={e => set('store_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">CNPJ</label>
              <input className="form-control" value={form.store_cnpj || ''} onChange={e => set('store_cnpj', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">E-mail</label>
              <input className="form-control" type="email" value={form.store_email || ''} onChange={e => set('store_email', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Telefone</label>
              <input className="form-control" value={form.store_phone || ''} onChange={e => set('store_phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Telefone (somente dígitos para link)</label>
              <input className="form-control" value={form.store_phone_link || ''} onChange={e => set('store_phone_link', e.target.value)} placeholder="5551999999999" />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Endereço</label>
              <input className="form-control" value={form.store_address || ''} onChange={e => set('store_address', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Descrição da Loja</label>
              <textarea className="form-control" rows={3} value={form.store_description || ''} onChange={e => set('store_description', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Logo do Header (URL)</label>
              <input className="form-control" value={form.header_logo_url || ''} onChange={e => set('header_logo_url', e.target.value)} placeholder="https://..." />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                <input type="file" accept="image/*" onChange={(e) => handleSingleImageUpload(e, 'header_logo_url')} />
                {uploadingField === 'header_logo_url' && <small>Enviando...</small>}
              </div>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Logo do Footer (URL)</label>
              <input className="form-control" value={form.footer_logo_url || ''} onChange={e => set('footer_logo_url', e.target.value)} placeholder="https://..." />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                <input type="file" accept="image/*" onChange={(e) => handleSingleImageUpload(e, 'footer_logo_url')} />
                {uploadingField === 'footer_logo_url' && <small>Enviando...</small>}
              </div>
            </div>
          </div>
        </div>

        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Redes Sociais e Contato</h2>
          </div>
          <div className="settings-grid">
            <div className="form-group">
              <label className="form-label">WhatsApp (número com DDI)</label>
              <input className="form-control" placeholder="5555912345678" value={form.store_whatsapp || ''} onChange={e => set('store_whatsapp', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Instagram</label>
              <input className="form-control" placeholder="@ferragem.schneider" value={form.store_instagram || ''} onChange={e => set('store_instagram', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Facebook</label>
              <input className="form-control" placeholder="ferragem.schneider" value={form.store_facebook || ''} onChange={e => set('store_facebook', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Header - Faixa de confiança</h2>
          </div>
          <div className="settings-grid">
            {trustItems.map((item, idx) => (
              <div className="form-group" key={`trust-${idx}`}>
                <label className="form-label">Texto {idx + 1}</label>
                <input
                  className="form-control"
                  value={item}
                  onChange={(e) => setTrustItems(prev => prev.map((v, i) => i === idx ? e.target.value : v))}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Página de Produto - Indicadores de confiança</h2>
          </div>
          <div className="settings-grid">
            {trustIndicators.map((item, idx) => (
              <div className="form-group" key={`ti-${idx}`} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label className="form-label">Item {idx + 1}</label>
                <select
                  className="form-control"
                  value={item.icon}
                  onChange={e => setTrustIndicators(prev => prev.map((v, i) => i === idx ? { ...v, icon: e.target.value } : v))}
                >
                  {TRUST_ICON_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <input
                  className="form-control"
                  placeholder="Texto do item"
                  value={item.text}
                  onChange={e => setTrustIndicators(prev => prev.map((v, i) => i === idx ? { ...v, text: e.target.value } : v))}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Home - Textos</h2>
          </div>
          <div className="settings-grid">
            <div className="form-group">
              <label className="form-label">Título da seção de promoções</label>
              <input className="form-control" value={form.home_promo_title || ''} onChange={e => set('home_promo_title', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Título da seção de departamentos</label>
              <input className="form-control" value={form.home_departments_title || ''} onChange={e => set('home_departments_title', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Título do CTA final</label>
              <input className="form-control" value={form.home_cta_title || ''} onChange={e => set('home_cta_title', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Texto do CTA final</label>
              <textarea className="form-control" rows={2} value={form.home_cta_text || ''} onChange={e => set('home_cta_text', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Texto do botão CTA</label>
              <input className="form-control" value={form.home_cta_button_text || ''} onChange={e => set('home_cta_button_text', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Home - Mini banners (imagem vazia = não aparece)</h2>
          </div>
          <div style={{ display: 'grid', gap: 14 }}>
            {miniBanners.map((banner, idx) => (
              <div key={`mini-${idx}`} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
                <div className="settings-grid">
                  <div className="form-group">
                    <label className="form-label">Titulo</label>
                    <input className="form-control" value={banner.title} onChange={(e) => setMiniBanners(prev => prev.map((v, i) => i === idx ? { ...v, title: e.target.value } : v))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Link</label>
                    <input className="form-control" value={banner.link} onChange={(e) => setMiniBanners(prev => prev.map((v, i) => i === idx ? { ...v, link: e.target.value } : v))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Texto alternativo</label>
                    <input className="form-control" value={banner.alt} onChange={(e) => setMiniBanners(prev => prev.map((v, i) => i === idx ? { ...v, alt: e.target.value } : v))} />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Imagem (URL)</label>
                    <input className="form-control" value={banner.image} onChange={(e) => setMiniBanners(prev => prev.map((v, i) => i === idx ? { ...v, image: e.target.value } : v))} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                      <input type="file" accept="image/*" onChange={(e) => handleMiniBannerUpload(e, idx)} />
                      {uploadingField === `mini-${idx}` && <small>Enviando...</small>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Home - Banners médios (imagem vazia = não aparece)</h2>
          </div>
          <div style={{ display: 'grid', gap: 14 }}>
            {mediumBanners.map((banner, idx) => (
              <div key={`medium-${idx}`} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
                <div className="settings-grid">
                  <div className="form-group">
                    <label className="form-label">Link</label>
                    <input className="form-control" value={banner.link} onChange={(e) => setMediumBanners(prev => prev.map((v, i) => i === idx ? { ...v, link: e.target.value } : v))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Texto alternativo</label>
                    <input className="form-control" value={banner.alt} onChange={(e) => setMediumBanners(prev => prev.map((v, i) => i === idx ? { ...v, alt: e.target.value } : v))} />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Imagem (URL)</label>
                    <input className="form-control" value={banner.image} onChange={(e) => setMediumBanners(prev => prev.map((v, i) => i === idx ? { ...v, image: e.target.value } : v))} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                      <input type="file" accept="image/*" onChange={(e) => handleMediumBannerUpload(e, idx)} />
                      {uploadingField === `medium-${idx}` && <small>Enviando...</small>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Barra de Categorias Rápidas</h2>
          </div>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
            Selecione as categorias que aparecem na barra horizontal do cabeçalho. Se nenhuma for selecionada, as primeiras 7 são exibidas automaticamente.
          </p>

          {quickCategoryIds.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, padding: '8px 12px', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fe8917', flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#92400e', fontWeight: 500 }}>
                {quickCategoryIds.length} categoria{quickCategoryIds.length > 1 ? 's' : ''} selecionada{quickCategoryIds.length > 1 ? 's' : ''}
              </span>
              <button type="button" onClick={() => setQuickCategoryIds([])} style={{ marginLeft: 'auto', fontSize: 12, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}>
                Limpar seleção
              </button>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
            {allCategories.map(cat => {
              const selected = quickCategoryIds.includes(cat.id);
              return (
                <label key={cat.id} style={{
                  display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
                  padding: '10px 14px', borderRadius: 8, transition: 'all 0.15s',
                  border: `1.5px solid ${selected ? '#fe8917' : '#e5e7eb'}`,
                  background: selected ? '#fff7ed' : '#fafafa',
                  fontWeight: selected ? 600 : 400,
                  fontSize: 13, color: selected ? '#c2610c' : '#374151',
                  userSelect: 'none',
                }}>
                  <span style={{
                    width: 18, height: 18, borderRadius: 4, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: `2px solid ${selected ? '#fe8917' : '#d1d5db'}`,
                    background: selected ? '#fe8917' : '#fff',
                    transition: 'all 0.15s',
                  }}>
                    {selected && <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4l3 3 5-6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  </span>
                  <input type="checkbox" checked={selected} onChange={e => {
                    if (e.target.checked) setQuickCategoryIds(prev => [...prev, cat.id]);
                    else setQuickCategoryIds(prev => prev.filter(id => id !== cat.id));
                  }} style={{ display: 'none' }} />
                  {cat.name}
                </label>
              );
            })}
          </div>
        </div>

        {/* Produtos em Destaque na Home */}
        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Produtos em Destaque na Home</h2>
          </div>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 12 }}>
            Selecione os produtos que aparecem nas seções &quot;Promoções&quot; e &quot;Produtos em Destaque&quot; da página inicial. Se nenhum for selecionado, os produtos mais recentes são exibidos automaticamente.
          </p>

          {featuredProductIds.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, padding: '8px 12px', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fe8917', flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#92400e', fontWeight: 500 }}>
                {featuredProductIds.length} produto{featuredProductIds.length > 1 ? 's' : ''} selecionado{featuredProductIds.length > 1 ? 's' : ''}
              </span>
              <button type="button" onClick={() => setFeaturedProductIds([])} style={{ marginLeft: 'auto', fontSize: 12, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}>
                Limpar seleção
              </button>
            </div>
          )}

          {/* Produtos selecionados no topo */}
          {featuredProductIds.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Ordem de exibição (clique para remover):</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {featuredProductIds.map(id => {
                  const p = allProducts.find(x => x.id === id);
                  if (!p) return null;
                  return (
                    <span key={id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', background: '#fff7ed', border: '1.5px solid #fe8917', borderRadius: 20, fontSize: 12, color: '#c2610c', fontWeight: 600 }}>
                      {p.name}
                      <button type="button" onClick={() => setFeaturedProductIds(prev => prev.filter(x => x !== id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <input
            type="text"
            placeholder="Buscar produto por nome..."
            value={productSearch}
            onChange={e => setProductSearch(e.target.value)}
            className="form-control"
            style={{ marginBottom: 12 }}
          />

          <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 8 }}>
            {allProducts
              .filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()))
              .map(p => {
                const selected = featuredProductIds.includes(p.id);
                const img = p.ProductImages?.[0]?.imageUrl || p.ProductImages?.[0]?.image_url || p.image;
                return (
                  <label key={p.id} style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
                    cursor: 'pointer', borderBottom: '1px solid #f3f4f6',
                    background: selected ? '#fff7ed' : '#fff',
                    transition: 'background 0.15s',
                  }}>
                    <span style={{
                      width: 18, height: 18, borderRadius: 4, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: `2px solid ${selected ? '#fe8917' : '#d1d5db'}`,
                      background: selected ? '#fe8917' : '#fff',
                      transition: 'all 0.15s',
                    }}>
                      {selected && <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4l3 3 5-6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </span>
                    <input type="checkbox" checked={selected} style={{ display: 'none' }} onChange={e => {
                      if (e.target.checked) setFeaturedProductIds(prev => [...prev, p.id]);
                      else setFeaturedProductIds(prev => prev.filter(x => x !== p.id));
                    }} />
                    {img && <img src={img} alt={p.name} style={{ width: 36, height: 36, objectFit: 'contain', borderRadius: 4, background: '#f9fafb', border: '1px solid #e5e7eb' }} />}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: selected ? 600 : 400, color: selected ? '#c2610c' : '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>R$ {parseFloat(p.price).toFixed(2).replace('.', ',')} · {p.Category?.name || ''}</div>
                    </div>
                  </label>
                );
              })}
          </div>
        </div>

        <div className="admin-section" style={{ marginBottom: 20 }}>
          <div className="admin-section-header">
            <h2 className="admin-section-title">Modo Manutenção</h2>
          </div>
          <div className="form-group">
            <label className="form-check-label" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14 }}>
              <input type="checkbox" checked={form.maintenance_mode === 'true'} onChange={e => set('maintenance_mode', e.target.checked ? 'true' : 'false')} />
              Ativar modo manutenção (exibe aviso na loja)
            </label>
          </div>
          <div className="form-group">
              <label className="form-label">Mensagem de Manutenção</label>
            <textarea className="form-control" rows={2} value={form.maintenance_message || ''} onChange={e => set('maintenance_message', e.target.value)} />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn-admin primary" disabled={saving || loading}>
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
