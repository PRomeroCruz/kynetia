import { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../store/StoreContext.jsx';

/* =========================================================
   Guía del primer uso: un recorrido de 12 pasos por toda la app
   (Hoy, Entreno, Comida, Progreso, Plan y Perfil). Sale una vez,
   tras la bienvenida; se puede volver a ver desde Perfil.
   Cada paso puede ir a otra sección (route) y abrir una pestaña (tab).
   ========================================================= */
const STEPS = [
  {
    route: 'hoy',
    sel: '.hero-lite',
    title: 'Tu prueba y tu plan',
    text: 'Arriba ves tu semana del plan, los días que faltan para tu prueba y tu meta principal. La barra es lo que llevas recorrido.'
  },
  {
    route: 'hoy',
    sel: '.next-step',
    title: 'Lo siguiente',
    text: 'Siempre te digo qué toca ahora: entrenar, comer o pesarte. Un toque y vas directo.'
  },
  {
    route: 'hoy',
    sel: '.ready',
    title: 'Tu preparación',
    text: 'Marca energía y agujetas. Con tu sueño y lo que has entrenado, te digo cuánto apretar hoy y qué marca tienes que batir.'
  },
  {
    route: 'hoy',
    sel: '.mission-card',
    title: 'Tu misión del día',
    text: 'Entreno, agua, sueño, comida… Llega al 80 % para sumar un día a la racha. Con las flechas completas días anteriores. Lo que no quieras contar se quita en Perfil.'
  },
  {
    route: 'hoy',
    sel: '.week',
    title: 'Tu semana',
    text: 'Lo que toca cada día y cómo te fue. Toca un día pasado para ver o corregir lo que apuntaste.'
  },
  {
    route: 'entreno',
    tab: 'gym',
    sel: '.today-card',
    title: 'Entrenar en el gimnasio',
    text: 'Empieza la rutina de hoy con los pesos ya propuestos. Marcas cada serie, salta el descanso (puedes cambiarlo en cada ejercicio) y al acabar se guardan tus marcas.'
  },
  {
    route: 'entreno',
    tab: 'gym',
    sel: '.routine-list',
    title: 'Tus rutinas',
    text: 'Despliega cualquier rutina para ver sus ejercicios, edítala, crea la tuya o haz una sesión libre.'
  },
  {
    route: 'entreno',
    sel: '.page > .tabs',
    title: 'Todos tus deportes',
    text: 'Carrera, bici, natación y HYROX tienen su pestaña: la sesión que toca, cómo apuntarla y tu historial.'
  },
  {
    route: 'comida',
    sel: '.food-summary',
    title: 'Comida',
    text: 'Apunta lo que comes buscando el alimento, un plato de casa o tus comidas guardadas. Ves cuánto te falta de calorías y proteína.'
  },
  {
    route: 'progreso',
    sel: '.page > .card',
    title: 'Tu progreso',
    text: 'Tu semana comparada con la anterior, gráficas de peso, fuerza y kilómetros, tus marcas y tus objetivos.'
  },
  {
    route: 'plan',
    sel: '.event-card',
    title: 'Tu plan',
    text: 'Cambia tu prueba y su fecha, o rehaz el plan eligiendo deportes y días. Debajo tienes todas tus semanas, día a día.'
  },
  {
    route: 'perfil',
    sel: () => (window.matchMedia('(max-width: 860px)').matches ? '.menu-btn' : '.top .nav'),
    title: 'Y todo lo demás',
    text: 'En Amigos te comparas con quien quieras usando tu código. En Perfil tienes tus datos, los avisos y qué cuenta en tu día. Con Ctrl + K (o la lupa) encuentras cualquier cosa. ¡A entrenar!'
  }
];

const PAD = 8;

export default function Tour({ route }) {
  const { state, updateSettings } = useStore();
  const show = state.settings.onboarded && !state.settings.tourDone;
  const [i, setI] = useState(0);
  const [box, setBox] = useState(null);

  const step = STEPS[i];
  const selector = typeof step?.sel === 'function' ? step.sel() : step?.sel;
  const here = !step?.route || step.route === route;

  // Cada paso lleva a su sección (y a su pestaña) antes de señalar nada
  useEffect(() => {
    if (!show || here) return;
    if (step.tab) sessionStorage.setItem('kynetia-tab', step.tab);
    window.location.hash = step.route;
  }, [show, here, step]);

  // Coloca el foco sobre el elemento del paso (y lo vuelve a medir al hacer scroll o cambiar el tamaño)
  useLayoutEffect(() => {
    if (!show || !here) return undefined;
    let raf;
    const measure = () => {
      const el = document.querySelector(selector);
      if (!el) return setBox(null);
      const r = el.getBoundingClientRect();
      setBox({ x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 });
    };
    const el = document.querySelector(selector);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const loop = () => {
      measure();
      raf = requestAnimationFrame(loop);
    };
    // Unos instantes midiendo mientras se desplaza la página
    loop();
    const stop = setTimeout(() => cancelAnimationFrame(raf), 900);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(stop);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
    };
  }, [show, selector, here]);

  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => e.key === 'Escape' && finish();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  if (!show) return null;

  function finish() {
    updateSettings({ tourDone: true });
    setI(0);
    if (route !== 'hoy') window.location.hash = 'hoy';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const next = () => {
    if (i >= STEPS.length - 1) return finish();
    setBox(null);
    setI(i + 1);
  };

  // La tarjeta va debajo del elemento si cabe; si no, encima
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const cardW = Math.min(340, vw - 24);
  const CARD_H = 200;
  const below = box ? box.y + box.h + 12 + CARD_H < vh : true;
  const above = box ? box.y - 12 - CARD_H > 12 : false;
  // Elemento muy alto (no cabe la tarjeta ni encima ni debajo): la tarjeta va abajo de la pantalla
  const top = !box ? vh / 2 - 100 : below ? box.y + box.h + 12 : above ? box.y - 12 - CARD_H : vh - CARD_H - 16;
  const left = box ? Math.min(Math.max(12, box.x + box.w / 2 - cardW / 2), vw - cardW - 12) : vw / 2 - cardW / 2;

  return createPortal(
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {box ? (
        <div className="tour-hole" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />
      ) : (
        <div className="tour-dim" />
      )}
      <div className="tour-card" style={{ top, left, width: cardW }} key={i}>
        <div className="tour-steps" aria-hidden="true">
          {STEPS.map((_, k) => (
            <i key={k} className={k === i ? 'on' : k < i ? 'done' : ''} />
          ))}
        </div>
        <h2 id="tour-title">{step.title}</h2>
        <p>{step.text}</p>
        <div className="tour-actions">
          <button type="button" className="link-btn" onClick={finish}>
            Saltar guía
          </button>
          <div className="row">
            {i > 0 && (
              <button type="button" className="btn small-btn" onClick={() => setI(i - 1)}>
                Atrás
              </button>
            )}
            <button type="button" className="btn primary small-btn" onClick={next} autoFocus>
              {i < STEPS.length - 1 ? 'Siguiente' : 'Empezar'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
