const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
  'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote',
  'a',
]);

const ALLOWED_ATTRS = {
  a: new Set(['href', 'target', 'rel']),
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';

  // Block scriptable protocols.
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';

  // Allow safe relative URLs.
  if (/^(\/|#)/.test(trimmed)) return trimmed;

  // Allow explicit safe protocols only.
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;

  return '';
}

function sanitizeProductHtml(input) {
  if (typeof input !== 'string') return '';

  let html = input;

  // Remove dangerous blocks entirely.
  html = html.replace(/<\s*(script|style|iframe|object|embed|form|link|meta)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  html = html.replace(/<\s*(script|style|iframe|object|embed|form|link|meta)[^>]*\/?>/gi, '');

  return html.replace(/<\/?([a-z0-9-]+)([^>]*)>/gi, (raw, rawTag, rawAttrs) => {
    const tag = String(rawTag || '').toLowerCase();
    const isClosing = /^<\s*\//.test(raw);

    if (!ALLOWED_TAGS.has(tag)) return '';
    if (isClosing) return `</${tag}>`;

    const allowedForTag = ALLOWED_ATTRS[tag] || new Set();
    const attrs = [];
    let hasTargetBlank = false;
    let hasRel = false;

    String(rawAttrs || '').replace(/([a-z0-9-:]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>`]+))?/gi, (m, attrName, attrValue = '') => {
      const name = String(attrName || '').toLowerCase();
      if (!allowedForTag.has(name)) return '';

      const unquoted = String(attrValue || '').replace(/^['"]|['"]$/g, '');
      let cleaned = unquoted;

      if (name === 'href') {
        cleaned = cleanUrl(unquoted);
        if (!cleaned) return '';
      }

      if (name === 'target') {
        cleaned = (unquoted === '_blank') ? '_blank' : '_self';
        hasTargetBlank = cleaned === '_blank';
      }

      if (name === 'rel') {
        hasRel = true;
      }

      attrs.push(`${name}="${escapeHtml(cleaned)}"`);
      return '';
    });

    if (tag === 'a' && hasTargetBlank && !hasRel) {
      attrs.push('rel="noopener noreferrer"');
    }

    return attrs.length > 0 ? `<${tag} ${attrs.join(' ')}>` : `<${tag}>`;
  });
}

module.exports = {
  sanitizeProductHtml,
};
