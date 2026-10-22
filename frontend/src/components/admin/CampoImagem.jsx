import { useId, useRef, useState } from 'react';
import { ImageSquare, Trash } from '@phosphor-icons/react';
import api from '../../services/api';
import Button from '../ui/Button';
import { mensagemDeErro } from '../../utils/apiError';
import './CampoImagem.css';

const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Lê largura e altura antes de enviar (para conferir a proporção). */
const medir = (arquivo) => new Promise((ok) => {
  const url = URL.createObjectURL(arquivo);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); ok({ largura: img.width, altura: img.height }); };
  img.onerror = () => { URL.revokeObjectURL(url); ok(null); };
  img.src = url;
});

/**
 * Uma imagem: arrasta ou escolhe, envia (POST /upload/image) e devolve a URL.
 * Banners, categorias e configurações tinham cada um a sua cópia desse fluxo.
 *
 * @param {string} [dica] o que a imagem precisa ter (tamanho, proporção)
 * @param {(medidas:{largura:number, altura:number}) => string|null} [validar]
 *        devolve a mensagem de erro, ou null se a imagem serve
 */
export default function CampoImagem({ label, value, onChange, dica, obrigatorio = false, validar }) {
  const id = useId();
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [sobre, setSobre] = useState(false);

  const enviar = async (arquivo) => {
    if (!arquivo) return;
    setErro('');
    if (!TIPOS.includes(arquivo.type)) { setErro('Use JPG, PNG, WEBP ou GIF.'); return; }
    if (arquivo.size > MAX_BYTES) { setErro('A imagem passa de 5 MB.'); return; }
    if (validar) {
      const medidas = await medir(arquivo);
      const problema = medidas ? validar(medidas) : 'Não foi possível ler a imagem.';
      if (problema) { setErro(problema); return; }
    }
    setEnviando(true);
    try {
      const dados = await new Promise((ok, falha) => {
        const leitor = new FileReader();
        leitor.onload = () => ok(leitor.result);
        leitor.onerror = falha;
        leitor.readAsDataURL(arquivo);
      });
      const { data } = await api.post('/upload/image', { imageData: dados });
      onChange(data.imageUrl);
    } catch (err) {
      setErro(mensagemDeErro(err, 'Não foi possível enviar a imagem.'));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="ci">
      <span className="ui-field-label" id={`${id}-rotulo`}>
        {label}{!obrigatorio && <span className="ui-field-optional"> (opcional)</span>}
      </span>
      <div
        className={`ci-area${sobre ? ' is-sobre' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setSobre(true); }}
        onDragLeave={() => setSobre(false)}
        onDrop={(e) => { e.preventDefault(); setSobre(false); enviar(e.dataTransfer.files?.[0]); }}
      >
        {value ? (
          <img src={value} alt="" className="ci-previa" />
        ) : (
          <span className="ci-vazio"><ImageSquare size={28} aria-hidden="true" /></span>
        )}
        <div className="ci-acoes">
          <Button size="sm" variant="secondary" loading={enviando} onClick={() => inputRef.current?.click()} aria-describedby={`${id}-rotulo`}>
            {value ? 'Trocar imagem' : 'Escolher imagem'}
          </Button>
          {value && !obrigatorio && (
            <Button size="sm" variant="ghost" iconLeft={<Trash size={16} />} onClick={() => onChange('')}>Remover</Button>
          )}
          <small>{dica || 'Ou arraste a imagem para cá. Até 5 MB.'}</small>
        </div>
        <input ref={inputRef} type="file" accept={TIPOS.join(',')} hidden onChange={(e) => { enviar(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {erro && <p className="ui-field-error" role="alert">{erro}</p>}
    </div>
  );
}
