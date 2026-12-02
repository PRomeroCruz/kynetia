import { buildXlsx } from './xlsx.js';
import { e1rm, exInfo, pace } from './training.js';
import { routineOf } from './workout.js';
import { today } from './dates.js';

const byDate = (a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
const r1 = (n) => (n == null || n === '' ? '' : Math.round(Number(n) * 10) / 10);

/* Todas las tablas de Kynetia para Excel */
export function exportSheets(state) {
  const gym = [];
  [...state.workouts].sort(byDate).forEach((w) => {
    const rut = routineOf(w.rut, state.customRoutines).n;
    w.ex.forEach((x) =>
      x.sets.forEach((s, i) => gym.push([w.d, rut, x.n, i + 1, exInfo(x.n).unit === 'kg' ? r1(s.kg) : '', s.r, exInfo(x.n).unit === 'kg' ? r1(e1rm(s.kg, s.r)) : '']))
    );
  });
  const food = [];
  Object.keys(state.food)
    .sort()
    .forEach((d) => state.food[d].forEach((i) => food.push([d, i.m, i.n, i.g || '', Math.round(i.k), r1(i.p), r1(i.c), r1(i.f)])));
  const days = Object.keys(state.habits)
    .sort()
    .map((d) => {
      const h = state.habits[d];
      return [d, h.agua ?? '', h.pasos ?? '', h.sueno ?? '', h.crea ? 'Sí' : '', h.energia ?? '', h.agujetas ?? ''];
    });

  return [
    {
      name: 'Gimnasio',
      columns: [
        { h: 'Fecha', type: 'date', w: 12 },
        { h: 'Rutina', w: 30 },
        { h: 'Ejercicio', w: 30 },
        { h: 'Serie', type: 'num', w: 7 },
        { h: 'Kg', type: 'num', w: 8 },
        { h: 'Reps / s', type: 'num', w: 9 },
        { h: '1RM estimado', type: 'num', w: 13 }
      ],
      rows: gym
    },
    {
      name: 'Carrera',
      columns: [
        { h: 'Fecha', type: 'date', w: 12 },
        { h: 'Tipo', w: 16 },
        { h: 'Km', type: 'num', w: 8 },
        { h: 'Minutos', type: 'num', w: 9 },
        { h: 'Ritmo', w: 12 }
      ],
      rows: [...state.runs].sort(byDate).map((r) => [r.d, r.t || '', r1(r.km), r1(r.min), pace(r.km, r.min)])
    },
    {
      name: 'Natación',
      columns: [
        { h: 'Fecha', type: 'date', w: 12 },
        { h: 'Estilo', w: 14 },
        { h: 'Metros', type: 'num', w: 9 },
        { h: 'Minutos', type: 'num', w: 9 }
      ],
      rows: [...(state.swims || [])].sort(byDate).map((s) => [s.d, s.t || '', s.m ?? '', r1(s.min)])
    },
    {
      name: 'Ciclismo',
      columns: [
        { h: 'Fecha', type: 'date', w: 12 },
        { h: 'Tipo', w: 14 },
        { h: 'Km', type: 'num', w: 8 },
        { h: 'Minutos', type: 'num', w: 9 },
        { h: 'Desnivel (m)', type: 'num', w: 12 },
        { h: 'Nota', w: 30 }
      ],
      rows: [...(state.rides || [])].sort(byDate).map((r) => [r.d, r.t || '', r1(r.km), r1(r.min), r.desnivel ?? '', r.nota || ''])
    },
    {
      name: 'Peso',
      columns: [
        { h: 'Fecha', type: 'date', w: 12 },
        { h: 'Kg', type: 'num', w: 8 }
      ],
      rows: state.body.filter((b) => b.peso != null).sort(byDate).map((b) => [b.d, r1(b.peso)])
    },
    {
      name: 'Medidas',
      columns: [
        { h: 'Fecha', type: 'date', w: 12 },
        ...['Pecho', 'Hombros', 'Brazo', 'Cintura', 'Cadera', 'Muslo', 'Gemelo'].map((h) => ({ h: `${h} (cm)`, type: 'num', w: 12 }))
      ],
      rows: [...(state.measures || [])].sort(byDate).map((m) => [m.d, ...['pecho', 'hombros', 'brazo', 'cintura', 'cadera', 'muslo', 'gemelo'].map((k) => m[k] ?? '')])
    },
    {
      name: 'Comida',
      columns: [
        { h: 'Fecha', type: 'date', w: 12 },
        { h: 'Comida', w: 14 },
        { h: 'Alimento', w: 36 },
        { h: 'Gramos', type: 'num', w: 9 },
        { h: 'Kcal', type: 'num', w: 8 },
        { h: 'Proteína (g)', type: 'num', w: 12 },
        { h: 'Hidratos (g)', type: 'num', w: 12 },
        { h: 'Grasa (g)', type: 'num', w: 10 }
      ],
      rows: food
    },
    {
      name: 'Día a día',
      columns: [
        { h: 'Fecha', type: 'date', w: 12 },
        { h: 'Vasos de agua', type: 'num', w: 13 },
        { h: 'Pasos', type: 'num', w: 9 },
        { h: 'Horas de sueño', type: 'num', w: 14 },
        { h: 'Creatina', w: 9 },
        { h: 'Energía (1-5)', type: 'num', w: 13 },
        { h: 'Agujetas (1-5)', type: 'num', w: 14 }
      ],
      rows: days
    }
  ];
}

export function downloadExcel(state) {
  const blob = buildXlsx(exportSheets(state));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `kynetia-${today()}.xlsx`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
