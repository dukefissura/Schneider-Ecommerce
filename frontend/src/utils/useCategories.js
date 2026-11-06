import { useEffect, useState } from 'react';
import api from '../services/api';

/* Categorias carregadas UMA vez por sessao e compartilhadas.

   Cabecalho, menu do celular, home, listagem e 404 buscavam /api/categories
   cada um por conta propria — cinco requisicoes iguais na primeira pagina. A
   promessa fica em modulo: quem chega depois reaproveita a mesma resposta. */
let promessa = null;
let cache = null;

const normalizar = (dados) =>
  (Array.isArray(dados) ? dados : dados?.data || []).filter((c) => c && c.id && c.name);

export function carregarCategorias() {
  if (!promessa) {
    promessa = api.get('/categories')
      .then((r) => {
        cache = normalizar(r.data);
        return cache;
      })
      .catch((err) => {
        // Falha nao fica em cache: a proxima tela tenta de novo.
        promessa = null;
        throw err;
      });
  }
  return promessa;
}

/** O admin chama depois de criar, renomear ou apagar uma categoria. */
export function invalidarCategorias() {
  promessa = null;
  cache = null;
}

/**
 * @returns {{ categorias: Array<{id:number, name:string}>, carregando: boolean, erro: boolean }}
 */
export default function useCategories() {
  const [estado, setEstado] = useState(() => ({
    categorias: cache || [],
    carregando: !cache,
    erro: false,
  }));

  useEffect(() => {
    if (cache) return undefined;
    let ativo = true;
    carregarCategorias()
      .then((lista) => ativo && setEstado({ categorias: lista, carregando: false, erro: false }))
      .catch(() => ativo && setEstado({ categorias: [], carregando: false, erro: true }));
    return () => { ativo = false; };
  }, []);

  return estado;
}
