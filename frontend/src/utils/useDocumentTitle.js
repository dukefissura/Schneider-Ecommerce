import { useEffect } from 'react';

const NOME_LOJA = 'Ferragem Schneider';

/**
 * Titulo da aba por rota.
 *
 * Na SPA o titulo injetado pelo servidor (SeoService) so vale para a primeira
 * pagina aberta; ao navegar, a aba ficava com o titulo da pagina anterior.
 * O formato segue o do servidor ("Pagina | Loja") para os dois coincidirem.
 *
 * @param {string|null} titulo sem o nome da loja; null/'' = so o nome da loja
 */
export default function useDocumentTitle(titulo) {
  useEffect(() => {
    document.title = titulo ? `${titulo} | ${NOME_LOJA}` : `${NOME_LOJA} — Ferragens e Material de Construção`;
  }, [titulo]);
}
