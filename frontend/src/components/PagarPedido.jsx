import { useState } from 'react';
import { CreditCard, Lock, QrCode } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { pixDiscountForItems, round2 } from '../utils/pricing';
import { formatarMoeda } from '../utils/format';
import { cpfValido, formatarCpf } from '../utils/masks';
import { gerarPix, irParaMercadoPago } from '../utils/pagamento';
import PixPayment from './PixPayment';
import Button from './ui/Button';
import { Input } from './ui/Field';
import { RadioGroup } from './ui/Choice';
import './PagarPedido.css';

/**
 * Pagamento de um pedido que ficou pendente (o cliente fechou a aba do PIX,
 * o codigo expirou, o cartao foi recusado). Antes so dava para pagar dentro
 * do checkout, logo depois de criar o pedido; saindo dali, o pedido ficava
 * sem caminho para ser pago e expirava.
 */
export default function PagarPedido({ pedido }) {
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const [metodo, setMetodo] = useState('pix');
  const [cpf, setCpf] = useState(() => formatarCpf(user?.cpf || ''));
  const [erroCpf, setErroCpf] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [pix, setPix] = useState(null);

  // Mesma regra do servidor: desconto por linha do pedido, sobre o preco
  // gravado no item (nao o preco atual do produto).
  const itens = (pedido.OrderItems || []).map((i) => ({
    price: i.price,
    quantity: i.quantity,
    pixDiscountPercent: i.Product?.pixDiscountPercent,
  }));
  const total = parseFloat(pedido.totalPrice) || 0;
  const descontoPix = pixDiscountForItems(itens, settings.pixDiscount);
  const totalPix = round2(Math.max(0.01, total - descontoPix));

  const pagar = async () => {
    if (metodo === 'pix' && !cpfValido(cpf)) {
      setErroCpf('Confira o CPF: ele é exigido pelo Banco Central para gerar o PIX.');
      return;
    }
    setErroCpf('');
    setErro('');
    setEnviando(true);
    try {
      if (metodo === 'pix') setPix(await gerarPix({ orderId: pedido.id, user, cpf }));
      else await irParaMercadoPago(pedido.id);
    } catch (err) {
      setErro(err.response?.data?.message || 'Não foi possível iniciar o pagamento. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  };

  if (pix) return <PixPayment pix={pix} orderId={pedido.id} amount={pix.amountCharged} />;

  return (
    <div className="pagar-pedido">
      <RadioGroup
        legend="Forma de pagamento"
        name={`pagar-${pedido.id}`}
        value={metodo}
        onChange={setMetodo}
        className="pagar-pedido-opcoes"
        options={[
          {
            value: 'pix',
            label: <span className="pagar-pedido-op"><QrCode size={20} aria-hidden="true" /> PIX · {formatarMoeda(totalPix)}</span>,
            hint: 'Aprovação na hora.',
          },
          {
            value: 'mercadopago',
            label: <span className="pagar-pedido-op"><CreditCard size={20} aria-hidden="true" /> Cartão ou boleto · {formatarMoeda(total)}</span>,
            hint: 'No site do Mercado Pago: cartão em até 12x ou boleto.',
          },
        ]}
      />
      {metodo === 'pix' && (
        <Input
          label="CPF de quem paga"
          mask="cpf"
          value={cpf}
          onChange={(e) => { setCpf(e.target.value); setErroCpf(''); }}
          error={erroCpf || undefined}
          className="pagar-pedido-cpf"
          required
        />
      )}
      {erro && <p className="pagar-pedido-erro" role="alert">{erro}</p>}
      <Button onClick={pagar} loading={enviando} iconLeft={<Lock size={18} />}>
        {metodo === 'pix' ? `Gerar PIX de ${formatarMoeda(totalPix)}` : 'Ir para o Mercado Pago'}
      </Button>
    </div>
  );
}
