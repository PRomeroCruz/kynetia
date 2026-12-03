import { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../store/StoreContext.jsx';

/* =========================================================
   Guía del primer uso: 4 pasos que señalan lo importante de
   Hoy. Sale una vez, tras la bienvenida; se puede volver a
   ver desde Perfil → Ajustes.
   ========================================================= */
const STEPS = [
  {
    sel: '.ready',
    title: 'Tu preparación',
    text: 'Marca cómo tienes la energía y las agujetas. Con tu sueño y lo que has entrenado, te digo cuánto apretar hoy y qué marca tienes que batir.'
  },
  {
    sel: '.next-step',
    title: 'Lo siguiente',
    text: 'Siempre te digo qué toca ahora. Un toque y empiezas el entreno con los pesos ya propuestos.'
  },
  {
    sel: '.mission',
    title: 'Tu misión del día',
    text: 'Entreno, pasos, agua, sueño… Llega al 80 % para sumar un día a la racha. Con las flechas de arriba puedes completar días anteriores.'
  },
  {
    sel: () => (window.matchMedia('(max-width: 860px)').matches ? '.menu-btn' : '.top .nav'),
    title: 'Todo lo demás',
    text: 'Desde aquí vas a Entreno, Comida, Progreso, tu Plan y tu Perfil. Y con Ctrl + K (o la lupa) encuentras cualquier cosa.'
  }
];

const PAD = 8;

export default function Tour({ route }) {
  const { state, updateSettings } = useStore();
  const show = route === 'hoy' && state.settings.onboarded && !state.settings.tourDone;
  const [i, setI] = useState(0);
  const [box, setBox] = useState(null);

  const step = STEPS[i];
  const selector = typeof step?.sel === 'function' ? step.sel() : step?.sel;

  // Coloca el foco sobre el elemento del paso (y lo vuelve a medir al hacer scroll o cambiar el tamaño)
  useLayoutEffect(() => {
    if (!show) return undefined;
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
  }, [show, selector]);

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const next = () => (i < STEPS.length - 1 ? setI(i + 1) : finish());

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
