import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CaretRight, House, Info, Package, ShieldCheck, SignOut, Storefront, User, X } from '@phosphor-icons/react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { resolveAxis } from '../utils/useSwipe';
import './MobileDrawer.css';

const NAV_ITEMS = [
  { to: '/', icon: <House />, label: 'Início' },
  { to: '/products', icon: <Storefront />, label: 'Produtos' },
  { to: '/sobre', icon: <Info />, label: 'Sobre Nós' },
];

const USER_ITEMS = [
  { to: '/profile', icon: <User />, label: 'Minha Conta' },
  { to: '/my-orders', icon: <Package />, label: 'Meus Pedidos' },
];

const SKELETON_ROWS = 6;

/* Faixa a partir da borda direita da tela em que o toque inicia o gesto de
   abrir.

   ATENCAO: esta faixa disputa espaco com os gestos do proprio sistema — no
   Android com navegacao por gestos a borda e o "voltar", no iOS e o avancar
   do Safari. Quando o sistema reivindica o toque, a pagina nao recebe o
   touchstart (ou recebe um touchcancel logo em seguida) e nao ha
   preventDefault que resolva: gesto de sistema nao e cancelavel pela pagina.
   Ou seja, abrir por arrasto pode simplesmente nao funcionar em parte dos
   aparelhos. E um atalho, nao o caminho principal — abrir pelo botao do
   cabecalho continua sendo o que sempre funciona. */
const EDGE_ZONE = 24;

/* Fracao da largura do painel que o dedo precisa percorrer para o gesto
   completar. Abaixo disso o painel volta de onde veio. */
const COMMIT_RATIO = 0.4;

/* Velocidade (px/ms) que completa o gesto mesmo sem atingir a distancia —
   e o que faz um peteleco curto e rapido funcionar. */
const FLICK_VELOCITY = 0.45;

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
}

export default function MobileDrawer({ isOpen, onClose, onOpen }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoriesFailed, setCategoriesFailed] = useState(false);

  const drawerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const lastFocusedRef = useRef(null);
  /* onClose chega como arrow function nova a cada render do App. Guardado em
     ref para o efeito de teclado nao remontar (e roubar o foco) a cada
     re-render da pagina. */
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  const overlayRef = useRef(null);
  const dragRef = useRef(null);
  /* Fica fora do efeito de propósito. Completar o gesto muda isOpen, o que
     re-roda o efeito: se o timer morresse no cleanup, o transform inline
     nunca sairia do painel e ele deixaria de abrir na vez seguinte. */
  const settleTimerRef = useRef(null);

  useEffect(() => {
    api.get('/categories').then(r => {
      const raw = Array.isArray(r.data) ? r.data : (r.data?.data || []);
      setCategories(raw.filter(c => c && c.name));
    }).catch(() => {
      /* Antes o erro era engolido em silencio. Com o esqueleto isso ficou pior:
         seis linhas piscando que resolvem em nada, sem explicacao. */
      setCategoriesFailed(true);
    }).finally(() => setLoadingCategories(false));
  }, []);

  useEffect(() => { onClose(); }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  /* O painel se declara aria-modal, entao precisa se comportar como modal:
     fecha no Esc, prende o Tab dentro dele, tira o resto da pagina do alcance
     e devolve o foco a quem o abriu.

     O inert no app-shell e o que de fato honra o aria-modal — sozinho, o
     atributo nao e respeitado de forma consistente pelos leitores de tela, e
     o cursor virtual continuava percorrendo o catalogo atras do menu. Ele so
     funciona porque o painel e renderizado em portal no body: dentro do
     app-shell, ficaria inerte junto com o fundo. */
  useEffect(() => {
    if (!isOpen) return;

    const shell = document.querySelector('.app-shell');
    lastFocusedRef.current = document.activeElement;
    shell?.setAttribute('inert', '');
    closeBtnRef.current?.focus();

    const handleKeyDown = e => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusables = drawerRef.current?.querySelectorAll('a[href], button:not([disabled])');
      if (!focusables?.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      /* Devolve o fundo antes de mirar o foco: enquanto o app-shell estiver
         inerte, o elemento de origem nao aceita focus(). */
      shell?.removeAttribute('inert');
      /* Quando o menu fecha porque um link dele navegou, o elemento que o
         abriu pode ja ter saido do DOM — focar um no solto joga o foco para
         o <body> e perde a posicao do teclado. */
      const origin = lastFocusedRef.current;
      if (origin && document.contains(origin)) origin.focus?.();
    };
  }, [isOpen]);

  /* Arraste do painel.
     Aberto: puxar para a direita fecha. Fechado: puxar a partir da borda
     direita da tela abre. Nos dois casos o painel acompanha o dedo e so
     completa o movimento se o gesto passar da metade do caminho ou vier
     rapido o bastante.

     O transform vai direto no no do DOM, sem passar por estado do React: um
     re-render por frame de toque derrubaria o gesto para bem abaixo de 60fps. */
  useEffect(() => {
    const panel = drawerRef.current;
    if (!panel) return;

    const wipeInline = () => {
      clearTimeout(settleTimerRef.current);
      panel.style.transform = '';
      panel.style.transition = '';
      if (overlayRef.current) {
        overlayRef.current.style.opacity = '';
        overlayRef.current.style.transition = '';
      }
    };

    /* isOpen acabou de mudar, entao a classe ja expressa a posicao final e as
       regras inline do gesto anterior podem sair agora. Se um settle estava em
       curso, o destino dele e o mesmo que a classe produz — a transicao segue
       sem salto. E o que impede o transform inline de sobreviver ao gesto e
       travar a abertura seguinte. */
    wipeInline();
    if (!isOpen) delete panel.dataset.gesture;

    /* Recebe a largura de quem chama em vez de reler: getBoundingClientRect e
       leitura de layout, e ela acontecia duas vezes por touchmove — uma aqui e
       outra no handleMove logo antes. A largura do painel nao muda durante um
       arrasto, entao e medida uma vez no inicio do gesto. */
    const paint = (x, w) => {
      /* Cancela a limpeza pendente do gesto anterior: sem isto ela dispararia
         no meio deste arrasto e o painel saltaria para a posicao da classe. */
      clearTimeout(settleTimerRef.current);
      panel.style.transition = 'none';
      panel.style.transform = `translateX(${x}px)`;
      if (overlayRef.current) {
        overlayRef.current.style.transition = 'none';
        overlayRef.current.style.opacity = String(Math.max(0, Math.min(1, 1 - x / w)));
      }
    };

    /* Le a duracao real da transicao em vez de repetir o valor do token: sob
       prefers-reduced-motion o CSS derruba para 1ms, e um numero fixo aqui
       deixaria as regras inline penduradas muito depois do fim do movimento. */
    const settleDuration = () => {
      const declared = getComputedStyle(panel).transitionDuration.split(',')[0];
      return (parseFloat(declared) || 0.3) * 1000 + 40;
    };

    /* Devolve a transicao do CSS e manda o painel ao destino. Quando o gesto
       completa, quem limpa as regras inline e o proprio efeito, que re-roda
       com o novo isOpen; o timer abaixo cobre o caso de voltar atras, em que
       nenhum estado muda. */
    const settle = (targetX, commit) => {
      clearTimeout(settleTimerRef.current);
      panel.style.transition = '';
      panel.style.transform = `translateX(${targetX}px)`;
      if (overlayRef.current) {
        overlayRef.current.style.transition = '';
        overlayRef.current.style.opacity = targetX > 0 ? '0' : '1';
      }
      commit?.();
      settleTimerRef.current = setTimeout(wipeInline, settleDuration());
    };

    const handleMove = e => {
      const drag = dragRef.current;
      if (!drag || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const dx = touch.clientX - drag.startX;
      const dy = touch.clientY - drag.startY;

      if (drag.axis === null) {
        const axis = resolveAxis(dx, dy);
        if (axis === null) return;
        /* Movimento vertical pertence a rolagem da lista: solta o gesto. */
        if (axis === 'y') {
          stopDrag();
          return;
        }
        drag.axis = 'x';
      }

      /* Amostra deslizante de ~80ms para a velocidade. Medida sobre o gesto
         inteiro, um arrasto lento terminado em peteleco nao era detectado, e
         um arrasto rapido que parava no fim ainda contava como peteleco. */
      const now = performance.now();
      if (now - drag.sampleAt >= 80) {
        drag.sampleDx = drag.dx;
        drag.sampleAt = now;
      }
      drag.dx = dx;
      drag.lastAt = now;

      /* So bloqueia a rolagem depois que o eixo horizontal ficou decidido. */
      if (e.cancelable) e.preventDefault();

      const w = drag.width;
      paint(drag.mode === 'close'
        ? Math.max(0, Math.min(w, dx))
        : Math.max(0, Math.min(w, w + dx)), w);
    };

    const handleEnd = () => {
      const drag = dragRef.current;
      stopDrag();
      if (!drag || drag.axis !== 'x') return;

      const w = drag.width;
      const sign = drag.mode === 'close' ? 1 : -1;
      const traveled = sign * drag.dx;
      const velocity = (sign * (drag.dx - drag.sampleDx)) / Math.max(1, drag.lastAt - drag.sampleAt);
      const commit = traveled > w * COMMIT_RATIO || velocity > FLICK_VELOCITY;

      if (drag.mode === 'close') {
        settle(commit ? w : 0, commit ? onCloseRef.current : null);
      } else {
        if (commit) panel.dataset.gesture = 'true';
        settle(commit ? 0 : w, commit ? onOpenRef.current : null);
      }
    };

    /* Interrupcao do sistema (ligacao, central de notificacoes) devolve o
       painel de onde ele veio. Antes caia no mesmo caminho do touchend, ou
       seja, uma ligacao no meio do gesto completava o movimento. */
    const handleCancel = () => {
      const drag = dragRef.current;
      stopDrag();
      if (!drag || drag.axis !== 'x') return;
      settle(drag.mode === 'close' ? 0 : drag.width, null);
    };

    function stopDrag() {
      dragRef.current = null;
      document.removeEventListener('touchmove', handleMove, { passive: false });
      document.removeEventListener('touchend', handleEnd);
      document.removeEventListener('touchcancel', handleCancel);
    }

    const handleStart = e => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];

      let mode = null;
      if (isOpen && panel.contains(e.target)) mode = 'close';
      else if (!isOpen && touch.clientX >= window.innerWidth - EDGE_ZONE) mode = 'open';
      if (!mode) return;

      const now = performance.now();
      dragRef.current = {
        mode,
        startX: touch.clientX,
        startY: touch.clientY,
        dx: 0,
        axis: null,
        sampleDx: 0,
        sampleAt: now,
        lastAt: now,
        /* Medida uma vez por gesto: getBoundingClientRect e leitura de layout,
           e a largura do painel nao muda enquanto o dedo esta na tela. */
        width: panel.getBoundingClientRect().width || 1,
      };

      /* Os listeners de movimento so existem durante o gesto: um touchmove
         nao-passivo permanente no document tiraria a rolagem otimizada do
         site inteiro. */
      document.addEventListener('touchmove', handleMove, { passive: false });
      document.addEventListener('touchend', handleEnd);
      document.addEventListener('touchcancel', handleCancel);
    };

    document.addEventListener('touchstart', handleStart, { passive: true });
    return () => {
      document.removeEventListener('touchstart', handleStart);
      /* Se isOpen mudar de fora no meio do gesto (uma navegacao, por
         exemplo), o painel ficaria parado com transform inline e sem nenhuma
         limpeza agendada. */
      if (dragRef.current) wipeInline();
      stopDrag();
    };
  }, [isOpen]);

  /* Só na desmontagem: enquanto o componente vive, o timer precisa sobreviver
     ao re-registro do efeito acima. */
  useEffect(() => () => clearTimeout(settleTimerRef.current), []);

  const handleLogout = () => { logout(); navigate('/'); };

  const activeCategoryId = new URLSearchParams(location.search).get('categoryId');

  /* Portal no body: o painel precisa ficar FORA do .app-shell para que o
     shell inteiro possa receber `inert` enquanto o menu esta aberto. */
  return createPortal(
    <>
      <div ref={overlayRef} className={`mobile-drawer-overlay${isOpen ? ' open' : ''}`} onClick={onClose} aria-hidden="true" />

      <aside
        ref={drawerRef}
        className={`mobile-drawer${isOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navegação"
        inert={!isOpen}
      >

        {/* Header */}
        <header className="mobile-drawer-header">
          <Link to="/" className="mobile-drawer-logo-link">
            <img src="/logo-ferragem-schneider.png" alt="Ferragem Schneider" className="mobile-drawer-logo" />
          </Link>
          <button ref={closeBtnRef} className="mobile-drawer-close" onClick={onClose} aria-label="Fechar menu">
            <X />
          </button>
        </header>

        {/* User block */}
        {user ? (
          <div className="mobile-drawer-user">
            <div className="mobile-drawer-avatar" aria-hidden="true">
              {getInitials(user.name || user.email)}
            </div>
            <div className="mobile-drawer-user-info">
              <span className="mobile-drawer-user-name">{user.name || 'Usuário'}</span>
              <span className="mobile-drawer-user-email">{user.email}</span>
            </div>
          </div>
        ) : (
          <div className="mobile-drawer-guest">
            <div className="mobile-drawer-guest-text">
              <span>Bem-vindo</span>
              <p>Entre para acompanhar pedidos e finalizar a compra mais rápido</p>
            </div>
            <div className="mobile-drawer-guest-btns">
              <Link to="/login" className="mobile-drawer-btn-login">Entrar</Link>
              <Link to="/register" className="mobile-drawer-btn-register">Criar conta</Link>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="mobile-drawer-nav" aria-busy={loadingCategories || undefined}>
          <p className="mobile-drawer-section-label">Navegação</p>
          {NAV_ITEMS.map(item => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`mobile-drawer-item${isActive ? ' active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="mobile-drawer-item-icon">
                  {item.icon}
                </span>
                <span className="mobile-drawer-item-label">{item.label}</span>
                <CaretRight className="mobile-drawer-item-arrow" aria-hidden="true" />
              </Link>
            );
          })}

          {(loadingCategories || categoriesFailed || categories.length > 0) && (
            <p className="mobile-drawer-section-label">Departamentos</p>
          )}

          {categoriesFailed && (
            <p className="mobile-drawer-nav-error">
              Não foi possível carregar os departamentos.
            </p>
          )}

          {loadingCategories
            ? Array.from({ length: SKELETON_ROWS }, (_, i) => (
                <div key={i} className="mobile-drawer-skeleton" aria-hidden="true" />
              ))
            : categories.map(cat => {
                const isActive = String(cat.id) === activeCategoryId;
                return (
                  <Link
                    key={cat.id}
                    to={`/products?categoryId=${cat.id}`}
                    className={`mobile-drawer-item mobile-drawer-item--department${isActive ? ' active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="mobile-drawer-item-label">{cat.name}</span>
                    <CaretRight className="mobile-drawer-item-arrow" aria-hidden="true" />
                  </Link>
                );
              })}

          {user && (
            <>
              <p className="mobile-drawer-section-label">Minha Conta</p>
              {USER_ITEMS.map(item => {
                const isActive = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`mobile-drawer-item${isActive ? ' active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="mobile-drawer-item-icon">
                      {item.icon}
                    </span>
                    <span className="mobile-drawer-item-label">{item.label}</span>
                    <CaretRight className="mobile-drawer-item-arrow" aria-hidden="true" />
                  </Link>
                );
              })}
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`mobile-drawer-item${location.pathname.startsWith('/admin') ? ' active' : ''}`}
                  aria-current={location.pathname.startsWith('/admin') ? 'page' : undefined}
                >
                  <span className="mobile-drawer-item-icon">
                    <ShieldCheck />
                  </span>
                  <span className="mobile-drawer-item-label">Painel Admin</span>
                  <CaretRight className="mobile-drawer-item-arrow" aria-hidden="true" />
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Footer */}
        <footer className="mobile-drawer-footer">
          {user && (
            <button className="mobile-drawer-logout-btn" onClick={handleLogout}>
              <SignOut />
              Sair da conta
            </button>
          )}
          <p className="mobile-drawer-footer-brand">Ferragem Schneider © 2026</p>
        </footer>

      </aside>
    </>,
    document.body
  );
}
