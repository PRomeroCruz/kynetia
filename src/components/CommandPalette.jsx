import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { SECTIONS } from '../data/sections.js';
import { useStore } from '../store/StoreContext.jsx';
import { useGuide } from './Guide.jsx';
import { allExerciseNames } from '../lib/training.js';
import { currentMeal, templateMacros, templatesOf } from '../lib/nutrition.js';
import { today } from '../lib/dates.js';
import { navigate } from '../lib/nav.js';
import { applyTheme } from '../lib/theme.js';
import { useAccount } from '../store/AccountContext.jsx';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/* Buscador rápido: Ctrl + K (o ⌘ + K) para ir a cualquier sitio o hacer algo */
export default function CommandPalette({ open, onClose }) {
  const { state, addFood, updateSettings, notify } = useStore();
  const guide = useGuide();
  const account = useAccount();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const input = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setSel(0);
      setTimeout(() => input.current?.focus(), 10);
    }
  }, [open]);

  const go = (id, tab) => () => {
    if (tab) sessionStorage.setItem(tab[0], tab[1]);
    navigate(id);
  };

  const items = useMemo(() => {
    const base = [
      ...SECTIONS.filter((s) => !s.hidden && (!s.admin || account.user?.role === 'admin')).map((s) => ({ group: 'Ir a', icon: s.icon, label: s.label, hint: s.sub || '', run: go(s.id) })),
      ...(account.user
        ? [{ group: 'Cuenta', icon: 'calendario', label: 'Sincronizar ahora', hint: account.user.email, run: () => account.syncNow() }]
        : account.server === 'ok'
          ? [{ group: 'Cuenta', icon: 'perfil', label: 'Entrar o crear cuenta', hint: 'Tus datos en todos tus dispositivos', run: go('acceso') }]
          : []),
      { group: 'Acciones', icon: 'pesa', label: 'Empezar el entreno de hoy', hint: 'Entreno', run: go('entreno') },
      { group: 'Acciones', icon: 'ruta', label: 'Apuntar una carrera', hint: 'Entreno · Carrera', run: go('entreno', ['kynetia-tab', 'run']) },
      { group: 'Acciones', icon: 'cronometro', label: 'Apuntar un test Hyrox', hint: 'Entreno · Hyrox', run: go('entreno', ['kynetia-tab', 'hyrox']) },
      { group: 'Acciones', icon: 'balanza', label: 'Pesarme hoy', hint: 'Metabolismo', run: go('metabolismo') },
      { group: 'Acciones', icon: 'estrella', label: 'Crear una rutina', hint: 'Ejercicios · Mis rutinas', run: go('ejercicios', ['kynetia-ex-tab', 'routines']) },
      { group: 'Acciones', icon: 'escudo', label: 'Descargar copia de seguridad', hint: 'Perfil · Datos', run: go('perfil', ['kynetia-perfil-tab', 'datos']) },
      {
        group: 'Acciones',
        icon: 'luna',
        label: state.settings.tema === 'claro' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro',
        hint: 'Apariencia',
        run: () => {
          const tema = state.settings.tema === 'claro' ? 'oscuro' : 'claro';
          applyTheme(tema, true);
          updateSettings({ tema });
        }
      },
      { group: 'Acciones', icon: 'progreso', label: 'Informe del mes en PDF', hint: 'Imprimir o guardar', run: go('informe') },
      {
        group: 'Acciones',
        icon: 'calendario',
        label: 'Descargar Excel con todos mis datos',
        hint: 'Gimnasio, carrera, peso, comida…',
        run: () => import('../lib/export.js').then((m) => m.downloadExcel(state))
      },
      { group: 'Acciones', icon: 'info', label: 'Instalar Kynetia en el móvil', hint: 'Perfil · Datos', run: go('perfil', ['kynetia-perfil-tab', 'datos']) },
      ...templatesOf(state).map((t) => ({
        group: 'Añadir comida',
        icon: 'comida',
        label: `Añadir «${t.n}»`,
        hint: `A ${currentMeal()} de hoy`,
        run: () => {
          addFood(today(), { n: t.n, g: null, src: 'tpl', m: currentMeal(), ...templateMacros(state, t) });
          notify(`Añadido a ${currentMeal()}: ${t.n}`);
        }
      }))
    ];
    const ex = allExerciseNames().map((n) => ({ group: 'Técnica de ejercicios', icon: 'ejercicios', label: n, hint: 'Ver cómo se hace', run: () => guide.open(n) }));
    const nq = norm(q.trim());
    if (!nq) return base.filter((i) => i.group !== 'Añadir comida').slice(0, 14);
    const score = (i) => {
      const l = norm(i.label);
      if (l.startsWith(nq)) return 0;
      if (l.includes(nq)) return 1;
      return norm(i.hint).includes(nq) ? 2 : 9;
    };
    return [...base, ...ex]
      .map((i) => ({ ...i, s: score(i) }))
      .filter((i) => i.s < 9)
      .sort((a, b) => a.s - b.s)
      .slice(0, 20);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, state.templates, state.customExercises, state.settings.tema, account.user, account.server]);

  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  if (!open) return null;

  function run(i) {
    onClose();
    i?.run();
  }

  function onKey(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((s) => Math.min(items.length - 1, s + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(items[sel]);
    } else if (e.key === 'Escape') onClose();
  }

  let lastGroup = null;
  return (
    <div className="palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Buscador rápido">
        <div className="palette-input">
          <Icon name="lupa" size={18} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Busca una sección, una acción o un ejercicio…"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[sel] ? `pal-${sel}` : undefined}
          />
          <kbd>Esc</kbd>
        </div>
        <ul className="palette-list" id="palette-list" role="listbox" ref={list}>
          {!items.length && <li className="palette-empty">No hay resultados para «{q}»</li>}
          {items.map((it, i) => {
            const head = it.group !== lastGroup ? it.group : null;
            lastGroup = it.group;
            return (
              <li key={it.group + it.label} role="presentation">
                {head && <p className="palette-group">{head}</p>}
                <button
                  type="button"
                  id={`pal-${i}`}
                  role="option"
                  aria-selected={i === sel}
                  className={i === sel ? 'on' : ''}
                  onMouseMove={() => setSel(i)}
                  onClick={() => run(it)}
                >
                  <span className="pal-icon">
                    <Icon name={it.icon} size={16} />
                  </span>
                  <span className="grow">{it.label}</span>
                  <small>{it.hint}</small>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> moverse
          </span>
          <span>
            <kbd>Enter</kbd> abrir
          </span>
          <span>
            <kbd>Ctrl</kbd>+<kbd>K</kbd> en cualquier momento
          </span>
        </div>
      </div>
    </div>
  );
}
