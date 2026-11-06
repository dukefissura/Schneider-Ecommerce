import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CheckCircle, Info, Warning, WarningCircle, X } from '@phosphor-icons/react';
import { assinar, dismissToast, lerEstado } from './feedback';
import './Toaster.css';

const ICONES = { success: CheckCircle, error: WarningCircle, warning: Warning, info: Info };

function ItemToast({ item }) {
  const [pausado, setPausado] = useState(false);
  const restante = useRef(item.duration);
  const inicio = useRef(Date.now());

  // Some sozinho depois de `duration`, mas o tempo para enquanto o mouse ou o
  // foco estao nele — ninguem perde o "Desfazer" no meio da leitura.
  useEffect(() => {
    if (pausado || !item.duration) return undefined;
    inicio.current = Date.now();
    const t = setTimeout(() => dismissToast(item.id), restante.current);
    return () => {
      clearTimeout(t);
      restante.current -= Date.now() - inicio.current;
    };
  }, [pausado, item.duration, item.id]);

  const Icone = ICONES[item.tone] || Info;
  const acionar = (acao) => {
    acao.onClick?.();
    dismissToast(item.id);
  };

  return (
    <li
      className={`ui-toast ui-toast--${item.tone}`}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <Icone className="ui-toast-icon" size={20} weight="fill" aria-hidden="true" />
      {/* O papel fica na mensagem, não no <li>: um item de lista com
          role="alert" deixa de ser item e quebra a lista para o leitor de
          tela. Erro interrompe a leitura; o resto espera a vez. */}
      <p className="ui-toast-message" role={item.tone === 'error' ? 'alert' : 'status'}>{item.mensagem}</p>
      <div className="ui-toast-actions">
        {item.secondaryAction && (
          <button type="button" className="ui-toast-action ui-toast-action--secondary" onClick={() => acionar(item.secondaryAction)}>
            {item.secondaryAction.label}
          </button>
        )}
        {item.action && (
          <button type="button" className="ui-toast-action" onClick={() => acionar(item.action)}>
            {item.action.label}
          </button>
        )}
        <button type="button" className="ui-toast-close" onClick={() => dismissToast(item.id)} aria-label="Fechar aviso">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

/** Pilha de avisos. Montado uma vez no App. */
export default function Toaster() {
  const { toasts } = useSyncExternalStore(assinar, lerEstado, lerEstado);
  // aria-live="off" não anuncia nada: quem anuncia é o role de cada mensagem. O
  // atributo existe porque a janela do admin (Radix) esconde do leitor de tela
  // tudo o que está fora dela, menos o que tem aria-live. Sem ele, um erro ao
  // salvar com a janela aberta não seria lido.
  return (
    <ol className="ui-toaster" aria-label="Avisos" aria-live="off">
      {toasts.map((t) => <ItemToast key={t.id} item={t} />)}
    </ol>
  );
}
