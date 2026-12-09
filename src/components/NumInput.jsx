import { useEffect, useState } from 'react';

/* Número que se puede escribir con coma o punto (27,5 · 7.5).
   Guarda el texto mientras escribes y avisa con el número cuando es válido. */
const show = (v) => (v == null ? '' : String(v).replace('.', ','));
const parse = (t) => {
  const s = String(t).replace(',', '.').trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined; // undefined: a medio escribir («27,»)
};

export default function NumInput({ value, onChange, decimals = true, ...props }) {
  const [text, setText] = useState(show(value));
  const [focus, setFocus] = useState(false);

  // Si el valor cambia desde fuera (otra serie, la notificación…), se actualiza
  useEffect(() => {
    if (!focus) setText(show(value));
  }, [value, focus]);

  return (
    <input
      {...props}
      type="text"
      inputMode={decimals ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={text}
      onFocus={(e) => {
        setFocus(true);
        // Al tocar, el número queda seleccionado: lo que escribas lo sustituye (10 → 12, sin borrar)
        const el = e.target;
        setTimeout(() => {
          try {
            if (document.activeElement === el) el.setSelectionRange(0, el.value.length);
          } catch {
            /* algunos campos no dejan seleccionar */
          }
        }, 0);
        props.onFocus?.(e);
      }}
      onMouseUp={(e) => {
        // En Safari el «mouseup» quitaría la selección recién hecha
        e.preventDefault();
        props.onMouseUp?.(e);
      }}
      onBlur={(e) => {
        setFocus(false);
        setText(show(value));
        props.onBlur?.(e);
      }}
      onChange={(e) => {
        const raw = decimals ? e.target.value.replace(/[^\d.,]/g, '') : e.target.value.replace(/\D/g, '');
        setText(raw);
        const n = parse(raw);
        if (n !== undefined) onChange(n);
        else if (/[.,]$/.test(raw)) onChange(parse(raw.slice(0, -1)) ?? null);
      }}
    />
  );
}
