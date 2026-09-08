/* ATENCAO — `sanitize-html` esta pinado em 2.14.0 (versao exata no
   package.json), NAO em ^2.14.0. Nao suba esta dependencia sem antes subir o
   Node.

   A 2.17.7 (que corrige tres avisos de mXSS/bypass) depende de
   htmlparser2 ^12, que e ESM puro. O `require()` abaixo so funciona com ESM a
   partir do Node 22.12, e producao roda Node 20 (backend/nixpacks.toml). Um
   `npm audit fix` desavisado troca a versao, passa nos testes de quem estiver
   em Node 22+ e derruba o boot em producao com ERR_REQUIRE_ESM.

   Enquanto o Node nao subir, a mitigacao e dupla: esta funcao so processa HTML
   escrito por admin (rotas de produto sao adminOnly) e o frontend sanitiza de
   novo com DOMPurify antes do dangerouslySetInnerHTML (ProductDetail.jsx). */
const sanitizeHtml = require('sanitize-html');

/**
 * Sanitiza o HTML da descricao de produto (preenchido pelo admin via
 * RichTextEditor e renderizado com dangerouslySetInnerHTML no frontend).
 *
 * Usa `sanitize-html`, que trabalha sobre um parser HTML real (htmlparser2)
 * em vez de expressoes regulares. A implementacao anterior era baseada em
 * regex: uma abordagem que nao modela a recuperacao de erro dos parsers de
 * navegador (mXSS, aninhamento em namespace SVG/MathML, tags nao fechadas)
 * e por isso reconhecidamente fragil para esta finalidade.
 *
 * O conjunto de tags/atributos permitidos e o mesmo de antes — a mudanca e
 * apenas no motor de sanitizacao.
 *
 * @param {string} input HTML nao confiavel
 * @returns {string} HTML seguro para inserir no DOM
 */
function sanitizeProductHtml(input) {
  if (typeof input !== 'string') return '';

  return sanitizeHtml(input, {
    allowedTags: [
      'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
      'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote',
      'a',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
    },
    // Protocolos permitidos em href. Qualquer outro (javascript:, data:,
    // vbscript:) faz o atributo ser descartado.
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesAppliedToAttributes: ['href'],
    // Permite href relativo ("/pagina", "#ancora").
    allowProtocolRelative: false,
    // Todo link que abre em nova aba recebe rel=noopener noreferrer,
    // impedindo que a pagina de destino manipule window.opener.
    transformTags: {
      a: (tagName, attribs) => {
        const out = { ...attribs };
        if (out.target && out.target !== '_blank') out.target = '_self';
        if (out.target === '_blank') out.rel = 'noopener noreferrer';
        return { tagName, attribs: out };
      },
    },
    // Remove o conteudo interno destas tags, nao so a tag em si.
    nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript', 'iframe'],
    disallowedTagsMode: 'discard',
  });
}

module.exports = {
  sanitizeProductHtml,
};
