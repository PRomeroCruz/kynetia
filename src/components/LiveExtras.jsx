import { useEffect, useRef, useState } from 'react';
import { useAccount } from '../store/AccountContext.jsx';
import { useStore } from '../store/StoreContext.jsx';

/* Tras guardar un entreno: avisa cuando ya está subido a tu cuenta, o de que espera a la conexión */
export function UploadWatcher() {
  const { user, sync } = useAccount();
  const { notify } = useStore();
  const waiting = useRef(false);
  const warned = useRef(false);
  useEffect(() => {
    const on = () => {
      waiting.current = true;
      warned.current = false;
    };
    window.addEventListener('kynetia-await-upload', on);
    return () => window.removeEventListener('kynetia-await-upload', on);
  }, []);
  useEffect(() => {
    if (!waiting.current || !user) return;
    if (sync.status === 'saved') {
      // «saved» llega después de «saving»: la sesión ya está en el servidor
      waiting.current = false;
      notify('Entreno subido a tu cuenta');
    } else if ((sync.status === 'offline' || sync.status === 'error') && !warned.current) {
      warned.current = true;
      notify('Entreno guardado en el móvil. Se subirá solo cuando vuelva la conexión');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sync.status, sync.at]);
  return null;
}

/* Avisa al momento cuando un amigo se conecta o te invita (llega con el pulso de cada 4 s) */
export function FriendWatcher() {
  const { friendsLive } = useAccount();
  const { notify } = useStore();
  const prev = useRef(null);
  useEffect(() => {
    if (!friendsLive) return;
    const before = prev.current;
    prev.current = friendsLive;
    if (!before) return; // la primera vez solo se toma nota
    const wasOnline = new Set(before.online.map((x) => x.id));
    const wasIncoming = new Set(before.incoming.map((x) => x.id));
    friendsLive.online.filter((x) => !wasOnline.has(x.id)).forEach((x) => notify(`${x.name} se ha conectado`));
    friendsLive.incoming.filter((x) => !wasIncoming.has(x.id)).forEach((x) => notify(`${x.name} quiere añadirte como amigo`));
    const wasCh = new Set((before.challenges || []).map((x) => x.id));
    (friendsLive.challenges || []).filter((x) => !wasCh.has(x.id)).forEach((x) => notify(`${x.name} te ha propuesto un reto`));
    if (friendsLive.sig !== before.sig) window.dispatchEvent(new Event('kynetia-friends'));
  }, [friendsLive, notify]);
  return null;
}

/* Tirar hacia abajo para actualizar (en el móvil, cuando estás arriba del todo).
   Hace falta un gesto claro (más de 140 px hacia abajo y casi vertical), para que el
   rebote normal del iPhone al llegar arriba no lo dispare. */
const PULL = 140;
export function PullToRefresh() {
  const { syncNow } = useAccount();
  const [dy, setDy] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef(null);
  const dist = useRef(0);
  useEffect(() => {
    const down = (e) => {
      const t = e.touches[0];
      // Solo si ya estás arriba del todo y no empiezas el gesto en un campo o un panel con scroll
      const inScroll = e.target.closest?.('input, textarea, select, .dialog, .sport-pick-box, .legal-modal-box, .assist-panel');
      start.current = window.scrollY <= 0 && e.touches.length === 1 && !inScroll ? { x: t.clientX, y: t.clientY } : null;
      dist.current = 0;
    };
    const move = (e) => {
      if (!start.current) return;
      const t = e.touches[0];
      const d = t.clientY - start.current.y;
      if (Math.abs(t.clientX - start.current.x) > Math.abs(d) || window.scrollY > 0) {
        start.current = null;
        setDy(0);
        return;
      }
      dist.current = Math.max(0, d);
      setDy(d > 30 ? Math.min(90, (d - 30) * 0.5) : 0);
    };
    const up = () => {
      if (!start.current) return;
      start.current = null;
      setDy(0);
      if (dist.current < PULL) return;
      setBusy(true);
      // Nunca se queda colgado: como mucho 5 s
      const stop = setTimeout(() => setBusy(false), 5000);
      Promise.resolve(syncNow?.())
        .catch(() => {})
        .finally(() => {
          window.dispatchEvent(new Event('kynetia-friends'));
          setTimeout(() => {
            clearTimeout(stop);
            setBusy(false);
          }, 500);
        });
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', up);
    window.addEventListener('touchcancel', up);
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', up);
    };
  }, [syncNow]);
  if (!dy && !busy) return null;
  const ready = dist.current >= PULL;
  return (
    <div className="ptr" style={{ transform: `translate(-50%, ${busy ? 0 : dy - 40}px)`, opacity: busy ? 1 : Math.min(1, dy / 40) }} role="status" aria-live="polite">
      <span className={`ptr-spin ${busy ? 'on' : ''}`} style={{ transform: busy ? undefined : `rotate(${dy * 4}deg)` }} aria-hidden="true">
        ↻
      </span>
      <small>{busy ? 'Actualizando…' : ready ? 'Suelta para actualizar' : 'Tira para actualizar'}</small>
    </div>
  );
}
