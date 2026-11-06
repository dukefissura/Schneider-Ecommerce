const { Resend } = require('resend');
const path = require('path');
const fs = require('fs').promises;
const logger = require('../utils/logger');

// Utilitário para escapar caracteres especiais HTML (proteção contra XSS)
const escapeHtml = (unsafe) => {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

class EmailService {
  constructor() {
    this.fromEmail = process.env.EMAIL_FROM || 'noreply@ferragemschneider.com.br';
    this.appName = 'Ferragem Schneider';
  }

  getResend() {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return { client: null, configured: false };
    }
    return { client: new Resend(apiKey), configured: true };
  }

  /**
   * Enviar email de confirmação de pedido
   */
  async sendOrderConfirmation(order, customerEmail, customerName) {
    try {
      const subject = `Pedido #${order.orderNumber || order.id} Confirmado`;
      const html = this.getOrderConfirmationTemplate(order, customerName);

      return await this.send(customerEmail, subject, html);
    } catch (error) {
      logger.error('Erro ao enviar confirmação de pedido:', error);
      throw error;
    }
  }

  /**
   * Enviar email de boas-vindas
   */
  async sendWelcomeEmail(user) {
    try {
      const subject = `Bem-vindo ao ${this.appName}!`;
      const html = this.getWelcomeTemplate(user.name);

      return await this.send(user.email, subject, html);
    } catch (error) {
      logger.error('Erro ao enviar email de boas-vindas:', error);
      throw error;
    }
  }

  /**
   * Enviar link de reset de senha
   */
  async sendPasswordResetEmail(userData) {
    try {
      const subject = 'Redefinir sua Senha';
      const html = this.getPasswordResetTemplate(userData.name, userData.resetLink);

      return await this.send(userData.email, subject, html);
    } catch (error) {
      logger.error('Erro ao enviar email de reset de senha:', error);
      throw error;
    }
  }

  /**
   * Enviar confirmação de mudança de senha
   */
  async sendPasswordChangedEmail(userData) {
    try {
      const subject = 'Sua Senha foi Alterada com Sucesso';
      const html = this.getPasswordChangedTemplate(userData.name);

      return await this.send(userData.email, subject, html);
    } catch (error) {
      logger.error('Erro ao enviar email de mudança de senha:', error);
      throw error;
    }
  }

  /**
   * Enviar notificação de pedido enviado
   */
  async sendShippingNotification(order, customerEmail, customerName, trackingInfo) {
    try {
      const subject = `Seu Pedido #${order.orderNumber || order.id} foi Enviado!`;
      const html = this.getShippingTemplate(order, customerName, trackingInfo);

      return await this.send(customerEmail, subject, html);
    } catch (error) {
      logger.error('Erro ao enviar notificação de envio:', error);
      throw error;
    }
  }

  /**
   * Enviar notificação de pedido entregue
   */
  async sendDeliveryNotification(order, customerEmail, customerName) {
    try {
      const subject = `Seu Pedido #${order.orderNumber || order.id} foi Entregue!`;
      const html = this.getDeliveryTemplate(order, customerName);

      return await this.send(customerEmail, subject, html);
    } catch (error) {
      logger.error('Erro ao enviar notificação de entrega:', error);
      throw error;
    }
  }

  /**
   * Pedido de retirada separado e esperando o cliente na loja.
   */
  async sendReadyForPickup(order, customerEmail, customerName, endereco) {
    try {
      const subject = `Seu pedido #${order.orderNumber || order.id} está pronto para retirada`;
      return await this.send(customerEmail, subject, this.getReadyForPickupTemplate(order, customerName, endereco));
    } catch (error) {
      logger.error('Erro ao enviar aviso de retirada:', error);
      throw error;
    }
  }

  /**
   * Lista diaria de produtos para repor, aos administradores.
   * @param {string[]} destinos
   * @param {Array<{nome:string, sku:string, estoque:number, minimo:number}>} produtos
   */
  async sendLowStockAlert(destinos, produtos) {
    const linhas = produtos.map((p) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#111827;">${escapeHtml(p.nome)}${p.sku ? `<br><span style="font-size:12px;color:#6b7280;">${escapeHtml(p.sku)}</span>` : ''}</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#111827;text-align:right;"><strong>${p.estoque <= 0 ? 'Esgotado' : p.estoque}</strong></td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#6b7280;text-align:right;">${p.minimo}</td>
      </tr>`).join('');
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Estoque</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">${produtos.length} ${produtos.length === 1 ? 'produto para repor' : 'produtos para repor'}</h1>`;
    const body = `
      <p style="margin:0 0 16px;font-size:15px;color:#374151;">Estes produtos ativos chegaram ao estoque mínimo:</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;border-collapse:collapse;">
        <tr><th style="padding:8px;text-align:left;font-size:12px;color:#6b7280;">Produto</th><th style="padding:8px;text-align:right;font-size:12px;color:#6b7280;">Estoque</th><th style="padding:8px;text-align:right;font-size:12px;color:#6b7280;">Mínimo</th></tr>
        ${linhas}
      </table>
      <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
        <a href="${process.env.FRONTEND_URL}/admin/stock?filtro=repor"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;">
          Abrir o estoque
        </a>
      </td></tr></table>`;
    return this.send(destinos, `Estoque: ${produtos.length} ${produtos.length === 1 ? 'produto' : 'produtos'} para repor`,
      this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body));
  }

  /**
   * "Chegou": o produto que a pessoa pediu para ser avisada voltou ao
   * estoque. Diz só o que é verdade agora (tem estoque) — não promete
   * reserva, porque não há.
   */
  async sendAvisoDeEstoque(email, produto) {
    const { caminhoDoProduto } = require('../utils/slug');
    const base = process.env.FRONTEND_URL || '';
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Chegou</p>
      <h1 style="margin:0;font-size:24px;font-weight:700;color:#fff;">${escapeHtml(produto.name)}</h1>`;
    const body = `
      <p style="margin:0 0 20px;font-size:15px;color:#374151;">O produto que você pediu para ser avisado voltou ao estoque da loja. O estoque não fica reservado: vale para quem comprar primeiro.</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;"><tr><td align="center">
        <a href="${base}${caminhoDoProduto(produto)}"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;">
          Ver o produto
        </a>
      </td></tr></table>
      <p style="margin:0;font-size:12px;color:#6b7280;">Você recebe este aviso uma vez só: seu e-mail já saiu da lista deste produto.</p>`;
    return this.send(email, `Chegou: ${produto.name}`, this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body));
  }

  async sendOrderCancellation(order, customerEmail, customerName) {
    try {
      const subject = `Pedido #${order.orderNumber || order.id} Cancelado`;
      const html = this.getOrderCancellationTemplate(order, customerName);

      return await this.send(customerEmail, subject, html);
    } catch (error) {
      logger.error('Erro ao enviar email de cancelamento:', error);
      throw error;
    }
  }

  /**
   * Enviar email genérico de contato
   */
  async sendContactEmail(name, email, subject, message) {
    try {
      const html = this.getContactTemplate(name, email, subject, message);
      return await this.send(this.fromEmail, `Novo Contato: ${subject}`, html);
    } catch (error) {
      logger.error('Erro ao enviar email de contato:', error);
      throw error;
    }
  }

  /**
   * Envia pelo Resend, com até 3 tentativas quando a falha é passageira
   * (rede, limite de taxa, erro 5xx do provedor): um soluço do Resend fazia
   * o cliente ficar sem a confirmação do pedido. Erro do próprio e-mail
   * (endereço inválido, remetente não verificado) não adianta repetir.
   * Espera 1 s e 3 s entre as tentativas.
   */
  async send(to, subject, html, { tentativas = 3, espera = 1000 } = {}) {
    const { client, configured } = this.getResend();
    if (!configured || !client) {
      throw new Error('Email not configured. Set RESEND_API_KEY.');
    }

    for (let tentativa = 1; ; tentativa += 1) {
      let erro;
      try {
        const { data, error } = await client.emails.send({
          from: `Ferragem Schneider <${this.fromEmail}>`,
          to,
          subject,
          html,
          text: this.stripHtml(html),
        });
        if (!error) {
          logger.info(`✓ Email enviado: ${subject}`, { id: data?.id, tentativa });
          return data;
        }
        erro = Object.assign(new Error(error.message), { name: error.name, statusCode: error.statusCode });
      } catch (falhaDeRede) {
        erro = falhaDeRede;
      }

      const passageira = !erro.statusCode || erro.statusCode >= 500 || erro.statusCode === 429
        || ['rate_limit_exceeded', 'internal_server_error', 'application_error'].includes(erro.name);
      if (!passageira || tentativa >= tentativas) {
        logger.error(`[EMAIL_FAILURE] ${subject}`, { tentativa, erro });
        throw erro;
      }
      logger.warn(`E-mail falhou, nova tentativa: ${subject}`, { tentativa, mensagem: erro.message });
      await new Promise((ok) => setTimeout(ok, espera * 3 ** (tentativa - 1)));
    }
  }

  /**
   * Verificar configuração do Resend
   */
  async verify() {
    const { client, configured } = this.getResend();
    if (!configured) {
      logger.warn('⚠️  Resend not configured. Set RESEND_API_KEY.');
      return false;
    }

    try {
      const { error } = await client.domains.list();
      if (error) {
        logger.error('✗ Erro na verificação Resend:', error.message);
        return false;
      }
      logger.info('✓ Resend configurado com sucesso');
      return true;
    } catch (error) {
      logger.error('✗ Erro na verificação Resend:', error.message);
      return false;
    }
  }

  /**
   * Templates de Email
   */

  _emailBase(accentColor, headerHtml, bodyHtml) {
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background:#f0f2f5;font-family:'Segoe UI',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f2f5;padding:40px 16px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

      <!-- Card -->
      <tr><td style="background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 20px rgba(0,0,0,0.07);">

        <!-- Logo no topo do card -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr><td align="center" style="background:#fff;padding:28px 0 16px;">
            <img src="${process.env.BACKEND_URL || 'http://localhost:5000'}/images/logo-email.png"
                 alt="Ferragem Schneider"
                 width="160"
                 style="display:block;width:160px;height:auto;border:0;outline:none;" />
          </td></tr>
        </table>

        <!-- Header -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="background:${accentColor};padding:40px 40px 36px;text-align:center;">
            ${headerHtml}
          </td></tr>
        </table>

        <!-- Body -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="padding:36px 44px 40px;">
            ${bodyHtml}
          </td></tr>
        </table>

      </td></tr>

      <!-- Footer -->
      <tr><td style="padding:24px 0 0;text-align:center;">
        <p style="margin:0 0 4px;font-size:12px;color:#9ca3af;">© 2026 Ferragem Schneider · Todos os direitos reservados</p>
        <p style="margin:0;font-size:11px;color:#d1d5db;">Este é um e-mail automático, por favor não responda.</p>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
  }

  getOrderConfirmationTemplate(order, customerName) {
    const itemsHtml = (order.items || [])
      .map(item => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;font-size:14px;color:#374151;">${escapeHtml(item.Product?.name || item.name)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;text-align:center;font-size:14px;color:#374151;">${item.quantity}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;text-align:right;font-size:14px;color:#374151;">R$ ${parseFloat(item.price || 0).toFixed(2)}</td>
        </tr>`)
      .join('');
    const total = (order.items || []).reduce((s, i) => s + (parseFloat(i.price || 0) * i.quantity), 0);

    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Confirmação</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Pedido Confirmado</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Pedido #${order.orderNumber || order.id} · ${new Date(order.createdAt).toLocaleDateString('pt-BR')}</p>`;

    const body = `
      <p style="margin:0 0 24px;font-size:15px;color:#374151;">Olá, <strong>${escapeHtml(customerName)}</strong>. Seu pedido foi recebido e está a ser processado.</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin-bottom:28px;">
        <tr style="background:#f9fafb;">
          <th style="padding:10px 12px;text-align:left;font-size:12px;font-weight:600;color:#6b7280;letter-spacing:0.5px;text-transform:uppercase;">Produto</th>
          <th style="padding:10px 12px;text-align:center;font-size:12px;font-weight:600;color:#6b7280;letter-spacing:0.5px;text-transform:uppercase;">Qtd</th>
          <th style="padding:10px 12px;text-align:right;font-size:12px;font-weight:600;color:#6b7280;letter-spacing:0.5px;text-transform:uppercase;">Valor</th>
        </tr>
        ${itemsHtml}
        <tr style="background:#fffbf5;">
          <td colspan="2" style="padding:12px;text-align:right;font-size:14px;font-weight:600;color:#374151;">Total</td>
          <td style="padding:12px;text-align:right;font-size:16px;font-weight:700;color:#fe8917;">R$ ${total.toFixed(2)}</td>
        </tr>
      </table>

      <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
        <a href="${process.env.FRONTEND_URL}/orders/${order.id}"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;letter-spacing:0.3px;">
          Acompanhar Pedido
        </a>
      </td></tr></table>`;

    return this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body);
  }

  getWelcomeTemplate(customerName) {
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Bem-vindo</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Conta criada com sucesso</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Sua conta foi ativada e está pronta para uso</p>`;

    const body = `
      <p style="margin:0 0 20px;font-size:15px;color:#374151;">Olá, <strong>${escapeHtml(customerName)}</strong>. Seja bem-vindo à Ferragem Schneider.</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
        <tr>
          <td width="50%" style="padding:0 8px 12px 0;vertical-align:top;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;">
              <tr><td style="padding:16px 18px;">
                <p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#111827;">Produtos</p>
                <p style="margin:0;font-size:13px;color:#6b7280;">Navegue por nosso catálogo completo</p>
              </td></tr>
            </table>
          </td>
          <td width="50%" style="padding:0 0 12px 8px;vertical-align:top;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;">
              <tr><td style="padding:16px 18px;">
                <p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#111827;">Favoritos</p>
                <p style="margin:0;font-size:13px;color:#6b7280;">Salve os produtos que você gosta</p>
              </td></tr>
            </table>
          </td>
        </tr>
        <tr>
          <td width="50%" style="padding:0 8px 0 0;vertical-align:top;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;">
              <tr><td style="padding:16px 18px;">
                <p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#111827;">Pedidos</p>
                <p style="margin:0;font-size:13px;color:#6b7280;">Acompanhe suas compras em tempo real</p>
              </td></tr>
            </table>
          </td>
          <td width="50%" style="padding:0 0 0 8px;vertical-align:top;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;">
              <tr><td style="padding:16px 18px;">
                <p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#111827;">Avaliacoes</p>
                <p style="margin:0;font-size:13px;color:#6b7280;">Compartilhe sua experiencia conosco</p>
              </td></tr>
            </table>
          </td>
        </tr>
      </table>

      <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
        <a href="${process.env.FRONTEND_URL}/products"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;">
          Explorar Produtos
        </a>
      </td></tr></table>`;

    return this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body);
  }

  getPasswordResetTemplate(customerName, resetLink) {
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Seguranca</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Redefinir Senha</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Solicitacao recebida em ${new Date().toLocaleDateString('pt-BR')}</p>`;

    const body = `
      <p style="margin:0 0 20px;font-size:15px;color:#374151;">Olá, <strong>${escapeHtml(customerName)}</strong>. Recebemos uma solicitacao para redefinir a senha da sua conta.</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;"><tr><td align="center">
        <a href="${resetLink}"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;">
          Redefinir Minha Senha
        </a>
      </td></tr></table>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
        <tr><td style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:14px 18px;">
          <p style="margin:0;font-size:13px;color:#92400e;line-height:1.6;">
            <strong>Atencao:</strong> Este link expira em <strong>1 hora</strong>. Se nao solicitou a troca de senha, ignore este e-mail — sua conta permanece segura.
          </p>
        </td></tr>
      </table>

      <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.6;">
        Se o botao nao funcionar, copie e cole este link no seu navegador:<br>
        <a href="${resetLink}" style="color:#fe8917;word-break:break-all;font-size:11px;">${escapeHtml(resetLink)}</a>
      </p>`;

    return this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body);
  }

  getPasswordChangedTemplate(customerName) {
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Seguranca</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Senha Alterada</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Alteracao realizada em ${new Date().toLocaleDateString('pt-BR')}</p>`;

    const body = `
      <p style="margin:0 0 20px;font-size:15px;color:#374151;">Olá, <strong>${escapeHtml(customerName)}</strong>. Sua senha foi alterada com sucesso.</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
        <tr><td style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:14px 18px;">
          <p style="margin:0;font-size:14px;color:#166534;line-height:1.6;font-weight:600;">Sua conta esta protegida com a nova senha.</p>
        </td></tr>
      </table>

      <p style="margin:0 0 8px;font-size:14px;color:#374151;">Se nao foi voce quem realizou esta alteracao, acesse sua conta imediatamente e entre em contato com nosso suporte.</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;"><tr><td align="center">
        <a href="${process.env.FRONTEND_URL}/profile"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;">
          Acessar Minha Conta
        </a>
      </td></tr></table>`;

    return this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body);
  }

  getShippingTemplate(order, customerName, trackingInfo) {
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Logistica</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Pedido Enviado</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Pedido #${order.orderNumber || order.id} · saiu para entrega</p>`;

    const body = `
      <p style="margin:0 0 24px;font-size:15px;color:#374151;">Olá, <strong>${escapeHtml(customerName)}</strong>. Seu pedido foi despachado e esta a caminho.</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin-bottom:28px;">
        <tr style="background:#f9fafb;"><td colspan="2" style="padding:12px 16px;font-size:12px;font-weight:700;color:#6b7280;letter-spacing:1px;text-transform:uppercase;">Rastreamento</td></tr>
        <tr><td style="padding:10px 16px;font-size:13px;color:#374151;font-weight:600;width:45%;border-bottom:1px solid #f3f4f6;">Transportadora</td><td style="padding:10px 16px;font-size:13px;color:#374151;border-bottom:1px solid #f3f4f6;">${escapeHtml(trackingInfo?.carrier || 'N/A')}</td></tr>
        <tr><td style="padding:10px 16px;font-size:13px;color:#374151;font-weight:600;border-bottom:1px solid #f3f4f6;">Codigo de rastreio</td><td style="padding:10px 16px;font-size:13px;color:#374151;border-bottom:1px solid #f3f4f6;font-family:monospace;">${escapeHtml(trackingInfo?.trackingNumber || 'N/A')}</td></tr>
        <tr><td style="padding:10px 16px;font-size:13px;color:#374151;font-weight:600;">Previsao de entrega</td><td style="padding:10px 16px;font-size:13px;color:#374151;">${escapeHtml(trackingInfo?.estimatedDelivery || 'A confirmar')}</td></tr>
      </table>

      <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
        <a href="${process.env.FRONTEND_URL}/orders/${order.id}"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;">
          Rastrear Pedido
        </a>
      </td></tr></table>`;

    return this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body);
  }

  getDeliveryTemplate(order, customerName) {
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Entrega</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Pedido Entregue</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Pedido #${order.orderNumber || order.id} · entregue com sucesso</p>`;

    const body = `
      <p style="margin:0 0 20px;font-size:15px;color:#374151;">Olá, <strong>${escapeHtml(customerName)}</strong>. Seu pedido foi entregue.</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
        <tr><td style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:14px 18px;">
          <p style="margin:0;font-size:14px;color:#166534;line-height:1.6;">Esperamos que esteja satisfeito com sua compra. Sua opiniao e muito importante para nos melhorarmos nossos servicos.</p>
        </td></tr>
      </table>

      <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
        <a href="${process.env.FRONTEND_URL}/orders/${order.id}"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;">
          Avaliar Compra
        </a>
      </td></tr></table>`;

    return this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body);
  }

  getReadyForPickupTemplate(order, customerName, endereco) {
    const numero = order.orderNumber || order.id;
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Retirada</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Pronto para retirada</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Pedido #${numero}</p>`;

    const body = `
      <p style="margin:0 0 20px;font-size:15px;color:#374151;">Olá, <strong>${escapeHtml(customerName)}</strong>. Seu pedido já está separado e pode ser retirado na loja.</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
        <tr><td style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:14px 18px;">
          <p style="margin:0 0 4px;font-size:13px;color:#6b7280;">Onde retirar</p>
          <p style="margin:0;font-size:15px;color:#111827;font-weight:600;">${escapeHtml(endereco)}</p>
          <p style="margin:10px 0 0;font-size:13px;color:#6b7280;">No balcão, informe o número do pedido: #${numero}.</p>
        </td></tr>
      </table>
      <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
        <a href="${process.env.FRONTEND_URL}/orders/${order.id}"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;">
          Ver pedido
        </a>
      </td></tr></table>`;

    return this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body);
  }

  getOrderCancellationTemplate(order, customerName) {
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Cancelamento</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Pedido Cancelado</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Pedido #${order.orderNumber || order.id} · cancelado em ${new Date().toLocaleDateString('pt-BR')}</p>`;

    const body = `
      <p style="margin:0 0 20px;font-size:15px;color:#374151;">Olá, <strong>${escapeHtml(customerName)}</strong>. Seu pedido foi cancelado.</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
        <tr><td style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:14px 18px;">
          <p style="margin:0;font-size:14px;color:#991b1b;line-height:1.6;">
            O pedido <strong>#${order.orderNumber || order.id}</strong> foi cancelado. Se voce nao solicitou o cancelamento ou tiver duvidas, entre em contato com nosso suporte.
          </p>
        </td></tr>
      </table>

      <p style="margin:0 0 24px;font-size:14px;color:#6b7280;line-height:1.6;">
        Se o pagamento ja foi realizado, o reembolso sera processado em ate 5 dias uteis conforme a politica da sua operadora.
      </p>

      <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
        <a href="${process.env.FRONTEND_URL}/products"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 36px;border-radius:50px;">
          Continuar Comprando
        </a>
      </td></tr></table>`;

    return this._emailBase('linear-gradient(135deg,#374151,#1f2937)', header, body);
  }

  getContactTemplate(name, email, subject, message) {
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Formulario</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Novo Contato</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Recebido em ${new Date().toLocaleDateString('pt-BR')}</p>`;

    const body = `
      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;margin-bottom:24px;">
        <tr><td style="padding:10px 16px;font-size:13px;color:#374151;font-weight:600;width:30%;border-bottom:1px solid #f3f4f6;background:#f9fafb;">Nome</td><td style="padding:10px 16px;font-size:13px;color:#374151;border-bottom:1px solid #f3f4f6;">${escapeHtml(name)}</td></tr>
        <tr><td style="padding:10px 16px;font-size:13px;color:#374151;font-weight:600;border-bottom:1px solid #f3f4f6;background:#f9fafb;">E-mail</td><td style="padding:10px 16px;font-size:13px;color:#374151;border-bottom:1px solid #f3f4f6;">${escapeHtml(email)}</td></tr>
        <tr><td style="padding:10px 16px;font-size:13px;color:#374151;font-weight:600;background:#f9fafb;">Assunto</td><td style="padding:10px 16px;font-size:13px;color:#374151;">${escapeHtml(subject)}</td></tr>
      </table>

      <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#374151;text-transform:uppercase;letter-spacing:0.5px;">Mensagem</p>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:16px 18px;font-size:14px;color:#374151;line-height:1.7;">
        ${escapeHtml(message).replace(/\n/g, '<br>')}
      </div>`;

    return this._emailBase('linear-gradient(135deg,#1a1a1a,#374151)', header, body);
  }

  /**
   * Enviar email de verificação de conta
   */
  async sendEmailVerification(user, verifyLink) {
    try {
      const subject = 'Verifique seu e-mail — Ferragem Schneider';
      const html = this.getEmailVerificationTemplate(user.name, verifyLink);
      return await this.send(user.email, subject, html);
    } catch (error) {
      logger.error('Erro ao enviar email de verificação:', error);
      throw error;
    }
  }

  getEmailVerificationTemplate(name, verifyLink) {
    const header = `
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.75);letter-spacing:2px;text-transform:uppercase;">Verificacao</p>
      <h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;">Confirme seu e-mail</h1>
      <p style="margin:10px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Falta um passo para ativar sua conta</p>`;

    const body = `
      <p style="margin:0 0 20px;font-size:15px;color:#374151;">Olá, <strong>${escapeHtml(name)}</strong>. Obrigado por se cadastrar na <strong style="color:#fe8917;">Ferragem Schneider</strong>.</p>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;"><tr><td align="center">
        <a href="${verifyLink}"
           style="display:inline-block;background:#fe8917;color:#fff;text-decoration:none;font-size:15px;font-weight:700;padding:15px 48px;border-radius:50px;letter-spacing:0.3px;">
          Verificar meu e-mail
        </a>
      </td></tr></table>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
        <tr><td style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:14px 18px;">
          <p style="margin:0;font-size:13px;color:#92400e;line-height:1.6;">
            <strong>Atencao:</strong> Este link expira em <strong>24 horas</strong>. Se nao criou uma conta, ignore este e-mail.
          </p>
        </td></tr>
      </table>

      <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.6;">
        Se o botao nao funcionar, copie e cole este link no navegador:<br>
        <a href="${verifyLink}" style="color:#fe8917;word-break:break-all;font-size:11px;">${verifyLink}</a>
      </p>`;

    return this._emailBase('linear-gradient(135deg,#fe8917,#ea580c)', header, body);
  }

  /**
   * Utilitário: remover tags HTML
   */
  stripHtml(html) {
    return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ');
  }
}

module.exports = new EmailService();
