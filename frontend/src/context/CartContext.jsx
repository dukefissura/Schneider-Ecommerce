import { createContext, useState, useEffect, useCallback, useContext, useMemo, useRef } from 'react';
import { AuthContext } from './AuthContext';
import api from '../services/api';
import {
  adicionarItem,
  aplicarCatalogo,
  contarItens,
  definirQuantidade,
  itensCompraveis,
  mesclarCarrinhos,
  normalizarItem,
  paraServidor,
  subtotal,
} from '../utils/cartItems';

export const CartContext = createContext();

/* O visitante agora tem carrinho. Antes `addToCart` saia com
   `if (!user?.id) return;` — o botao "Adicionar" nao fazia nada para quem nao
   estava logado, o maior vazamento de conversao da loja.

   Onde o carrinho mora:
   - visitante: so no localStorage (`cart_guest`);
   - logado: no servidor (GET/PUT /api/cart), com o localStorage como copia
     para desenhar a tela sem esperar a rede.
   Ao logar, o carrinho de visitante e SOMADO ao da conta e apagado. */
const CHAVE_VISITANTE = 'cart_guest';
const chaveDoUsuario = (id) => `cart_${id}`;
// Marca alteracao local ainda nao confirmada pelo servidor. Na proxima carga
// a copia local vence — sem isso uma edicao feita offline se perderia.
const chavePendente = (id) => `cart_pending_${id}`;
const ATRASO_SINCRONIA_MS = 800;

function ler(chave) {
  try {
    const bruto = localStorage.getItem(chave);
    const lista = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(lista) ? lista.filter((i) => i && i.id) : [];
  } catch {
    return [];
  }
}

function gravar(chave, valor) {
  try {
    if (valor === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, typeof valor === 'string' ? valor : JSON.stringify(valor));
  } catch {
    // localStorage cheio ou bloqueado: o carrinho segue em memoria.
  }
}

/** Base do carrinho logado a partir do servidor e da copia local. */
function baseDoUsuario(doServidor, local, pendente) {
  if (!pendente) {
    // Servidor e a verdade; da copia local so aproveita o preco de quando o
    // item entrou no carrinho, para o aviso de "preco mudou".
    return doServidor.map((p) => ({
      ...normalizarItem(p, p.quantity),
      priceAtAdd: local.find((i) => i.id === p.id)?.priceAtAdd ?? p.price,
    }));
  }
  // Havia alteracao local nao enviada: vale a lista local, com preco e
  // estoque atualizados para o que o servidor conhece.
  const noServidor = new Set(doServidor.map((p) => p.id));
  return [
    ...aplicarCatalogo(local.filter((i) => noServidor.has(i.id)), doServidor),
    ...local.filter((i) => !noServidor.has(i.id)),
  ];
}

export const CartProvider = ({ children }) => {
  const { user, loading: authLoading } = useContext(AuthContext);
  const userId = user?.id || null;

  const [cartItems, setCartItems] = useState(() => ler(CHAVE_VISITANTE));
  // Espelho sincrono do estado: addToCart precisa devolver quantas unidades
  // entraram, e o updater do setState nao roda necessariamente na hora.
  const itensRef = useRef(cartItems);
  // Dono da lista em memoria. Enquanto a autenticacao nao resolve e null, e
  // nada e gravado — senao o carrinho de visitante iria para a conta (ou o
  // contrario) no meio da troca.
  const [dono, setDono] = useState(null);
  const [sincronizado, setSincronizado] = useState(false);
  const [removidos, setRemovidos] = useState([]);
  const timerSincronia = useRef(null);
  const ultimoEnviado = useRef(null);

  const substituir = useCallback((proximos) => {
    itensRef.current = proximos;
    setCartItems(proximos);
  }, []);

  // Carga quando a identidade muda (visitante <-> usuario).
  useEffect(() => {
    if (authLoading) return;
    let cancelado = false;
    setSincronizado(false);
    clearTimeout(timerSincronia.current);

    const carregar = async () => {
      if (!userId) {
        const visitante = ler(CHAVE_VISITANTE);
        substituir(visitante);
        setDono(CHAVE_VISITANTE);
        if (visitante.length === 0) return;
        try {
          const { data } = await api.post('/cart/preview', { items: paraServidor(visitante) }, { semProgresso: true });
          if (cancelado) return;
          substituir(aplicarCatalogo(itensRef.current, data.items || []));
          setRemovidos(data.unavailable || []);
        } catch {
          // Sem rede: fica com a copia local; o pedido confere tudo de novo.
        }
        return;
      }

      const local = ler(chaveDoUsuario(userId));
      const visitante = ler(CHAVE_VISITANTE);
      const pendente = localStorage.getItem(chavePendente(userId)) === '1';

      // Desenha ja com o que existe localmente enquanto o servidor responde.
      substituir(mesclarCarrinhos(local, visitante));
      setDono(chaveDoUsuario(userId));

      try {
        const { data } = await api.get('/cart');
        if (cancelado) return;
        const doServidor = data.items || [];
        const final = mesclarCarrinhos(baseDoUsuario(doServidor, local, pendente), visitante);

        substituir(final);
        setRemovidos(data.unavailable || []);

        const payload = JSON.stringify(paraServidor(final));
        if (visitante.length > 0 || pendente) {
          await api.put('/cart', { items: paraServidor(final) });
          gravar(chavePendente(userId), null);
        }
        ultimoEnviado.current = payload;
        // So agora o carrinho de visitante pode sumir: ele ja esta na conta.
        gravar(CHAVE_VISITANTE, null);
      } catch {
        // Servidor fora: segue com a copia local e reenvia na proxima
        // alteracao. O visitante continua no localStorage ate o servidor
        // confirmar que recebeu.
        gravar(chavePendente(userId), '1');
      } finally {
        if (!cancelado) setSincronizado(true);
      }
    };

    carregar();
    return () => { cancelado = true; };
  }, [authLoading, userId, substituir]);

  // Copia local + envio ao servidor com debounce.
  useEffect(() => {
    if (!dono) return;
    gravar(dono, cartItems);
    if (!userId || !sincronizado) return;

    const payload = JSON.stringify(paraServidor(cartItems));
    if (payload === ultimoEnviado.current) return;

    gravar(chavePendente(userId), '1');
    clearTimeout(timerSincronia.current);
    timerSincronia.current = setTimeout(async () => {
      try {
        await api.put('/cart', { items: paraServidor(cartItems) }, { semProgresso: true });
        ultimoEnviado.current = payload;
        gravar(chavePendente(userId), null);
        gravar(CHAVE_VISITANTE, null);
      } catch {
        // Continua marcado como pendente; a proxima carga reenvia.
      }
    }, ATRASO_SINCRONIA_MS);
  }, [cartItems, dono, userId, sincronizado]);

  // Nao deixa um PUT agendado disparar depois de desmontar.
  useEffect(() => () => clearTimeout(timerSincronia.current), []);

  /**
   * Adiciona ao carrinho. Devolve quantas unidades entraram de fato — pode
   * ser menos que o pedido (ou zero) por causa do estoque, e a tela avisa.
   */
  const addToCart = useCallback((produto, quantidade) => {
    if (!produto || !produto.id) {
      console.error('addToCart: produto inválido ou sem id');
      return 0;
    }
    const r = adicionarItem(itensRef.current, produto, quantidade ?? produto.quantity ?? 1);
    if (r.added > 0) substituir(r.items);
    return r.added;
  }, [substituir]);

  const removeFromCart = useCallback((productId) => {
    substituir(itensRef.current.filter((i) => i.id !== productId));
  }, [substituir]);

  const updateQuantity = useCallback((productId, quantidade) => {
    substituir(definirQuantidade(itensRef.current, productId, quantidade));
  }, [substituir]);

  /** Recoloca um item removido (o "Desfazer" do aviso), na posicao original. */
  const restoreItem = useCallback((item, posicao) => {
    if (!item?.id || itensRef.current.some((i) => i.id === item.id)) return;
    const lista = [...itensRef.current];
    lista.splice(Number.isInteger(posicao) ? posicao : lista.length, 0, item);
    substituir(lista);
  }, [substituir]);

  const clearCart = useCallback(() => substituir([]), [substituir]);

  const dismissRemovedNotice = useCallback(() => setRemovidos([]), []);

  // Total considera so o que pode ser comprado: item esgotado fica visivel
  // no carrinho, mas fora da conta e do pedido.
  const compraveis = useMemo(() => itensCompraveis(cartItems), [cartItems]);
  const getTotal = useCallback(() => subtotal(compraveis), [compraveis]);
  const getItemCount = useCallback(() => contarItens(cartItems), [cartItems]);

  const value = useMemo(() => ({
    cartItems,
    purchasableItems: compraveis,
    removedProductIds: removidos,
    isSynced: !userId || sincronizado,
    addToCart,
    removeFromCart,
    updateQuantity,
    restoreItem,
    clearCart,
    getTotal,
    getItemCount,
    dismissRemovedNotice,
  }), [cartItems, compraveis, removidos, userId, sincronizado, addToCart, removeFromCart,
    updateQuantity, restoreItem, clearCart, getTotal, getItemCount, dismissRemovedNotice]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
