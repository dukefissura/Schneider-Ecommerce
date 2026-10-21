import './Spinner.css';

/** Indicador de carregamento com nome acessível ("Carregando" por padrão). */
export default function Spinner({ size = 'md', label = 'Carregando', className = '' }) {
  return (
    <span className={`ui-spinner ui-spinner--${size} ${className}`} role="status">
      <span className="visually-hidden">{label}</span>
    </span>
  );
}
