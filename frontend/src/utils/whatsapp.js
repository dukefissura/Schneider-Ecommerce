/**
 * Numero e link de WhatsApp da loja, num lugar so.
 *
 * O widget usava "55999668178": DDD + celular, sem o 55 do pais. O wa.me le
 * os primeiros digitos como codigo do pais, entao "55" virava o Brasil e o
 * resto ficava sem DDD — a conversa abria para um numero inexistente. A
 * pagina Sobre tinha outro numero escrito a mao (555599668178, sem o nono
 * digito). Agora todos passam por aqui e pelo `store_whatsapp` do admin; o
 * padrao abaixo e o telefone exibido no cabecalho, (55) 99966-8178.
 */

const NUMERO_PADRAO = '5555999668178';

/** Normaliza para o formato internacional que o wa.me exige (55 + DDD + numero). */
export function numeroWhatsapp(bruto) {
  const digitos = String(bruto || '').replace(/\D/g, '');
  if (!digitos) return NUMERO_PADRAO;
  // 10 ou 11 digitos = DDD + numero brasileiro sem o codigo do pais.
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  return digitos;
}

/**
 * Link wa.me com mensagem pronta.
 *
 * @param {object} settings configuracoes da loja (usa `store_whatsapp`)
 * @param {string} [mensagem]
 */
export function whatsappLink(settings, mensagem) {
  const numero = numeroWhatsapp(settings?.store_whatsapp);
  const texto = mensagem ? `?text=${encodeURIComponent(mensagem)}` : '';
  return `https://wa.me/${numero}${texto}`;
}

/** Numero no formato de exibicao: (55) 99966-8178. */
export function formatarTelefone(bruto) {
  const d = numeroWhatsapp(bruto).replace(/^55/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return bruto || '';
}
