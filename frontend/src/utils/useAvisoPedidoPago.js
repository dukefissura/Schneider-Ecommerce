import { useEffect } from 'react';
import api from '../services/api';
import { toast } from '../components/ui/feedback';

const INTERVALO_MS = 60 * 1000;
const PREFIXO = /^\(\d+\)\s/;

// Nível de módulo: sobrevive à troca de página dentro do admin (cada tela
// monta o AdminLayout de novo) sem repetir o aviso do mesmo pedido.
let conhecidos = null;
let naoVistos = 0;

/** Reaplica o "(n)" depois que a página troca o título. */
export function atualizarTitulo() {
  const base = document.title.replace(PREFIXO, '');
  document.title = naoVistos > 0 ? `(${naoVistos}) ${base}` : base;
}

/** Zera o contador (a pessoa abriu a lista de pedidos). */
export function marcarPedidosComoVistos() {
  naoVistos = 0;
  atualizarTitulo();
}

/**
 * Avisa quando entra pedido pago: toast e "(1)" no título da aba, para quem
 * deixa o admin aberto atrás de outra janela. Compara com os 20 pagos mais
 * recentes já conhecidos — um pedido antigo pago agora também conta.
 */
export default function useAvisoPedidoPago(aoVer) {
  useEffect(() => {
    let ativo = true;
    const checar = async () => {
      try {
        const { data } = await api.get('/orders', { params: { paymentStatus: 'completed', limit: 20 }, semProgresso: true });
        if (!ativo) return;
        const lista = data?.data || [];
        if (conhecidos === null) {
          conhecidos = new Set(lista.map((o) => o.id));
          return;
        }
        const novos = lista.filter((o) => !conhecidos.has(o.id));
        if (novos.length === 0) return;
        novos.forEach((o) => conhecidos.add(o.id));
        naoVistos += novos.length;
        atualizarTitulo();
        toast.success(
          novos.length === 1 ? `Pedido pago: #${novos[0].orderNumber || novos[0].id}` : `${novos.length} pedidos pagos novos`,
          { action: { label: 'Ver pedidos', onClick: aoVer } },
        );
      } catch {
        // Sem rede ou sessão expirada: tenta de novo no próximo intervalo.
      }
    };
    checar();
    const t = setInterval(checar, INTERVALO_MS);
    return () => { ativo = false; clearInterval(t); };
  }, [aoVer]);
}
