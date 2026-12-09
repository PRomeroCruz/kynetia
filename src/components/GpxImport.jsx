import { useRef } from 'react';
import { useStore } from '../store/StoreContext.jsx';
import { parseGpx } from '../lib/gpx.js';
import { today } from '../lib/dates.js';

/**
 * Botón «Importar GPX» para carrera o bici: lee el archivo del reloj o de Strava
 * y guarda la sesión con su fecha, distancia, tiempo y desnivel.
 */
export default function GpxImport({ kind }) {
  const { addItem, notify } = useStore();
  const input = useRef(null);
  const store = kind === 'bike' ? 'rides' : 'runs';

  async function onFile(e) {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    let ok = 0;
    for (const f of files) {
      try {
        const g = parseGpx(await f.text());
        if (!g.km) throw new Error('No se ha podido medir la distancia.');
        const base = { d: g.d || today(), km: g.km, min: g.min, nota: g.name ? `GPX: ${g.name}` : 'Importado de GPX' };
        addItem(store, kind === 'bike' ? { ...base, t: 'Rodaje', desnivel: g.desnivel || null } : { ...base, t: 'Suave' });
        ok += 1;
        if (g.sport && g.sport !== kind) notify(`Ojo: «${f.name}» parece de ${g.sport === 'bike' ? 'bici' : 'carrera'}. Se ha guardado aquí igualmente; bórralo si no va.`);
      } catch (err) {
        notify(`${f.name}: ${err.message}`);
      }
    }
    if (ok) notify(ok === 1 ? 'Actividad importada. Puedes cambiar el tipo con «Editar sesión».' : `${ok} actividades importadas`);
  }

  return (
    <>
      <input ref={input} type="file" accept=".gpx,application/gpx+xml" multiple hidden onChange={onFile} aria-label="Archivo GPX" />
      <button type="button" className="btn ghost small-btn" onClick={() => input.current?.click()}>
        Importar GPX
      </button>
    </>
  );
}
