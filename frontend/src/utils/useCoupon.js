import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

const ATRASO_REVALIDAR_MS = 400;

const paraValidar = (itens) => itens.map((i) => ({ productId: i.id, quantity: i.quantity }));

/**
 * Cupom do carrinho e do checkout.
 *
 * O desconto vem sempre do servidor (POST /coupons/validate com os itens, nao
 * com um total calculado aqui). Quando o carrinho muda, o cupom aplicado e
 * revalidado: antes o desconto de 10% ficava congelado no valor da hora em
 * que foi aplicado, e um cupom com pedido minimo continuava "aplicado" depois
 * que o cliente tirava itens — o checkout cobrava outro valor.
 *
 * @param {Array<{id:number, quantity:number}>} itens itens compraveis
 * @param {string} [codigoInicial] cupom que veio do carrinho (state da navegacao)
 */
export default function useCoupon(itens, codigoInicial = '', { podeValidar = true } = {}) {
  const [codigo, setCodigo] = useState(codigoInicial);
  // Visitante: a validacao exige login (POST /coupons/validate e autenticada),
  // entao o codigo fica guardado e vai para o checkout, que valida depois do
  // login. Antes o visitante recebia um 401 cru ao aplicar.
  const [pendente, setPendente] = useState('');
  const [aplicado, setAplicado] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const itensRef = useRef(itens);
  itensRef.current = itens;
  const chaveItens = JSON.stringify(paraValidar(itens));
  // Itens da ultima validacao: aplicar o cupom nao deve disparar uma
  // revalidacao identica logo em seguida.
  const chaveValidada = useRef('');

  const validar = useCallback(async (code) => {
    chaveValidada.current = JSON.stringify(paraValidar(itensRef.current));
    const { data } = await api.post(
      '/coupons/validate',
      { code, items: paraValidar(itensRef.current) },
      { semProgresso: true },
    );
    return data.coupon;
  }, []);

  const aplicar = useCallback(async (code = codigo) => {
    const limpo = String(code || '').trim().toUpperCase();
    if (!limpo) return;
    setErro('');
    if (!podeValidar) { setPendente(limpo); return; }
    setCarregando(true);
    try {
      setAplicado(await validar(limpo));
    } catch (err) {
      setAplicado(null);
      setErro(err.response?.data?.message || 'Não foi possível validar o cupom. Tente de novo.');
    } finally {
      setCarregando(false);
    }
  }, [codigo, validar, podeValidar]);

  const remover = useCallback(() => {
    setAplicado(null);
    setPendente('');
    setCodigo('');
    setErro('');
  }, []);

  // Cupom trazido do carrinho: aplica uma vez ao montar.
  const inicial = useRef(codigoInicial);
  useEffect(() => {
    if (inicial.current && itensRef.current.length > 0) aplicar(inicial.current);
    inicial.current = '';
    // So na montagem: `aplicar` muda a cada tecla no campo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Revalida quando os itens mudam. Se o cupom deixou de valer (pedido
  // minimo), ele sai e a mensagem do servidor diz por que.
  const codigoAplicado = aplicado?.code;
  useEffect(() => {
    if (!codigoAplicado || chaveItens === chaveValidada.current) return undefined;
    let ativo = true;
    const timer = setTimeout(async () => {
      try {
        const cupom = await validar(codigoAplicado);
        if (ativo) setAplicado(cupom);
      } catch (err) {
        if (!ativo) return;
        setAplicado(null);
        setErro(err.response?.data?.message || 'O cupom deixou de valer para este carrinho.');
      }
    }, ATRASO_REVALIDAR_MS);
    return () => { ativo = false; clearTimeout(timer); };
  }, [chaveItens, codigoAplicado, validar]);

  return {
    codigo,
    setCodigo: (v) => { setCodigo(String(v).toUpperCase()); setErro(''); },
    aplicado,
    pendente,
    desconto: aplicado ? parseFloat(aplicado.discount) || 0 : 0,
    erro,
    carregando,
    aplicar,
    remover,
  };
}
