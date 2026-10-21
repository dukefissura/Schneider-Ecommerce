import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { toast } from '../components/ui/feedback';
import { flyToCart } from './flyToCart';

/**
 * "Adicionar ao carrinho" com o mesmo retorno visual em toda a loja: card da
 * listagem, home, 404 e pagina do produto.
 *
 * - entrou: miniatura voa ate o carrinho e aviso com "Ver carrinho";
 * - o estoque limitou: avisa quantas entraram;
 * - nao entrou nada: diz que o estoque ja esta todo no carrinho, em vez de
 *   fingir que adicionou.
 *
 * A regra (somar, limitar ao estoque) continua no CartContext; aqui e so a
 * resposta para a pessoa.
 *
 * @returns {(produto: object, quantidade?: number, origem?: HTMLElement) => number}
 *          unidades que entraram
 */
export default function useAddToCart() {
  const { addToCart } = useCart();
  const navigate = useNavigate();

  return useCallback((produto, quantidade = 1, origem = null) => {
    const pedido = Math.max(1, parseInt(quantidade, 10) || 1);
    const entraram = addToCart(produto, pedido);

    if (entraram === 0) {
      toast.warning(`Você já tem no carrinho todo o estoque de ${produto.name}.`, {
        action: { label: 'Ver carrinho', onClick: () => navigate('/cart') },
      });
      return 0;
    }

    flyToCart(origem);
    const texto = entraram < pedido
      ? `Só havia ${entraram} em estoque: ${entraram}x ${produto.name} no carrinho.`
      : `${entraram > 1 ? `${entraram}x ` : ''}${produto.name} no carrinho.`;
    toast.success(texto, {
      action: { label: 'Ver carrinho', onClick: () => navigate('/cart') },
      secondaryAction: { label: 'Continuar', onClick: () => {} },
    });
    return entraram;
  }, [addToCart, navigate]);
}
