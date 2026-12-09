/* =========================================================
   Importar el historial de Hevy (Ajustes → Exportar datos → CSV)
   Cada fila del CSV es una serie; se agrupan por entreno (título + hora de inicio).
   Los nombres en inglés de Hevy se pasan a los de Kynetia; los que no
   tienen equivalente se guardan como ejercicios propios con su nombre.
   ========================================================= */
import { toISO } from './dates.js';

/* CSV con comillas («"Press, banca"») y comillas dobles escapadas */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  const s = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

// Nombre de Hevy (sin tildes, en minúsculas) → nombre de Kynetia
const MAP = {
  'bench press (barbell)': 'Press banca con barra',
  'bench press (smith machine)': 'Press banca en Smith',
  'bench press (dumbbell)': 'Press banca con mancuernas o fondos',
  'incline bench press (barbell)': 'Press inclinado con barra',
  'incline bench press (dumbbell)': 'Press inclinado con mancuernas',
  'incline bench press (smith machine)': 'Press inclinado en Smith',
  'chest press (machine)': 'Press de pecho en máquina',
  'chest fly (machine)': 'Aperturas en máquina',
  'butterfly (pec deck)': 'Aperturas en máquina',
  'chest fly (dumbbell)': 'Aperturas con mancuernas',
  'cable crossover': 'Cruce de poleas',
  'cable fly crossovers': 'Cruce de poleas',
  'push up': 'Flexiones',
  'chest dip': 'Fondos en paralelas',
  'triceps dip': 'Fondos en paralelas',
  'squat (barbell)': 'Sentadilla con barra',
  'front squat': 'Sentadilla frontal',
  'front squat (barbell)': 'Sentadilla frontal',
  'goblet squat': 'Sentadilla goblet',
  'hack squat (machine)': 'Sentadilla hack',
  'hack squat': 'Sentadilla hack',
  'squat (smith machine)': 'Sentadilla en multipower',
  'leg press (machine)': 'Press de piernas',
  'leg press horizontal (machine)': 'Press de piernas',
  'leg extension (machine)': 'Extensión de pierna',
  'lying leg curl (machine)': 'Curl femoral tumbado',
  'seated leg curl (machine)': 'Curl femoral sentado',
  'romanian deadlift (barbell)': 'Peso muerto rumano',
  'romanian deadlift (dumbbell)': 'Peso muerto con mancuernas',
  'deadlift (barbell)': 'Peso muerto',
  'sumo deadlift': 'Peso muerto sumo',
  'good morning (barbell)': 'Buenos días',
  'hip thrust (barbell)': 'Hip thrust',
  'hip thrust (machine)': 'Hip thrust',
  'glute bridge': 'Puente de glúteo',
  'bulgarian split squat': 'Zancada búlgara',
  'lunge (dumbbell)': 'Zancadas con mancuernas',
  'walking lunge (dumbbell)': 'Zancadas con mancuernas',
  'step up': 'Step-up al banco',
  'hip abduction (machine)': 'Abductores en máquina',
  'hip adduction (machine)': 'Aductores en máquina',
  'standing calf raise (machine)': 'Gemelo de pie',
  'standing calf raise': 'Gemelo de pie',
  'calf press (machine)': 'Gemelo de pie',
  'seated calf raise': 'Gemelo sentado',
  'lat pulldown (cable)': 'Jalón al pecho',
  'lat pulldown (machine)': 'Jalón al pecho',
  'lat pulldown - close grip (cable)': 'Jalón agarre estrecho',
  'pull up': 'Dominadas',
  'chin up': 'Dominadas',
  'pull up (assisted)': 'Dominadas asistidas',
  'seated cable row - v grip (cable)': 'Remo sentado agarre en V',
  'seated row (machine)': 'Remo en máquina',
  'bent over row (barbell)': 'Remo con barra',
  'dumbbell row': 'Remo con mancuerna a una mano',
  't bar row': 'Remo en T',
  'inverted row': 'Remo invertido',
  'straight arm lat pulldown (cable)': 'Pullover en polea',
  'pullover (dumbbell)': 'Pull-over con mancuerna',
  'back extension (hyperextension)': 'Hiperextensiones',
  'face pull': 'Face pull',
  'shrug (dumbbell)': 'Encogimientos con mancuernas',
  'overhead press (barbell)': 'Press militar con barra',
  'shoulder press (dumbbell)': 'Press de hombros con mancuernas',
  'seated overhead press (dumbbell)': 'Press de hombros con mancuernas',
  'shoulder press (machine plates)': 'Press militar en máquina',
  'shoulder press (machine)': 'Press militar en máquina',
  'arnold press (dumbbell)': 'Press Arnold',
  'lateral raise (dumbbell)': 'Elevación lateral',
  'lateral raise (machine)': 'Elevación lateral en máquina',
  'lateral raise (cable)': 'Elevación lateral en polea',
  'single arm lateral raise (cable)': 'Elevación lateral a un brazo en polea',
  'front raise (dumbbell)': 'Elevaciones frontales',
  'rear delt reverse fly (dumbbell)': 'Pájaros con mancuernas',
  'upright row (barbell)': 'Remo al mentón',
  'push press': 'Push press',
  'bicep curl (barbell)': 'Curl con barra',
  'ez bar biceps curl': 'Curl con barra',
  'bicep curl (dumbbell)': 'Curl con mancuernas',
  'bicep curl (cable)': 'Curl en polea',
  'hammer curl (dumbbell)': 'Curl martillo',
  'incline dumbbell curl': 'Curl inclinado con mancuernas',
  'preacher curl (machine)': 'Curl predicador en máquina',
  'concentration curl': 'Curl concentrado',
  'spider curl (dumbbell)': 'Curl araña',
  'triceps pushdown': 'Extensión de tríceps en polea',
  'triceps rope pushdown': 'Extensión de tríceps con cuerda',
  'single arm triceps pushdown (cable)': 'Extensión de tríceps a un brazo en polea',
  'overhead triceps extension (cable)': 'Extensión de tríceps sobre la cabeza',
  'triceps extension (dumbbell)': 'Extensión de tríceps sobre la cabeza',
  'skullcrusher (barbell)': 'Press francés o fondos',
  'close grip bench press': 'Press cerrado',
  plank: 'Plancha',
  'side plank': 'Plancha lateral',
  crunch: 'Crunch abdominal',
  'cable crunch': 'Crunch en polea',
  'ab wheel': 'Rueda abdominal',
  'hanging leg raise': 'Elevación de piernas colgado',
  'lying leg raise': 'Elevación de piernas tumbado',
  'russian twist (weighted)': 'Russian twist',
  'russian twist (bodyweight)': 'Russian twist',
  'dead bug': 'Dead bug',
  'bird dog': 'Bird dog',
  'mountain climber': 'Mountain climbers',
  'kettlebell swing': 'Kettlebell swing',
  'thruster (barbell)': 'Thruster',
  'box jump': 'Box jump',
  'burpee': 'Burpees con salto',
  'farmers walk': 'Farmer carry',
  'wall ball': 'Wall balls',
  'power clean': 'Cargada de potencia',
  'jump squat': 'Sentadilla con salto',
  'pallof press': 'Pallof press',
  'landmine rotation': 'Rotación landmine'
};
const key = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
export const hevyName = (n) => MAP[key(n)] || null;

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11, ene: 0, abr: 3, ago: 7, dic: 11 };
/* «4 Dec 2026, 18:30», «2026-12-04 18:30:00» o ISO → Date */
export function hevyDate(s) {
  const t = String(s || '').trim();
  const m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})/.exec(t);
  if (m && MONTHS[m[2].toLowerCase()] != null) return new Date(Number(m[3]), MONTHS[m[2].toLowerCase()], Number(m[1]), Number(m[4]), Number(m[5]));
  const iso = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(t);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), Number(iso[4]), Number(iso[5]));
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * CSV de Hevy → { workouts, custom: [nombres nuevos], skipped } listos para Kynetia.
 * existing: entrenos ya guardados (para no duplicar si importas dos veces).
 */
export function hevyToWorkouts(text, existing = [], makeId = () => Math.random().toString(36).slice(2)) {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error('El archivo está vacío.');
  const head = rows[0].map((h) => key(h));
  const col = (n) => head.indexOf(n);
  const C = { title: col('title'), start: col('start_time'), end: col('end_time'), desc: col('description'), ex: col('exercise_title'), type: col('set_type'), kg: col('weight_kg'), reps: col('reps') };
  if (C.start < 0 || C.ex < 0 || C.reps < 0) throw new Error('No parece una exportación de Hevy (faltan columnas como start_time o exercise_title).');
  const lbs = C.kg < 0 && head.includes('weight_lbs');
  const kgCol = C.kg >= 0 ? C.kg : col('weight_lbs');

  const groups = new Map();
  const custom = new Set();
  rows.slice(1).forEach((r) => {
    const reps = Number(r[C.reps]);
    if (!(reps > 0)) return; // cardio o series sin repeticiones
    if (C.type >= 0 && /warm/i.test(r[C.type])) return; // calentamiento fuera
    const start = hevyDate(r[C.start]);
    if (!start) return;
    const id = `${r[C.title] || ''}|${start.getTime()}`;
    if (!groups.has(id)) {
      const end = C.end >= 0 ? hevyDate(r[C.end]) : null;
      groups.set(id, { start, end, title: (r[C.title] || 'Entreno de Hevy').trim(), nota: C.desc >= 0 ? (r[C.desc] || '').trim() : '', ex: [] });
    }
    const g = groups.get(id);
    const original = (r[C.ex] || '').trim();
    const n = hevyName(original) || original;
    if (!hevyName(original)) custom.add(n);
    let kg = Number(r[kgCol]) || 0;
    if (lbs) kg = Math.round(kg * 0.4536 * 10) / 10;
    let ex = g.ex[g.ex.length - 1];
    if (!ex || ex.n !== n) {
      ex = { n, sets: [] };
      g.ex.push(ex);
    }
    ex.sets.push({ kg, r: reps });
  });

  const seen = new Set(existing.map((w) => w.ts).filter(Boolean));
  let skipped = 0;
  const workouts = [];
  groups.forEach((g) => {
    const ts = g.start.getTime();
    if (seen.has(ts)) {
      skipped += 1;
      return;
    }
    workouts.push({
      id: makeId(),
      d: toISO(g.start),
      ts,
      rut: null,
      rn: g.title,
      ex: g.ex,
      nota: g.nota ? `${g.nota} · Importado de Hevy` : 'Importado de Hevy',
      dur: g.end ? Math.max(0, Math.round((g.end - g.start) / 1000)) : null,
      src: 'hevy'
    });
  });
  workouts.sort((a, b) => a.ts - b.ts);
  return { workouts, custom: [...custom], skipped };
}
