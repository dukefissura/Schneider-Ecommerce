import { useEffect, useRef, useState } from 'react';
import api from '../services/api';

const MINIMO = 2;
const ATRASO_MS = 250;

/**
 * Sugestoes de produto para o autocomplete (GET /api/products/suggest).
 *
 * - debounce de 250 ms: digitar "torneira" nao dispara oito requisicoes;
 * - a requisicao anterior e cancelada quando o termo muda, para uma resposta
 *   atrasada de "tor" nao sobrescrever a de "torneira";
 * - cache por termo durante a sessao: apagar e redigitar nao volta a rede.
 *
 * @param {string} termo texto digitado
 * @returns {{ resultados: Array, total: number, carregando: boolean, erro: boolean, termoBuscado: string }}
 */
export default function useProductSearch(termo) {
  const [estado, setEstado] = useState({ resultados: [], total: 0, carregando: false, erro: false, termoBuscado: '' });
  const cache = useRef(new Map());

  useEffect(() => {
    const limpo = String(termo || '').trim();
    if (limpo.length < MINIMO) {
      setEstado({ resultados: [], total: 0, carregando: false, erro: false, termoBuscado: '' });
      return undefined;
    }

    const chave = limpo.toLowerCase();
    if (cache.current.has(chave)) {
      setEstado({ ...cache.current.get(chave), carregando: false, erro: false, termoBuscado: limpo });
      return undefined;
    }

    setEstado((atual) => ({ ...atual, carregando: true, erro: false }));
    const controle = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/products/suggest', { params: { q: limpo }, signal: controle.signal, semProgresso: true });
        const resultado = { resultados: data?.data || [], total: data?.total || 0 };
        cache.current.set(chave, resultado);
        setEstado({ ...resultado, carregando: false, erro: false, termoBuscado: limpo });
      } catch (err) {
        if (controle.signal.aborted || err?.name === 'CanceledError') return;
        setEstado({ resultados: [], total: 0, carregando: false, erro: true, termoBuscado: limpo });
      }
    }, ATRASO_MS);

    return () => {
      clearTimeout(timer);
      controle.abort();
    };
  }, [termo]);

  return estado;
}

/** Remove acentos e caixa para comparar "hidraulico" com "Hidráulico". */
const normalizarLetra = (c) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Divide `texto` em partes marcando onde aparece `termo`, ignorando acento e
 * caixa. Cada letra e normalizada isoladamente, entao as posicoes batem 1:1
 * com o texto original e o destaque cai no lugar certo.
 *
 * @returns {Array<{ texto: string, destaque: boolean }>}
 */
export function destacarTermo(texto, termo) {
  const original = String(texto || '');
  const alvo = [...String(termo || '').trim()].map(normalizarLetra).join('');
  if (!alvo) return [{ texto: original, destaque: false }];

  const letras = [...original];
  const normalizado = letras.map(normalizarLetra);
  const partes = [];
  let inicioLivre = 0;
  let i = 0;
  while (i <= letras.length - 1) {
    const janela = normalizado.slice(i).join('');
    if (janela.startsWith(alvo)) {
      // Avanca quantas letras originais forem necessarias para cobrir o alvo.
      let consumido = '';
      let fim = i;
      while (fim < letras.length && consumido.length < alvo.length) {
        consumido += normalizado[fim];
        fim += 1;
      }
      if (i > inicioLivre) partes.push({ texto: letras.slice(inicioLivre, i).join(''), destaque: false });
      partes.push({ texto: letras.slice(i, fim).join(''), destaque: true });
      inicioLivre = fim;
      i = fim;
    } else {
      i += 1;
    }
  }
  if (inicioLivre < letras.length) partes.push({ texto: letras.slice(inicioLivre).join(''), destaque: false });
  return partes.length ? partes : [{ texto: original, destaque: false }];
}
