import { toast } from './ui/feedback';
export function printInvoice(order) {
  try {
    const fmt = (n) =>
      'R$ ' + Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 });

    const items = order.OrderItems || order.items || [];

    let addr = null;
    if (order.shippingAddress) {
      try {
        addr = typeof order.shippingAddress === 'string'
          ? JSON.parse(order.shippingAddress)
          : order.shippingAddress;
      } catch { addr = null; }
    }

    const STATUS_LABELS = {
      pending: 'Pendente', processing: 'Processando', ready_for_pickup: 'Pronto para retirada', shipped: 'Enviado',
      delivered: 'Entregue', cancelled: 'Cancelado', completed: 'Conclu\u00eddo',
    };

    const subtotal = items.reduce(
      (acc, i) => acc + Number(i.price || 0) * Number(i.quantity || 0), 0
    );
    const shipping = Number(order.shippingCost || order.shipping || 0);
    const discount = Number(order.discount || 0);
    const total = Number(order.totalPrice || order.total || subtotal + shipping - discount);

    const addrLines = addr
      ? [
          (addr.street || addr.logradouro || '') + ', ' + (addr.number || addr.numero || '') +
            (addr.complement ? ' &mdash; ' + addr.complement : ''),
          addr.neighborhood || addr.bairro || '',
          (addr.city || addr.cidade || '') + ' &mdash; ' + (addr.state || addr.estado || ''),
          'CEP: ' + (addr.zipCode || addr.cep || ''),
        ].filter(Boolean).join('<br>')
      : '<em style="color:#9ca3af">N&atilde;o informado</em>';

    const payMethodMap = {
      credit_card: 'Cart\u00e3o de cr\u00e9dito',
      pix: 'PIX',
      boleto: 'Boleto banc\u00e1rio',
      debit_card: 'Cart\u00e3o de d\u00e9bito',
    };
    const payMethod = payMethodMap[order.paymentMethod] || order.paymentMethod || '&mdash;';

    const payStatusMap = { paid: 'Pago', pending: 'Pendente', failed: 'Falhou', refunded: 'Estornado' };
    const payStatus = payStatusMap[order.paymentStatus] || order.paymentStatus || '&mdash;';

    const userName = (order.User && order.User.name) ? order.User.name : '&mdash;';
    const userEmail = (order.User && order.User.email) ? order.User.email : '';
    const userPhone = (order.User && order.User.phone) ? '<br>' + order.User.phone : '';
    const orderDate = order.createdAt
      ? '<br><strong>Data do pedido:</strong> ' + new Date(order.createdAt).toLocaleString('pt-BR')
      : '';
    const orderNum = order.orderNumber || order.id || '';
    const orderStatus = STATUS_LABELS[order.status] || order.status || '';
    const nowStr = new Date().toLocaleString('pt-BR');

    const rowsHtml = items.length > 0
      ? items.map(function(item) {
          const name = (item.Product && item.Product.name) || item.productName || item.name || '&mdash;';
          const qty = item.quantity || 0;
          const price = Number(item.price || 0);
          return '<tr><td>' + name + '</td><td style="text-align:center">' + qty +
            '</td><td style="text-align:right">' + fmt(price) +
            '</td><td style="text-align:right">' + fmt(price * qty) + '</td></tr>';
        }).join('')
      : '<tr><td colspan="4" style="text-align:center;color:#9ca3af;padding:16px">Abra &quot;Ver detalhes&quot; para ver os itens.</td></tr>';

    const trackingHtml = order.trackingNumber
      ? '<div class="tracking"><strong>Rastreamento:</strong> ' +
        (order.carrier || 'Transportadora') + ' &mdash; ' + order.trackingNumber +
        (order.estimatedDelivery
          ? ' &nbsp;|&nbsp; <strong>Previs&atilde;o:</strong> ' + new Date(order.estimatedDelivery).toLocaleDateString('pt-BR')
          : '') + '</div>'
      : '';

    const shippingRow = shipping > 0
      ? '<div class="trow"><span>Frete</span><span>' + fmt(shipping) + '</span></div>' : '';
    const discountRow = discount > 0
      ? '<div class="trow"><span>Desconto</span><span style="color:#dc2626">&minus; ' + fmt(discount) + '</span></div>' : '';

    const css = [
      '*{box-sizing:border-box;margin:0;padding:0}',
      'body{font-family:Segoe UI,Arial,sans-serif;font-size:13px;color:#111;background:#fff;padding:32px}',
      '.wrap{max-width:780px;margin:0 auto}',
      '.header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #fe8917;padding-bottom:16px;margin-bottom:20px}',
      '.logo img{height:60px;width:auto;display:block}',
      '.logo{display:block}',
      '.logo span{color:#fe8917}',  /* kept for fallback */
      '.empresa{font-size:11px;color:#555;margin-top:4px;line-height:1.7}',
      '.titulo{text-align:right}',
      '.titulo h1{font-size:16px;font-weight:800;color:#374151;letter-spacing:1px}',
      '.num{font-size:22px;color:#fe8917;font-weight:900;margin-top:2px}',
      '.emitido{font-size:11px;color:#777;margin-top:4px}',
      '.badge{display:inline-block;padding:2px 10px;border-radius:50px;font-size:11px;font-weight:700;background:#fef3c7;color:#92400e}',
      '.badge.delivered,.badge.completed{background:#d1fae5;color:#065f46}',
      '.badge.shipped{background:#ede9fe;color:#5b21b6}',
      '.badge.processing{background:#dbeafe;color:#1d4ed8}',
      '.badge.cancelled{background:#fee2e2;color:#dc2626}',
      '.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:20px}',
      '.box{border:1px solid #e5e7eb;border-radius:8px;padding:12px 14px}',
      '.box h3{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#fe8917;margin-bottom:8px;border-bottom:1px solid #f3f4f6;padding-bottom:4px}',
      '.box p{font-size:12px;line-height:1.75;color:#374151}',
      '.tracking{border:1px dashed #fe8917;border-radius:8px;padding:10px 14px;margin-bottom:20px;font-size:12px;color:#374151}',
      '.tracking strong{color:#fe8917}',
      '.items{margin-bottom:20px}',
      '.items h3{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#fe8917;margin-bottom:8px}',
      'table{width:100%;border-collapse:collapse;font-size:12px}',
      'thead tr{background:#f9fafb}',
      'th{padding:8px 10px;text-align:left;font-size:11px;color:#6b7280;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e5e7eb}',
      'td{padding:9px 10px;border-bottom:1px solid #f3f4f6;color:#374151}',
      '.totals{display:flex;justify-content:flex-end;margin-bottom:24px}',
      '.totals-box{width:260px}',
      '.trow{display:flex;justify-content:space-between;padding:5px 0;font-size:12px;color:#374151;border-bottom:1px solid #f3f4f6}',
      '.trow:last-child{border:none;font-size:15px;font-weight:800;padding-top:8px}',
      '.footer{border-top:1px solid #e5e7eb;padding-top:12px;text-align:center;font-size:10px;color:#9ca3af;line-height:1.8}',
      '@page{margin:10mm}',
      '@media print{body{padding:0}}',
    ].join(' ');

    const html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">' +
      '<title>Pedido #' + orderNum + '</title><style>' + css + '</style></head><body>' +
      '<div class="wrap">' +
      '<div class="header">' +
        '<div>' +
          '<div class="logo"><img src="' + window.location.origin + '/logo-ferragem-schneider.png" alt="Ferragens Schneider" onerror="this.style.display=\'none\'"></div>' +
          '<div class="empresa">Ferragens Schneider Ltda.<br>CNPJ: 14.654.331/0001-50<br>ecommerce@ferragemschneider.com<br>(55) 3412-2982</div>' +
        '</div>' +
        '<div class="titulo">' +
          '<h1>PEDIDO / COMPROVANTE</h1>' +
          '<div class="num">#' + orderNum + '</div>' +
          '<div class="emitido">Emitido em: ' + nowStr + '</div>' +
          '<div style="margin-top:6px"><span class="badge ' + (order.status || '') + '">' + orderStatus + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="grid">' +
        '<div class="box"><h3>Cliente</h3><p><strong>' + userName + '</strong><br>' + userEmail + userPhone + '</p></div>' +
        '<div class="box"><h3>Endere&ccedil;o de entrega</h3><p>' + addrLines + '</p></div>' +
        '<div class="box"><h3>Pagamento</h3><p><strong>M&eacute;todo:</strong> ' + payMethod + '<br><strong>Status:</strong> ' + payStatus + orderDate + '</p></div>' +
        '<div class="box"><h3>Vendedor</h3><p>Ferragens Schneider<br>ecommerce@ferragemschneider.com<br>Rua Cabo Lu&iacute;s Quevedo, 4475<br>Uruguaiana &mdash; RS<br>(55) 3412-2982</p></div>' +
      '</div>' +
      trackingHtml +
      '<div class="items"><h3>Itens do pedido</h3>' +
        '<table><thead><tr><th>Produto</th><th style="text-align:center">Qtd</th><th style="text-align:right">Pre&ccedil;o unit.</th><th style="text-align:right">Subtotal</th></tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody></table>' +
      '</div>' +
      '<div class="totals"><div class="totals-box">' +
        '<div class="trow"><span>Subtotal</span><span>' + fmt(subtotal) + '</span></div>' +
        shippingRow + discountRow +
        '<div class="trow"><span>TOTAL</span><span style="color:#fe8917">' + fmt(total) + '</span></div>' +
      '</div></div>' +
      '<div class="footer">Este documento &eacute; um comprovante de pedido gerado eletronicamente pela plataforma Ferragens Schneider.<br>' +
        'N&atilde;o possui validade como Nota Fiscal Eletr&ocirc;nica (NF-e).<br>' +
        'Para emiss&atilde;o de NF-e oficial: ecommerce@ferragemschneider.com' +
      '</div></div></body></html>';

    // Abre nova aba com o comprovante
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.onload = function() { win.print(); };
      // Fallback se onload não disparar
      setTimeout(function() { try { win.print(); } catch { /* janela fechada antes do print */ } }, 600);
    } else {
      toast.warning('O navegador bloqueou a janela do comprovante. Permita pop-ups para este site e tente de novo.');
    }
  } catch (err) {
    console.error('Erro ao gerar comprovante:', err);
    toast.error('Não foi possível gerar o comprovante. Tente de novo.');
  }
}
