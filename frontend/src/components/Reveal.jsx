import useReveal from '../utils/useReveal';

/** Secao que aparece ao entrar na tela (ver useReveal e .reveal no motion.css). */
export default function Reveal({ as: Tag = 'section', className = '', children, ...resto }) {
  const [ref, visivel] = useReveal();
  return (
    <Tag ref={ref} className={`reveal${visivel ? ' is-visible' : ''} ${className}`} {...resto}>
      {children}
    </Tag>
  );
}
