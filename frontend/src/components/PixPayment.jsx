import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, CheckCircle, Copy, WhatsappLogo } from '@phosphor-icons/react';
import api from '../services/api';
import Button from './ui/Button';
import { formatarMoeda } from '../utils/format';
import { whatsappLink } from '../utils/whatsapp';
import { useStoreSettings } from '../context/StoreSettingsContext';
import './PixPayment.css';

const INTERVALO_CONSULTA_MS = 5000;

const doisDigitos = (n) => String(n).padStart(2, '0');

/** Tempo restante ate `expiraEm`, atualizado a cada segundo. */
function useContagem(expiraEm) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!expiraEm) return undefined;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [expiraEm]);
  if (!expiraEm) return null;
  const ms = new Date(expiraEm).getTime() - agora;
  if (Number.isNaN(ms)) return null;
  return Math.max(0, ms);
}

/**
 * Tela do PIX depois de gerar a cobranca.
 *
 * Antes: o QR aparecia, um botao "Já realizei o pagamento" levava a uma
 * pagina generica, e o cliente nao sabia se o pagamento tinha entrado nem
 * quanto tempo o codigo valia. Agora a tela consulta o status a cada 5 s e
 * troca sozinha quando o pagamento e confirmado; mostra o prazo do codigo; e
 * o botao de copiar confirma que copiou.
 *
 * @param {{ paymentId, pixQrCodeBase64, pixCopyPaste, expiresAt, amount? }} pix
 */
export default function PixPayment({ pix, orderId, amount }) {
  const navigate = useNavigate();
  const { settings } = useStoreSettings();
  const [copiado, setCopiado] = useState(false);
  const [pago, setPago] = useState(false);
  const timerCopia = useRef(null);
  const restante = useContagem(pix?.expiresAt);
  const expirou = restante === 0;

  useEffect(() => () => clearTimeout(timerCopia.current), []);

  // Consulta o status ate confirmar, falhar ou o codigo expirar. A
  // confirmacao de verdade vem do webhook no servidor; aqui so se le o
  // resultado.
  useEffect(() => {
    if (!pix?.paymentId || pago || expirou) return undefined;
    let ativo = true;
    const t = setInterval(async () => {
      try {
        const { data } = await api.get(`/payments/status/${pix.paymentId}`, { semProgresso: true });
        if (!ativo) return;
        if (data.internalStatus === 'completed') {
          setPago(true);
          setTimeout(() => navigate(`/order-confirmation/${orderId}?payment=success`), 1800);
        } else if (data.internalStatus === 'failed') {
          navigate(`/order-confirmation/${orderId}?payment=failure`);
        }
      } catch {
        // Falha de rede numa consulta nao interrompe as proximas.
      }
    }, INTERVALO_CONSULTA_MS);
    return () => { ativo = false; clearInterval(t); };
  }, [pix?.paymentId, pago, expirou, orderId, navigate]);

  const copiar = async () => {
    if (!pix?.pixCopyPaste) return;
    try {
      await navigator.clipboard.writeText(pix.pixCopyPaste);
    } catch {
      // Navegador sem permissao de area de transferencia: seleciona o campo
      // para o cliente copiar na mao.
      document.getElementById('pix-codigo')?.select();
      return;
    }
    setCopiado(true);
    clearTimeout(timerCopia.current);
    timerCopia.current = setTimeout(() => setCopiado(false), 2500);
  };

  if (pago) {
    return (
      <div className="pix-paid" role="status">
        <span className="pix-paid-icon"><Check weight="bold" aria-hidden="true" /></span>
        <h3>Pagamento confirmado</h3>
        <p>Recebemos o seu PIX. Abrindo o resumo do pedido…</p>
      </div>
    );
  }

  const minutos = restante !== null ? Math.floor(restante / 60000) : null;
  const segundos = restante !== null ? Math.floor((restante % 60000) / 1000) : null;

  return (
    <div className="pix-payment">
      {amount !== undefined && (
        <p className="pix-amount">Valor do PIX: <strong>{formatarMoeda(amount)}</strong></p>
      )}

      {pix.pixQrCodeBase64 && !expirou && (
        <img
          src={`data:image/png;base64,${pix.pixQrCodeBase64}`}
          alt="QR Code do PIX para escanear no app do banco"
          className="pix-qrcode motion-scale-in"
          width="220"
          height="220"
        />
      )}

      {expirou ? (
        <p className="pix-expired" role="alert">
          Este código expirou. Volte uma etapa e gere um novo PIX.
        </p>
      ) : (
        <>
          <p className="pix-instruction">No app do banco, escaneie o QR code ou use o PIX copia e cola:</p>
          <div className="pix-copy-row">
            <label htmlFor="pix-codigo" className="visually-hidden">Código PIX copia e cola</label>
            <input id="pix-codigo" className="pix-code" value={pix.pixCopyPaste || ''} readOnly onFocus={(e) => e.target.select()} />
            <Button variant={copiado ? 'secondary' : 'primary'} onClick={copiar} iconLeft={copiado ? <CheckCircle weight="fill" /> : <Copy />}>
              <span aria-live="polite">{copiado ? 'Copiado' : 'Copiar código'}</span>
            </Button>
          </div>
          {restante !== null && (
            <p className="pix-timer" aria-live="off">
              O código vale por mais <strong>{minutos}:{doisDigitos(segundos)}</strong>
            </p>
          )}
          <p className="pix-waiting" role="status">
            <span className="pix-waiting-dot" aria-hidden="true" />
            Esperando o pagamento — esta tela atualiza sozinha.
          </p>
        </>
      )}

      <a className="pix-help" href={whatsappLink(settings, `Olá! Tenho uma dúvida sobre o PIX do pedido #${orderId}.`)} target="_blank" rel="noopener noreferrer">
        <WhatsappLogo aria-hidden="true" /> Problema com o PIX? Fale com a loja
      </a>
    </div>
  );
}
