import { useId, useState } from 'react';
import { Star } from '@phosphor-icons/react';
import api from '../services/api';
import Modal from './ui/Modal';
import Button from './ui/Button';
import { Input, Textarea } from './ui/Field';
import { toast } from './ui/feedback';
import { mensagemDeErro } from '../utils/apiError';
import './ReviewForm.css';

const ROTULOS = { 1: 'Ruim', 2: 'Fraco', 3: 'Bom', 4: 'Muito bom', 5: 'Excelente' };

/**
 * Nota de 1 a 5 como grupo de radios: setas do teclado trocam a nota, o
 * leitor de tela anuncia "4 estrelas, Muito bom" e a pergunta (legend). As
 * estrelas antigas eram cinco botoes soltos sem relacao entre si.
 */
function SeletorDeNota({ value, onChange }) {
  const nome = useId();
  const [sobre, setSobre] = useState(0);
  const mostrado = sobre || value;
  return (
    <fieldset className="star-selector">
      <legend className="ui-field-label">Sua nota</legend>
      <div className="stars-container" onMouseLeave={() => setSobre(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="star-option" onMouseEnter={() => setSobre(n)}>
            <input
              type="radio"
              name={nome}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="visually-hidden"
            />
            <Star size={32} weight={n <= mostrado ? 'fill' : 'regular'} className={n <= mostrado ? 'is-on' : ''} aria-hidden="true" />
            <span className="visually-hidden">{n} {n === 1 ? 'estrela' : 'estrelas'}, {ROTULOS[n]}</span>
          </label>
        ))}
      </div>
      <span className="rating-text" aria-hidden="true">{ROTULOS[mostrado]}</span>
    </fieldset>
  );
}

export default function ReviewForm({ onSubmitSuccess, isOpen, onClose, productId }) {
  const [form, setForm] = useState({ rating: 5, title: '', comment: '' });
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);

  const mudar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    setErros((x) => ({ ...x, [campo]: undefined }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setErros({ title: 'Escreva um título curto para a sua avaliação.' });
      document.getElementById('avaliacao-titulo')?.focus();
      return;
    }
    setEnviando(true);
    try {
      await api.post('/reviews', { productId: Number(productId), ...form, title: form.title.trim() });
      toast.success('Avaliação publicada. Obrigado por contar como foi.');
      setForm({ rating: 5, title: '', comment: '' });
      onSubmitSuccess?.();
      onClose?.();
    } catch (err) {
      setErros({ geral: mensagemDeErro(err, 'Não foi possível enviar a avaliação. Tente de novo.') });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Avaliar este produto"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={enviando}>Cancelar</Button>
          <Button type="submit" form="form-avaliacao" loading={enviando}>Publicar avaliação</Button>
        </>
      )}
    >
      <form id="form-avaliacao" onSubmit={enviar} className="review-form" noValidate>
        <SeletorDeNota value={form.rating} onChange={(n) => setForm((f) => ({ ...f, rating: n }))} />
        <Input
          id="avaliacao-titulo"
          label="Título"
          value={form.title}
          onChange={mudar('title')}
          maxLength={100}
          required
          error={erros.title}
          hint={`${form.title.length}/100 — por exemplo: “Fácil de instalar”`}
        />
        <Textarea
          label="Comentário"
          optional
          value={form.comment}
          onChange={mudar('comment')}
          maxLength={1000}
          rows={5}
          hint={`${form.comment.length}/1000 — como foi usar o produto?`}
        />
        {erros.geral && <p className="ui-field-error" role="alert">{erros.geral}</p>}
      </form>
    </Modal>
  );
}
