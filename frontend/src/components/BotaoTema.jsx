import { useEffect, useState } from 'react';
import { Moon, Sun } from '@phosphor-icons/react';
import { escolherTema, temaAtual, temaEscolhido } from '../utils/tema';
import './BotaoTema.css';

/**
 * Alterna entre claro e escuro. O rótulo diz o que o clique faz ("Usar tema
 * escuro"), não o estado — botão de ícone com estado é ambíguo.
 * `comTexto`: versão do menu do celular, com o rótulo visível.
 */
export default function BotaoTema({ comTexto = false, className = '' }) {
  const [tema, setTema] = useState(temaAtual);

  // Sem escolha salva, acompanha a troca de tema do sistema na hora.
  useEffect(() => {
    const consulta = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!consulta) return undefined;
    const aoMudar = () => { if (!temaEscolhido()) setTema(temaAtual()); };
    consulta.addEventListener?.('change', aoMudar);
    return () => consulta.removeEventListener?.('change', aoMudar);
  }, []);

  const proximo = tema === 'escuro' ? 'claro' : 'escuro';
  const rotulo = proximo === 'escuro' ? 'Usar tema escuro' : 'Usar tema claro';
  const Icone = proximo === 'escuro' ? Moon : Sun;

  return (
    <button
      type="button"
      className={`botao-tema${comTexto ? ' botao-tema--texto' : ''} ${className}`.trim()}
      onClick={() => { escolherTema(proximo); setTema(proximo); }}
      aria-label={comTexto ? undefined : rotulo}
      title={comTexto ? undefined : rotulo}
    >
      <Icone size={20} aria-hidden="true" />
      {comTexto && <span>{rotulo}</span>}
    </button>
  );
}
