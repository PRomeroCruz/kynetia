import { Children, isValidElement } from 'react';
import CenterPicker from './CenterPicker.jsx';

/* Texto plano de un nodo de React (para la etiqueta de cada opción) */
const textOf = (n) => (n == null || typeof n === 'boolean' ? '' : Array.isArray(n) ? n.map(textOf).join('') : isValidElement(n) ? textOf(n.props.children) : String(n));

/**
 * Sustituto del desplegable nativo que se abre en el centro de la pantalla (CenterPicker).
 * Misma forma de uso: value, onChange(e) con e.target.value y <option> como hijos.
 */
export default function Select({ value, onChange, children, title = 'Elige una opción', 'aria-label': aria, className = '', inline = false }) {
  const options = Children.toArray(children)
    .filter((c) => isValidElement(c) && c.type === 'option')
    .map((c) => {
      const label = textOf(c.props.children);
      return [c.props.value !== undefined ? c.props.value : label, label];
    });
  const current = options.find(([v]) => String(v) === String(value))?.[0];
  return (
    <CenterPicker
      value={current}
      options={options}
      list={options.length > 6 || options.some(([, n]) => n.length > 18)}
      onChange={(v) => onChange?.({ target: { value: v } })}
      label={aria || title}
      title={title}
      placeholder={options[0]?.[1] || 'Elige'}
      className={className}
      inline={inline}
    />
  );
}
