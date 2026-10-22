import { useEffect, useRef, useState } from 'react';
import { WarningCircle } from '@phosphor-icons/react';
import api from '../services/api';
import Button from './ui/Button';
import { Input } from './ui/Field';
import { Checkbox } from './ui/Choice';
import { camposDoErro, mensagemDeErro } from '../utils/apiError';
import './AddressForm.css';

const ENDERECO_VAZIO = {
  name: '', phone: '', cep: '', street: '', number: '',
  complement: '', neighborhood: '', city: '', state: '', isDefault: false,
};

/**
 * Formulario de endereco novo, com rua/bairro/cidade preenchidos pelo CEP.
 * Usado no checkout e em Minha conta; o perfil tinha uma copia sem nome e
 * telefone do destinatario, campos que o servidor exige.
 *
 * @param {{name?:string, phone?:string}} [inicial] dados da conta para nao
 *        digitar de novo
 */
export default function AddressForm({ onSalvo, onCancelar, podeCancelar, inicial }) {
  const [form, setForm] = useState(() => ({ ...ENDERECO_VAZIO, ...inicial }));
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [avisoCep, setAvisoCep] = useState('');
  const numeroRef = useRef(null);
  const ultimoCep = useRef('');

  const mudar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [campo]: valor }));
    if (erros[campo]) setErros((x) => ({ ...x, [campo]: undefined }));
  };

  // Com 8 digitos, busca o endereco no servidor (que consulta o ViaCEP) e
  // leva o cursor ao numero — o unico dado que o CEP nao responde.
  const digitos = form.cep.replace(/\D/g, '');
  useEffect(() => {
    if (digitos.length !== 8 || digitos === ultimoCep.current) return undefined;
    ultimoCep.current = digitos;
    let ativo = true;
    setBuscandoCep(true);
    setAvisoCep('');
    api.get(`/shipping/cep/${digitos}`, { semProgresso: true })
      .then(({ data }) => {
        if (!ativo) return;
        setForm((f) => ({
          ...f,
          street: data.street || f.street,
          neighborhood: data.neighborhood || f.neighborhood,
          city: data.city || f.city,
          state: data.state || f.state,
        }));
        numeroRef.current?.focus();
      })
      .catch((err) => {
        if (ativo) setAvisoCep(err.response?.data?.message || 'Não conseguimos buscar o CEP. Preencha o endereço.');
      })
      .finally(() => ativo && setBuscandoCep(false));
    return () => { ativo = false; };
  }, [digitos]);

  const validar = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Informe o nome de quem vai receber.';
    if (form.phone.replace(/\D/g, '').length < 10) e.phone = 'Informe o telefone com DDD.';
    if (digitos.length !== 8) e.cep = 'O CEP tem 8 números.';
    if (!form.street.trim()) e.street = 'Informe a rua.';
    if (!form.number.trim()) e.number = 'Informe o número (ou "s/n").';
    if (!form.neighborhood.trim()) e.neighborhood = 'Informe o bairro.';
    if (!form.city.trim()) e.city = 'Informe a cidade.';
    if (!/^[A-Za-z]{2}$/.test(form.state.trim())) e.state = 'Use a sigla do estado, como RS.';
    return e;
  };

  const salvar = async (ev) => {
    ev.preventDefault();
    const e = validar();
    setErros(e);
    const primeiro = Object.keys(e)[0];
    if (primeiro) {
      document.getElementById(`end-${primeiro}`)?.focus();
      return;
    }
    setSalvando(true);
    try {
      const r = await api.post('/addresses', { ...form, state: form.state.trim().toUpperCase() });
      onSalvo(r.data);
    } catch (err) {
      // Campo recusado pelo servidor fica marcado nele mesmo, não só no topo.
      setErros({ ...camposDoErro(err), geral: mensagemDeErro(err, 'Não foi possível salvar o endereço. Tente de novo.') });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={salvar} className="address-form" noValidate>
      {erros.geral && <p className="address-form-alert" role="alert"><WarningCircle size={18} aria-hidden="true" /> {erros.geral}</p>}
      <div className="address-form-grid">
        <Input id="end-name" label="Nome de quem recebe" autoComplete="name" value={form.name} onChange={mudar('name')} error={erros.name} required className="address-col-2" />
        <Input id="end-phone" label="Telefone" mask="telefone" value={form.phone} onChange={mudar('phone')} error={erros.phone} required />
        <Input
          id="end-cep"
          label="CEP"
          mask="cep"
          value={form.cep}
          onChange={mudar('cep')}
          error={erros.cep}
          hint={buscandoCep ? 'Buscando endereço…' : avisoCep || undefined}
          required
        />
        <Input id="end-street" label="Rua" autoComplete="address-line1" value={form.street} onChange={mudar('street')} error={erros.street} required className="address-col-2" />
        <Input id="end-number" ref={numeroRef} label="Número" inputMode="numeric" autoComplete="off" value={form.number} onChange={mudar('number')} error={erros.number} required />
        <Input id="end-complement" label="Complemento" optional autoComplete="address-line2" value={form.complement} onChange={mudar('complement')} />
        <Input id="end-neighborhood" label="Bairro" autoComplete="address-level3" value={form.neighborhood} onChange={mudar('neighborhood')} error={erros.neighborhood} required />
        <Input id="end-city" label="Cidade" autoComplete="address-level2" value={form.city} onChange={mudar('city')} error={erros.city} required />
        <Input id="end-state" label="Estado (sigla)" autoComplete="address-level1" maxLength={2} value={form.state} onChange={mudar('state')} error={erros.state} required />
      </div>
      <Checkbox label="Usar como endereço padrão" checked={form.isDefault} onChange={mudar('isDefault')} />
      <div className="address-form-actions">
        {podeCancelar && <Button variant="ghost" onClick={onCancelar}>Cancelar</Button>}
        <Button type="submit" loading={salvando}>Salvar endereço</Button>
      </div>
    </form>
  );
}
