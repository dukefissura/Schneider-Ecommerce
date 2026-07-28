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
