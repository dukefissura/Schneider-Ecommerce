import { useCallback, useEffect, useRef, useState } from 'react';
import { CaretDoubleLeft, CaretDoubleRight, List } from '@phosphor-icons/react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AdminLayout.css';
import './admin/admin-comum.css';
import useDocumentTitle from '../utils/useDocumentTitle';
import useAvisoPedidoPago, { atualizarTitulo, marcarPedidosComoVistos } from '../utils/useAvisoPedidoPago';
import useAtalhosAdmin, { ATALHOS } from '../utils/useAtalhosAdmin';
import useIsMobile from '../utils/useIsMobile';
import BuscaGlobal from './admin/BuscaGlobal';
import Modal from './ui/Modal';

const Icon = ({ d, size = 18 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {Array.isArray(d) ? d.map((path, i) => <path key={i} d={path} />) : <path d={d} />}
  </svg>
);

const navItems = [
  {
    path: '/admin', label: 'Painel', exact: true,
    icon: <Icon d={['M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10']} />,
  },
  {
    path: '/admin/orders', label: 'Pedidos',
    icon: <Icon d={['M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2', 'M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2', 'M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2', 'M9 12h6M9 16h4']} />,
  },
  {
    path: '/admin/products', label: 'Produtos',
    icon: <Icon d={['M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z', 'M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12']} />,
  },
  {
    path: '/admin/categories', label: 'Categorias',
    icon: <Icon d={['M4 6h16M4 12h16M4 18h7']} />,
  },
  {
    path: '/admin/customers', label: 'Clientes',
    icon: <Icon d={['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M23 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75']} />,
  },
  {
    path: '/admin/coupons', label: 'Cupons',
    icon: <Icon d={['M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z', 'M7 7h.01']} />,
  },
  {
    path: '/admin/shipping', label: 'Frete',
    icon: <Icon d={['M1 3h15v13H1z', 'M16 8h4l3 3v5h-7V8z', 'M5.5 21a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M18.5 21a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z']} />,
  },
  {
    path: '/admin/stock', label: 'Estoque',
    icon: <Icon d={['M5 8h14M5 8a2 2 0 1 0 0-4h14a2 2 0 1 0 0 4M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8m-9 4h4']} />,
  },
  {
    path: '/admin/banners', label: 'Banners',
    icon: <Icon d={['M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z', 'M4 22v-7']} />,
  },
  {
    path: '/admin/reviews', label: 'Avaliações',
    icon: <Icon d={['M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z']} />,
  },
  {
    path: '/admin/reports', label: 'Relatórios',
    icon: <Icon d={['M18 20V10', 'M12 20V4', 'M6 20v-6']} />,
  },
  {
    path: '/admin/settings', label: 'Configurações',
    icon: <Icon d={['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z']} />,
  },
  {
    path: '/admin/managers', label: 'Administradores',
    icon: <Icon d={['M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M8.5 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M20 8v6', 'M23 11h-6']} />,
  },
  {
    path: '/admin/activity', label: 'Atividade',
    icon: <Icon d={['M12 20h9', 'M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z']} />,
  },
  {
    path: '/admin/ui', label: 'Componentes',
    icon: <Icon d={['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M14 14h7v7h-7z', 'M3 14h7v7H3z']} />,
  },
];

const GRUPOS = [
  { rotulo: 'Vendas', caminhos: ['/admin', '/admin/orders', '/admin/customers', '/admin/reports'] },
  { rotulo: 'Catálogo', caminhos: ['/admin/products', '/admin/categories', '/admin/stock', '/admin/reviews'] },
  { rotulo: 'Loja', caminhos: ['/admin/coupons', '/admin/shipping', '/admin/banners', '/admin/settings'] },
  { rotulo: 'Sistema', caminhos: ['/admin/managers', '/admin/activity', '/admin/ui'] },
];
const itemPorCaminho = Object.fromEntries(navItems.map((i) => [i.path, i]));

export default function AdminLayout({ children, title }) {
  useDocumentTitle(title ? `${title} — Admin` : 'Admin');
  const location  = useLocation();
  const navigate  = useNavigate();
  const { logout } = useAuth();
  // collapsed = sidebar retraída (só ícones), mobileOpen = gaveta mobile
  const [collapsed, setCollapsed]   = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const contentRef = useRef(null);
  const isMobile = useIsMobile();
  // Na gaveta o menu sempre mostra os nomes: "recolhido" só existe no desktop.
  const recolhido = collapsed && !isMobile;
  const abrirMenuRef = useRef(null);
  const menuRef = useRef(null);

  // A gaveta se comporta como diálogo: Esc fecha, o foco entra e volta ao botão.
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const botao = abrirMenuRef.current;
    menuRef.current?.querySelector('a, button')?.focus();
    const aoTeclar = (e) => { if (e.key === 'Escape') setMobileOpen(false); };
    window.addEventListener('keydown', aoTeclar);
    return () => {
      window.removeEventListener('keydown', aoTeclar);
      // Só depois de o React tirar o `inert`, senão o foco não pousa no botão.
      requestAnimationFrame(() => botao?.focus());
    };
  }, [mobileOpen]);

  // Girar o tablet para além de 768px esconde a gaveta; sem isto o conteúdo
  // ficaria `inert`, sem nenhum jeito visível de sair.
  useEffect(() => { if (!isMobile) setMobileOpen(false); }, [isMobile]);

  const buscaRef = useRef(null);
  const [ajuda, setAjuda] = useState(false);
  const focarBusca = useCallback(() => buscaRef.current?.focus(), []);
  const mostrarAjuda = useCallback(() => setAjuda(true), []);
  useAtalhosAdmin({ focarBusca, navegar: navigate, mostrarAjuda });

  const verPedidosPagos = useCallback(() => navigate('/admin/orders?pagamento=completed'), [navigate]);
  useAvisoPedidoPago(verPedidosPagos);
  // Abriu a lista de pedidos: o "(n)" do título já foi visto. Nas outras
  // telas, reaplica o "(n)" que o useDocumentTitle acabou de apagar.
  useEffect(() => {
    if (location.pathname === '/admin/orders') marcarPedidosComoVistos();
    else atualizarTitulo();
  }, [location.pathname, title]);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;

    const applyMobileTableLabels = () => {
      const tables = root.querySelectorAll('.admin-table');

      tables.forEach((table) => {
        const headers = Array.from(table.querySelectorAll('thead th')).map((th) =>
          (th.textContent || '').trim() || 'Campo'
        );

        table.querySelectorAll('tbody tr').forEach((row) => {
          Array.from(row.children).forEach((cell, index) => {
            if (cell.tagName === 'TD') {
              cell.setAttribute('data-label', headers[index] || `Campo ${index + 1}`);
            }
          });
        });
      });
    };

    applyMobileTableLabels();

    const observer = new MutationObserver(() => {
      applyMobileTableLabels();
    });

    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
    };
  }, [location.pathname]);

  const isActive = (item) =>
    item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className={`admin-layout${recolhido ? ' sidebar-collapsed' : ''}`}>
      {mobileOpen && <div className="admin-overlay" onClick={() => setMobileOpen(false)} />}

      <aside ref={menuRef} className={`admin-sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="admin-sidebar-topo">
          {!recolhido && <span className="admin-marca">Schneider</span>}
          <button
            type="button"
            className="admin-sidebar-toggle"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={recolhido ? 'Expandir menu' : 'Retrair menu'}
            aria-expanded={!recolhido}
            title={recolhido ? 'Expandir menu' : 'Retrair menu'}
          >
            {recolhido ? <CaretDoubleRight size={16} aria-hidden="true" /> : <CaretDoubleLeft size={16} aria-hidden="true" />}
          </button>
        </div>

        <nav className="admin-nav" aria-label="Menu do painel">
          {GRUPOS.map((grupo) => (
            <div key={grupo.rotulo} className="admin-nav-grupo" role="group" aria-label={grupo.rotulo}>
              {!recolhido && <p className="admin-nav-label" aria-hidden="true">{grupo.rotulo}</p>}
              {grupo.caminhos.map((c) => itemPorCaminho[c]).map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`admin-nav-item ${isActive(item) ? 'active' : ''}`}
                  aria-current={isActive(item) ? 'page' : undefined}
                  aria-label={recolhido ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  title={recolhido ? item.label : undefined}
                >
                  <span className="admin-nav-icon">{item.icon}</span>
                  {!recolhido && <span className="admin-nav-label-text">{item.label}</span>}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-nav-item" aria-label={recolhido ? 'Ver loja' : undefined} title={recolhido ? 'Ver loja' : undefined}>
            <span className="admin-nav-icon">
              <Icon d={['M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z']} />
            </span>
            {!recolhido && <span className="admin-nav-label-text">Ver loja</span>}
          </Link>
          <button type="button" className="admin-nav-item" onClick={handleLogout} aria-label={recolhido ? 'Sair' : undefined} title={recolhido ? 'Sair' : undefined}>
            <span className="admin-nav-icon">
              <Icon d={['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9']} />
            </span>
            {!recolhido && <span className="admin-nav-label-text">Sair</span>}
          </button>
        </div>
      </aside>

      <div className="admin-main" inert={mobileOpen || undefined}>
        <header className="admin-topbar">
          <button ref={abrirMenuRef} type="button" className="admin-menu-toggle" onClick={() => setMobileOpen(true)} aria-label="Abrir menu" aria-expanded={mobileOpen}><List size={20} aria-hidden="true" /></button>
          <h1 className="admin-page-title">{title}</h1>
          <BuscaGlobal ref={buscaRef} />
          <div className="admin-topbar-right">
            <button type="button" className="admin-atalhos" onClick={mostrarAjuda} aria-label="Atalhos de teclado" title="Atalhos de teclado (?)">?</button>
          </div>
        </header>

        {/* div, não <main>: o App já envolve tudo num <main id="conteudo">. */}
        <div className="admin-content" ref={contentRef}>
          {children}
        </div>

        <Modal open={ajuda} onClose={() => setAjuda(false)} size="sm" title="Atalhos de teclado">
          <dl className="admin-atalhos-lista">
            {ATALHOS.map((a) => (
              <div key={a.teclas}>
                <dt>{a.teclas.split(' ').map((t) => <kbd key={t}>{t}</kbd>)}</dt>
                <dd>{a.faz}</dd>
              </div>
            ))}
          </dl>
        </Modal>
      </div>
    </div>
  );
}
