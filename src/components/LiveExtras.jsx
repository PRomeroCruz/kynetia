import { useEffect, useRef, useState } from 'react';
import { useAccount } from '../store/AccountContext.jsx';
import { useStore } from '../store/StoreContext.jsx';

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
    if (friendsLive.sig !== before.sig) window.dispatchEvent(new Event('kynetia-friends'));
  }, [friendsLive, notify]);
  return null;
}

/* Tirar hacia abajo para actualizar (en el móvil, cuando estás arriba del todo) */
const PULL = 70;
export function PullToRefresh() {
  const { syncNow } = useAccount();
  const [dy, setDy] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef(null);
  useEffect(() => {
    const down = (e) => {
      start.current = window.scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const move = (e) => {
      if (start.current == null) return;
      const d = e.touches[0].clientY - start.current;
      setDy(d > 0 ? Math.min(110, d * 0.55) : 0);
    };
    const up = async () => {
      if (start.current == null) return;
      start.current = null;
      setDy((d) => {
        if (d >= PULL * 0.55 + 20) {
          setBusy(true);
          Promise.resolve(syncNow?.())
            .catch(() => {})
            .finally(() => {
              window.dispatchEvent(new Event('kynetia-friends'));
              setTimeout(() => setBusy(false), 400);
            });
        }
        return 0;
      });
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', up);
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', up);
    };
  }, [syncNow]);
  if (!dy && !busy) return null;
  const ready = dy >= PULL * 0.55 + 20;
  return (
    <div className="ptr" style={{ transform: `translate(-50%, ${busy ? 56 : dy}px)` }} role="status" aria-live="polite">
      <span className={`ptr-spin ${busy ? 'on' : ''}`} style={{ transform: busy ? undefined : `rotate(${dy * 3}deg)` }} aria-hidden="true">
        ↻
      </span>
      <small>{busy ? 'Actualizando…' : ready ? 'Suelta para actualizar' : 'Tira para actualizar'}</small>
    </div>
  );
}
