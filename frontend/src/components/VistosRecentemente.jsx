import { useEffect, useState } from 'react';
import api from '../services/api';
import ProductCard from './ProductCard';
import useAddToCart from '../utils/useAddToCart';
import { lerVistos, limparVistos } from '../utils/vistos';
import './VistosRecentemente.css';

/**
 * "Vistos por você": os últimos produtos abertos neste aparelho, com preço e
 * estoque buscados agora (só os ids ficam guardados). Some quando não há
 * nada além do produto atual ou quando o cliente limpa.
 */
export default function VistosRecentemente({ excluir }) {
  const [produtos, setProdutos] = useState([]);
  const adicionarAoCarrinho = useAddToCart();

  useEffect(() => {
    const ids = lerVistos().filter((id) => id !== Number(excluir)).slice(0, 8);
    if (ids.length === 0) { setProdutos([]); return undefined; }
    let ativo = true;
    api.get('/products', { params: { ids: ids.join(','), limit: ids.length }, semProgresso: true })
      .then(({ data }) => {
        if (!ativo) return;
        const porId = new Map((data?.data || []).map((p) => [p.id, p]));
        setProdutos(ids.map((id) => porId.get(id)).filter(Boolean).slice(0, 4));
      })
      .catch(() => ativo && setProdutos([]));
    return () => { ativo = false; };
  }, [excluir]);

  if (produtos.length === 0) return null;

  return (
    <section className="vr" aria-labelledby="vr-titulo">
      <div className="vr-topo">
        <h2 id="vr-titulo">Vistos por você</h2>
        <button type="button" className="vr-limpar" onClick={() => { limparVistos(); setProdutos([]); }}>
          Limpar
        </button>
      </div>
      <div className="vr-grade">
        {produtos.map((p) => <ProductCard key={p.id} product={p} onAddToCart={adicionarAoCarrinho} />)}
      </div>
    </section>
  );
}
