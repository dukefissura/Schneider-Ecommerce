import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImageSquare, Trash } from '@phosphor-icons/react';
import { toast } from '../ui/feedback';
import './GerenciadorDeFotos.css';

export const MAX_FOTOS = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Fotos do produto: solta arquivos na área (ou escolhe), vê a prévia, muda a
 * ordem arrastando ou pelos botões ← → (teclado), remove. A primeira foto é a
 * do card na loja.
 *
 * `fotos` mistura as já salvas ({ id, imageUrl }) e as novas
 * ({ chave, arquivo, previa }); quem salva decide o que enviar.
 */
export default function GerenciadorDeFotos({ fotos, onChange, enviando = null }) {
  const [sobre, setSobre] = useState(false);
  const arrastando = useRef(null);
  const inputRef = useRef(null);

  const adicionar = (arquivos) => {
    const vagas = MAX_FOTOS - fotos.length;
    if (vagas <= 0) { toast.warning(`Cada produto aceita até ${MAX_FOTOS} fotos.`); return; }
    const recusados = [];
    const novas = [];
    Array.from(arquivos).forEach((f) => {
      if (!TIPOS.includes(f.type)) recusados.push(`${f.name} (formato)`);
      else if (f.size > MAX_BYTES) recusados.push(`${f.name} (passa de 5 MB)`);
      else if (novas.length < vagas) novas.push({ chave: `${f.name}-${f.size}-${Math.random()}`, arquivo: f, previa: URL.createObjectURL(f) });
      else recusados.push(`${f.name} (limite de ${MAX_FOTOS})`);
    });
    if (recusados.length) toast.warning(`Ficaram de fora: ${recusados.join(', ')}.`);
    if (novas.length) onChange([...fotos, ...novas]);
  };

  const mover = (de, para) => {
    if (para < 0 || para >= fotos.length || de === para) return;
    const lista = [...fotos];
    const [item] = lista.splice(de, 1);
    lista.splice(para, 0, item);
    onChange(lista);
  };

  const remover = (i) => {
    const f = fotos[i];
    if (f.previa) URL.revokeObjectURL(f.previa);
    onChange(fotos.filter((_, j) => j !== i));
  };

  return (
    <div className="gf">
      {fotos.length > 0 && (
        <ol className="gf-lista" aria-label="Fotos do produto, na ordem da loja">
          {fotos.map((f, i) => (
            <li
              key={f.id || f.chave}
              className={`gf-item${i === 0 ? ' is-principal' : ''}`}
              draggable={!enviando}
              onDragStart={() => { arrastando.current = i; }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); e.stopPropagation(); mover(arrastando.current, i); arrastando.current = null; }}
            >
              <img src={f.previa || f.imageUrl} alt="" width={96} height={96} />
              {i === 0 && <span className="gf-tag">Principal</span>}
              {!f.id && <span className="gf-tag gf-tag--nova">Nova</span>}
              <div className="gf-acoes">
                <button type="button" onClick={() => mover(i, i - 1)} disabled={i === 0} aria-label={`Mover foto ${i + 1} para a esquerda`}><ArrowLeft size={14} aria-hidden="true" /></button>
                <button type="button" onClick={() => mover(i, i + 1)} disabled={i === fotos.length - 1} aria-label={`Mover foto ${i + 1} para a direita`}><ArrowRight size={14} aria-hidden="true" /></button>
                <button type="button" onClick={() => remover(i)} aria-label={`Remover foto ${i + 1}`} className="gf-remover"><Trash size={14} aria-hidden="true" /></button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {fotos.length < MAX_FOTOS && (
        <div
          className={`gf-zona${sobre ? ' is-sobre' : ''}`}
          onDragOver={(e) => { e.preventDefault(); if (e.dataTransfer.types.includes('Files')) setSobre(true); }}
          onDragLeave={() => setSobre(false)}
          onDrop={(e) => { e.preventDefault(); setSobre(false); if (e.dataTransfer.files?.length) adicionar(e.dataTransfer.files); }}
        >
          <ImageSquare size={28} aria-hidden="true" />
          <p>
            Arraste as fotos para cá ou{' '}
            <button type="button" className="gf-escolher" onClick={() => inputRef.current?.click()}>escolha no computador</button>
          </p>
          <small>JPG, PNG, WEBP ou GIF, até 5 MB cada. Faltam {MAX_FOTOS - fotos.length} de {MAX_FOTOS}.</small>
          <input ref={inputRef} type="file" accept={TIPOS.join(',')} multiple hidden onChange={(e) => { adicionar(e.target.files); e.target.value = ''; }} />
        </div>
      )}

      {enviando !== null && (
        <div className="gf-progresso" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={enviando} aria-label="Enviando fotos">
          <span style={{ width: `${enviando}%` }} />
          <small>Enviando fotos… {enviando}%</small>
        </div>
      )}
    </div>
  );
}
