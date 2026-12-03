/* Secciones de la app, en el orden del menú. `phase` indica en qué fase se construye. */
export const SECTIONS = [
  { id: 'inicio', merged: 'hoy', label: 'Inicio', icon: 'inicio', phase: 1, desc: 'Ahora todo empieza en Hoy.' },
  { id: 'hoy', sub: 'Tu misión del día, paso a paso.', label: 'Hoy', icon: 'hoy', phase: 3, desc: 'Tu misión del día: entreno, carrera, pasos, agua, sueño, creatina, comida y peso, con racha.' },
  { id: 'entreno', sub: 'Registra tus sesiones y mira cómo se hace cada ejercicio.', label: 'Entreno', icon: 'entreno', phase: 4, desc: 'Registro de series con cronómetro, descanso automático, sugerencias para subir peso, carrera y tests Hyrox.' },
  { id: 'ejercicios', merged: 'entreno', sub: 'Técnica, rutinas y tus ejercicios propios.', label: 'Ejercicios', icon: 'ejercicios', phase: 5, desc: 'Biblioteca con figuras animadas y guías de técnica, y tus rutinas y ejercicios propios.' },
  { id: 'comida', sub: 'Lo que comes hoy y lo que te falta.', label: 'Comida', icon: 'comida', phase: 6, desc: 'Mis comidas, platos de casa, cenas con receta y buscador de alimentos.' },
  { id: 'progreso', sub: 'Cómo evolucionas: entrenos, cuerpo y metabolismo.', label: 'Progreso', icon: 'progreso', phase: 8, desc: 'Gráficas, objetivos, calendario de cumplimiento, resumen semanal y logros.' },
  { id: 'amigos', sub: 'Añade a tus amigos y comparaos: sesiones, kilómetros, tiempos y marcas.', label: 'Amigos', icon: 'amigos', phase: 9, desc: 'Amigos con código de invitación y comparación de entrenos y marcas.' },
  { id: 'metabolismo', merged: 'progreso', sub: 'Lo que gastas de verdad y lo que te toca comer.', label: 'Metabolismo', icon: 'metabolismo', phase: 7, desc: 'Gasto basal, mantenimiento, calorías para subir o definir y metabolismo real.' },
  { id: 'plan', sub: 'Tu plan hasta tu prueba, día a día.', label: 'Plan', icon: 'plan', phase: 3, desc: 'Tu plan semana a semana hasta la prueba.' },
  { id: 'perfil', sub: 'Tus marcas, tus ajustes y tus datos.', label: 'Perfil', icon: 'perfil', phase: 2, desc: 'Tu foto, nombre, estadísticas y copias de seguridad.' },
  { id: 'admin', sub: 'Usuarios, actividad y estadísticas de Kynetia.', label: 'Admin', icon: 'escudo', phase: 10, admin: true, desc: 'Panel de administración.' },
  { id: 'informe', sub: 'Resumen del mes para guardar en PDF o imprimir.', label: 'Informe', icon: 'progreso', phase: 10, hidden: true, desc: 'Informe mensual.' },
  { id: 'privacidad', sub: 'Cómo tratamos tus datos.', label: 'Privacidad', icon: 'escudo', phase: 10, hidden: true, desc: 'Privacidad y aviso legal.' },
  { id: 'acceso', sub: 'Tu cuenta para tener los datos en todos tus dispositivos.', label: 'Cuenta', icon: 'perfil', phase: 10, hidden: true, desc: 'Entrar o crear una cuenta.' }
];
