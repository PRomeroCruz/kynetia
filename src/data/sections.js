/* Secciones de la app, en el orden del menú. `phase` indica en qué fase se construye. */
export const SECTIONS = [
  { id: 'inicio', label: 'Inicio', icon: 'inicio', phase: 1, desc: 'La frase del día.' },
  { id: 'hoy', label: 'Hoy', icon: 'hoy', phase: 3, desc: 'Tu misión del día: entreno, carrera, pasos, agua, sueño, creatina, comida y peso, con racha.' },
  { id: 'entreno', label: 'Entreno', icon: 'entreno', phase: 4, desc: 'Registro de series con cronómetro, descanso automático, sugerencias para subir peso, carrera y tests Hyrox.' },
  { id: 'ejercicios', label: 'Ejercicios', icon: 'ejercicios', phase: 5, desc: 'Biblioteca con figuras animadas y guías de técnica, y tus rutinas y ejercicios propios.' },
  { id: 'comida', label: 'Comida', icon: 'comida', phase: 6, desc: 'Mis comidas, platos de casa, cenas con receta y buscador de alimentos.' },
  { id: 'progreso', label: 'Progreso', icon: 'progreso', phase: 8, desc: 'Gráficas, objetivos, calendario de cumplimiento, resumen semanal y logros.' },
  { id: 'metabolismo', label: 'Metabolismo', icon: 'metabolismo', phase: 7, desc: 'Gasto basal, mantenimiento, calorías para subir o definir y metabolismo real.' },
  { id: 'plan', label: 'Plan', icon: 'plan', phase: 3, desc: 'Las 20 semanas del plan día a día y las rutinas.' },
  { id: 'perfil', label: 'Perfil', icon: 'perfil', phase: 2, desc: 'Tu foto, nombre, estadísticas y copias de seguridad.' }
];
