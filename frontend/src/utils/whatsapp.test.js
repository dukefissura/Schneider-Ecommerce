import { describe, it, expect } from 'vitest';
import { numeroWhatsapp, whatsappLink, formatarTelefone } from './whatsapp';

describe('whatsapp', () => {
  it('acrescenta o 55 do país a DDD + celular', () => {
    // O número antigo do widget: sem o 55, o wa.me abria um número inexistente.
    expect(numeroWhatsapp('55999668178')).toBe('5555999668178');
    expect(numeroWhatsapp('(55) 99966-8178')).toBe('5555999668178');
  });

  it('mantém número que já está no formato internacional', () => {
    expect(numeroWhatsapp('+55 55 99966-8178')).toBe('5555999668178');
  });

  it('usa o número da loja quando não há configuração', () => {
    expect(numeroWhatsapp('')).toBe('5555999668178');
  });

  it('monta o link com a mensagem codificada', () => {
    expect(whatsappLink({ store_whatsapp: '5599966 8178' }, 'Olá & tchau'))
      .toBe('https://wa.me/5555999668178?text=Ol%C3%A1%20%26%20tchau');
  });

  it('formata para exibição', () => {
    expect(formatarTelefone('5555999668178')).toBe('(55) 99966-8178');
  });
});
