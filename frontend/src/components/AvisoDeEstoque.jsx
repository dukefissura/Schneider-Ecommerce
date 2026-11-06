import { useState } from 'react';
import { BellSimple } from '@phosphor-icons/react';
import api from '../services/api';
import Button from './ui/Button';
import { Input } from './ui/Field';
import { toast } from './ui/feedback';
import { useAuth } from '../context/AuthContext';
import { camposDoErro, mensagemDeErro } from '../utils/apiError';
import './AvisoDeEstoque.css';

/**
 * "Avise-me quando chegar", no lugar do botão de compra de produto esgotado.
 * O e-mail serve só a este aviso: sai uma vez quando o estoque volta e é
 * apagado (ou some em 6 meses se o produto não voltar) — o texto diz isso
 * porque é o que o servidor faz (AvisoDeEstoqueService).
 */
export default function AvisoDeEstoque({ productId }) {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email || '');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState(null);

  const pedir = async (e) => {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const { data } = await api.post(`/products/${productId}/aviso`, { email: email.trim() });
      setFeito({ email: email.trim(), token: data.token });
    } catch (err) {
      setErro(camposDoErro(err).email || mensagemDeErro(err, 'Não foi possível registrar o aviso. Tente de novo.'));
    } finally {
      setEnviando(false);
    }
  };

  const cancelar = async () => {
    try {
      await api.delete(`/avisos/${feito.token}`);
      toast.success('Aviso cancelado. Seu e-mail foi apagado.');
      setFeito(null);
    } catch (err) {
      toast.error(mensagemDeErro(err, 'Não foi possível cancelar.'));
    }
  };

  if (feito) {
    return (
      <div className="aviso aviso--feito" role="status">
        <BellSimple size={20} aria-hidden="true" />
        <p>
          Pronto. Mandamos um e-mail para <strong>{feito.email}</strong> quando o produto voltar.
          {feito.token && <> <button type="button" className="aviso-cancelar" onClick={cancelar}>Cancelar aviso</button></>}
        </p>
      </div>
    );
  }

  return (
    <form className="aviso" onSubmit={pedir} noValidate>
      <p className="aviso-titulo"><BellSimple size={20} aria-hidden="true" /> Avise-me quando chegar</p>
      <div className="aviso-linha">
        <Input
          label="Seu e-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setErro(''); }}
          error={erro}
          required
          hint="Usado só para este aviso, uma vez, e apagado depois."
        />
        <Button type="submit" loading={enviando} disabled={!email.trim()}>Avisar</Button>
      </div>
    </form>
  );
}
