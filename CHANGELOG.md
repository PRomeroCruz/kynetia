# Cambios

## 1.25.2 · 12 dic 2026
- **Gráficas**: la etiqueta que sale al tocar un punto ya no se corta en los bordes; cerca del borde derecho se abre hacia la izquierda y viceversa (peso, tendencias y barras).
- **Peso**: si aún no llevas 4 semanas pesándote, el cambio se cuenta desde tu primer pesaje («desde el 2 dic») en vez de salir «—».
- Instrucciones de exportación de Hevy y Strava más claras en Perfil → Datos y copia.

## 1.25.1 · 10 dic 2026
- **Avisos («Carrera borrada · Deshacer»)**: en una sola línea, centrados y con el botón bien separado. Antes el navegador los estrechaba a media pantalla y partía el texto; además ahora salen justo bajo la cabecera también en el iPhone.

## 1.25.0 · 10 dic 2026
- **Movimiento al estilo de los dashboards modernos**: los bloques de cada pantalla entran escalonados con un ligero desenfoque que se aclara; las barras de las gráficas crecen desde abajo una tras otra; los anillos (misión, preparación) se dibujan; las líneas de peso y tendencias se trazan; en ordenador, lo que se puede tocar se levanta un poco al pasar el ratón.
- Todo se apaga con «Reducir movimiento» del móvil y no retrasa nada: se puede tocar desde el primer momento.

## 1.24.0 · 9 dic 2026
- **Escanear el código de barras** (Comida → Buscar → «Escanear»): con la cámara o escribiendo el número. Los datos vienen de Open Food Facts a través de nuestro servidor (`/api/food/barcode/:código`) y el producto queda guardado como alimento propio. En el iPhone, que no trae lector de códigos en el navegador, se usa un lector EAN-13/EAN-8/UPC-A propio (`src/lib/barcode.js`).
- **Favoritos**: estrella en cada alimento; los favoritos salen arriba del buscador y se apuntan de un toque con su ración.
- **Recetas propias** (Comida → Mis comidas → «Crear una receta propia»): ingredientes con sus gramos y cuántas raciones salen; se guarda una ración lista para apuntar.
- **Los asistentes recuerdan lo que pediste** la última vez («Es lo de la última vez · Borrar»).
- **Entreno sin cobertura**: aviso al empezar si no hay conexión y, al terminar, confirmación de que el entreno se ha subido a tu cuenta (o de que se subirá al volver la conexión).

## 1.23.0 · 9 dic 2026
- **683 alimentos** (antes 377): más verdura, fruta, carnes, pescado y marisco, lácteos y quesos, panes y cereales, legumbres, frutos secos, salsas, dulces, platos caseros y preparados, bebidas y nutrición deportiva, sin repetidos (`src/data/foods-world.js`).
- **«¿Algo más que quieras?» en los dos asistentes**: se escribe libremente y se aplica. En entreno entiende zonas para reforzar («más pierna y abdomen»: un ejercicio más cada día) y lo que no quieres («sin saltos», «sin cardio»). En dieta entiende «sin lactosa», «sin gluten», «vegetariana», «más proteína», «rápido», «barato» o «no me gusta el brócoli». Siempre te dice qué ha entendido.
- **Sobre Kynetia**: el «© 2026 Kynetia» con más aire y separado por una línea.

## 1.22.0 · 9 dic 2026
- **Traer tus datos** (Perfil → Datos y copia): tarjetas para Hevy, Strava / Garmin / tu reloj (GPX, va solo a carrera o a bici) y copia de Kynetia, con instrucciones para sacar cada archivo.
- **Franja «Entrenando»**: una sola fila (entreno, tiempo, series y «Volver») que se pega justo bajo la cabecera, entera, también en el iPhone (antes quedaba medio tapada y se veía una línea).
- **Kilos y repeticiones**: al tocar un número queda seleccionado y lo que escribes lo sustituye (10 → 12 sin borrar).
- **Comida en Hoy**: cuenta como cumplida al llegar a tus calorías y tu proteína, aunque te pases; si te pasas mucho, lo indica («Cumplida · +525 kcal»).
- **Sobre Kynetia**: texto e información de producto (disponibilidad, actualización, privacidad y aviso legal), sin datos académicos ni tecnologías.
- Fuera estilos sin uso.

## 1.21.0 · 9 dic 2026
- **Fechas del servidor en hora de España**: los retos creados de madrugada ya empiezan el día correcto (el servidor de Vercel va en UTC).
- **Accesibilidad**: revisión de contraste, nombres y tamaños pantalla por pantalla en los dos temas; el dorado del tema claro se oscurece para cumplir el contraste AA.
- **Carga más ligera**: las pestañas de Entreno (carrera, bici, natación, HYROX, otros, ejercicios) y los dos asistentes se descargan al abrirlos.
- **Pruebas automáticas en GitHub con base de datos**: el primer trabajo levanta PostgreSQL y pasa también las pruebas de la API. Arreglado el fallo que lo podía tumbar (pedía un `package-lock.json` que el proyecto no tiene).
- **Documentación técnica**: diagrama de la base de datos, tabla por tabla, decisiones de diseño y rutas nuevas.
- **Importar el historial de Hevy** (Perfil → Datos y copia): CSV con tus entrenos, traduce los nombres de los ejercicios, salta los calentamientos y no duplica si lo importas dos veces.
- **Aviso de fin de descanso con la app en segundo plano**: si no hay aviso del servidor, el navegador programa el suyo a la hora exacta. Se piden los permisos la primera vez que marcas una serie.
- **Plan que se reajusta**: si esta semana te saltaste una sesión, Hoy te propone moverla a un día libre (hoy o el siguiente sin entreno), o dejarlo.
- **Importar GPX** en Carrera y Bici (Strava, Garmin, Coros…): fecha, km, tiempo y desnivel.
- Fuera código sin uso (marcas manuales de los deportes de Hoy) y corregido el aviso de carrera de la tarde, que nunca llegaba a salir.

## 1.20.0 · 4 dic 2026
- **«Pésate en ayunas» te lleva a pesarte**: abre Progreso → Cuerpo y metabolismo, baja hasta Peso y deja el cursor en la casilla (también desde la notificación). Nuevo atajo `#pesar`.
- **Asistente de dieta en el móvil**: arreglado el desplegable que se quedaba abierto. Era porque cada opción estaba dentro de una etiqueta `<label>` y el toque «rebotaba» al botón y volvía a abrirlo (el de entreno no usaba `<label>`, por eso iba bien). Corregido en el asistente y en el selector para todos los casos.
- **Hoy**: el sueño cuenta como hecho al apuntarlo (aunque no llegues a tus horas) y el peso enseña «Registrado» como el resto: círculo y etiqueta ya van siempre a la par.
- **Retos en Hoy**: una línea con cómo vas en cada reto en marcha («Vas ganando a Antonio: 12 km a 8 · quedan 3 días»).
- **Lista de la compra** en el asistente de dieta: lo de ese día para 1, 3 o 7 días, sumado por alimento y con botón para copiarla.
- **Avisos en hora de España todo el año**: cada aviso tiene una tarea de invierno y otra de verano y solo envía la que cae en su hora (9, 17 y 20 h).
- **Informe para imprimir**: siempre en blanco, con tema oscuro o claro, y sin el asistente ni la lengüeta.
- **Pruebas de la API para amigos, retos y privacidad** dentro de `tests/api.test.js`.

## 1.19.0 · 4 dic 2026
- **Hoy**: los deportes del día llevan botón («Entrenar» en gimnasio, «Registrar» en el resto) que te lleva a apuntarlo; al registrarlo pasa solo a «Registrado».
- **Claves para conseguirlo** (Metabolismo): pestañas con los tres objetivos (Definir, Mantener y Volumen limpio), tus números para cada uno (calorías, proteína y ritmo semanal en kilos) y sus cinco claves en lista.
- **Asistentes y retos con desplegable en línea**: las opciones se abren debajo, dentro del panel (ya no en una ventana en medio). Arreglado el bloqueo del asistente de dieta en el móvil, donde la ventana quedaba por detrás del panel.
- **El asistente fijo respeta el pie**: se acorta y sube cuando el pie entra en pantalla.
- **Retos**: formulario más claro, con los días en botones anchos.
- «Racha 1 d» pasa a «1 día» (y «Hace 1 día» en Amigos).

## 1.18.0 · 4 dic 2026
- **Amigos · sesiones por semana**: gráfica de las últimas 8 semanas, tú y tu amigo lado a lado; al tocar una semana se ven los números exactos.
- **Retos entre amigos**: más sesiones, más horas, más km corriendo o en bici, más metros nadando o más toneladas (solo de los deportes que compartís), de 3, 7, 14 o 30 días. Marcador en directo con lo que apuntáis los dos y aviso al momento cuando te retan.
- **Privacidad por deporte**: en Amigos eliges qué deportes ven tus amigos; lo que ocultas no sale de tu cuenta ni entra en las comparaciones.
- **Tema claro opcional** (Perfil → Ajustes): oscuro, claro para leer al sol o automático según el móvil. Oscuro sigue siendo el de siempre.
- **Aviso a las 20:00** si te queda una sesión del plan sin apuntar (se puede quitar en Avisos).
- **Estilos divididos**: el CSS pasa de un archivo de 9.000 líneas a 29 partes por pantalla (`src/styles/partes/`), cargadas en orden desde `src/styles/index.js`.

## 1.17.0 · 4 dic 2026
- **Comparación con amigos por deporte**: solo se compara lo que hacéis los dos (gimnasio, carrera, bici, natación, HYROX u otro deporte, si es el mismo). Si no compartís ninguno, no sale nada. Mucho más completa: días y horas entrenando, media semanal, mejor racha; series y marcas batidas en el gimnasio; ritmo medio y mejor media maratón en carrera; velocidad media en bici; mejor ritmo por 100 m en natación; mejor simulación HYROX.
- **Asistente de entreno**: más material (barra y discos, banco, barra de dominadas, TRX, cajón, balón medicinal) y más lesiones (cadera, codo, cuello), más un cuadro para escribir otro material u otra lesión: lo que escribes se tiene en cuenta al montar la rutina.
- **Todos los desplegables se abren en el centro de la pantalla** (HYROX, carrera, bici, natación, objetivos, dieta, ejercicios propios…).
- **Ejercicios de técnica de natación** en fichas pequeñas: al tocar una se abre la explicación. La página es mucho más corta.
- **Wall balls y balón medicinal**: el balón sale de las manos, llega a la diana y vuelve.
- **Hoy**: los deportes del día se completan solos al registrar la sesión (sin botones de Empezar, Apuntar ni ✓). Quitados los accesos a los asistentes.
- Código que ya no se usaba, fuera.

## 1.16.0 · 4 dic 2026
- **Asistentes siempre a mano**: ya no están escondidos en una pestaña. En pantallas muy anchas el formulario queda fijo en el margen izquierdo; en el resto, una lengüeta fija en el borde izquierdo (o un aviso arriba en el móvil) lo abre en un panel lateral. El resultado sale en una ventana centrada y, si la cierras sin guardar, queda el aviso «Tu rutina está lista». Al guardar: «Tu entrenamiento ya está puesto». Igual con el de dieta en Comida. Desde Hoy hay acceso directo a los dos.
- **Figuras de los ejercicios revisadas**: 32 animaciones nuevas (elevación de piernas tumbado, crunch, dead bug, bird dog, rueda abdominal, colgado, russian twist, puente/hip thrust, flexiones, fondos, dominadas, saltos, salto al cajón, carrera, comba, mountain climbers, kettlebell swing, thruster, elevación frontal, pájaros, encogimientos, remo al mentón, abductores, aductores, bici de aire, plancha lateral, pullover, remo invertido, cargada, Pallof y patada de glúteo). Ningún ejercicio cae ya en una figura por defecto.
- **Semana de gimnasio a lo ancho** debajo de lo que toca hoy, más grande y con el nombre de cada deporte del día (Gimnasio P2, Carrera, Natación, Pádel…) en lugar de símbolos.
- **Editar del historial abre el editor completo** en natación, carrera, bici y otros deportes (series o bloques como al apuntar). Si una sesión se apuntó sin bloques, se crea uno con sus totales.
- **Selectores en el centro de la pantalla** (con buscador si la lista es larga): ejercicio de Fuerza en Progreso, objetivos y asistente.
- Fuera los emoticonos de toda la app (deportes, asistentes y avisos).
- Nuevo texto de «Sobre Kynetia» en Perfil.

## 1.15.1 · 4 dic 2026
- «Tirar para actualizar» ya no se dispara con el rebote normal del iPhone: hace falta un gesto claro hacia abajo. El aviso sale debajo de la cabecera (no detrás) y nunca se queda puesto (como mucho 5 s).
- No se puede seleccionar ni copiar el texto de la app (sí lo que escribes en los campos).

## 1.15.0 · 4 dic 2026
- **Asistentes con el panel a la izquierda** (como el de Hoy) y el resultado a la derecha. El de entreno hace, además de las rutinas de gimnasio adaptadas a tu deporte, las sesiones de piscina, carrera o bici (con sus días a la semana); todo se guarda de una vez.
- **Selector de deporte en el centro de la pantalla**, con un símbolo para cada deporte (asistente, otros deportes y plan).
- **Más ejercicios**: 115 en total (salto al cajón, saltos a una pierna, skipping, salto horizontal, cargada de potencia, push press, máquinas, remo en T, dominadas asistidas, dead bug, bird dog…).
- **Todo se puede editar en el historial**: natación, carrera, bici, otros deportes y HYROX (y las series o bloques de cada sesión).
- **Amigos en directo**: el pulso de cada 4 s trae quién está conectado e invitaciones nuevas, con aviso al momento («Álvaro se ha conectado»); la lista se actualiza sola, y la comparación se despliega al tocar a cada amigo. En el móvil, tirar hacia abajo actualiza.
- **Solo lo tuyo**: logros según tus deportes (nuevos de natación, bici y otros deportes); en la semana del gimnasio, un símbolo por deporte (🏃 🚴 🏊 🎾…) en vez de puntos; la nota de rutinas de gimnasio solo si tienes gimnasio.
- **Bienvenida sin respuestas marcadas**: objetivo, deportes, días, sexo y prueba los eliges tú.
- **Avisos a las 9:30 y a las 17:30** (hora de invierno; en verano, una hora más tarde) y el interruptor del aviso de la mañana a todo el ancho.
- **Informe mensual**: cuenta todos tus deportes, solo las columnas de lo que haces y sin semanas que aún no han llegado.
- **Arreglos**: la política de privacidad se abre encima del registro sin perder lo escrito; el acceso sale al momento la primera vez; «Detente si sientes dolor»; enlaces pequeños con 44 px para tocarlos; favicon.ico y apple-touch-icon.png; las rutas que no existen se quedan dentro de la app; números centrados en los selectores de días.
- **Limpieza**: imports y estilos sin uso.

## 1.14.0 · 3 dic 2026
- **Plan corto bien hecho**: si la prueba está a menos de 20 semanas, el plan se comprime: la semana 1 es Base y las dos últimas, afinar y la semana de la prueba. Las fases se llaman según tu deporte (nada de «Específico Hyrox» en un plan de 10K).
- **Plan más claro**: «Estás en la semana 1 de 11 · fase Base (1 de 4)» con lo que tiene la semana (sesiones, km, días de descanso) y qué significa la fase; números de semana en la barra. En Hoy, «Esta semana: …» bajo la barra.
- **Carrera y bici por bloques**: crea o edita la sesión entera (calentamiento, series con recuperación, vuelta a la calma) con enfoques (velocidad, umbral, resistencia, fartlek, cuestas; Z2, VO2, sweet spot, fuerza, sprints) y plantillas. Se ven en el historial y se pueden repetir.
- **Otros deportes**: pádel, tenis, fútbol, baloncesto, CrossFit, boxeo, escalada, senderismo, yoga… (22). Se pueden meter en el plan con sus días, se apuntan en Entreno → Otros deportes y cuentan en la misión, el metabolismo, los amigos y el aviso de la mañana.
- **Asistente de dieta** (Comida): calorías, comidas al día (3-6), prioridad, tipo de alimentación, tiempo, presupuesto, alergias y alimentos que no quieres → un día de comidas con gramos. Se pasa al diario como «previsto»: marcas ✓ lo que comes o lo cambias por otro alimento (mismas calorías). Sustituye a la guía de comidas.
- **Asistente de entrenamiento** (Entreno): objetivo (fuerza, músculo, explosividad, agilidad, resistencia, perder grasa, salud), nivel, días, minutos, material, lesiones y deporte → la semana entera con series, repeticiones y descansos; se guarda en tus rutinas o empiezas el día 1. 6 ejercicios nuevos de saltos y agilidad (91 en total).
- **Hoy**: una sola línea de Comida (calorías y proteína) en vez de dos; la creatina y el sueño quedan «Registrados» al apuntarlos; ya no sale el aviso de comida en «Lo siguiente»; frase centrada.
- **Ajustes**: 6 interruptores en «Qué cuenta en tu día» (con Comida), cuadrículas de 4 en 4 en Perfil y Admin (sin «En línea ahora»), «Ver detalles / Ocultar detalles» y «Editar sesión» que ya no se marcan a la vez, bebidas en ml en vez de g.
- **Limpieza**: fuera la guía de comidas antigua, funciones sin uso y unas 50 reglas de estilos que ya no se usaban.

## 1.13.0 · 3 dic 2026
- **Plan con la duración real**: si tu prueba está a menos de 20 semanas, el plan empieza en la semana 1 la semana en que lo creas (por ejemplo, «Semana 1 de 11» para un 10K el 14 de febrero), no en la 10 de 20.
- **Descansos editables**: en cada ejercicio de la sesión (− / +, de 15 s a 10 min), que se recuerdan para la próxima vez, y en el editor de rutinas.
- **Rutinas en Entreno**: lista desplegable con todos los ejercicios, series, repeticiones y descanso; empezar, editar, crear una rutina propia o hacer una sesión libre. Ya no están al final de Plan.
- **Avisos aunque no abras la app**: cada mañana (8:00) «Hoy toca entrenar» con lo del día, y por la tarde (19:00) lo que te falte. El de la mañana se puede quitar.
- **Hoy más limpio**: cabecera con tu semana, la prueba, los días que faltan, la racha y tu meta en una línea; sin la tarjeta de agua y sueño (ya están en la misión), sin objetivos repetidos y sin la lista de avisos. La semana y la misión ocupan todo el ancho.
- **Qué cuenta en tu día**: en Perfil se pueden quitar agua, sueño, pasos, pesarte y creatina de la misión y de los avisos.
- **Comida** se abre siempre en tu diario (solo «Ver guía» abre la guía).
- **Guía de 12 pasos** que recorre Hoy, Entreno, Comida, Progreso, Plan y Perfil.
- **Amigos**: añade amigos con tu código (KYN-…) o su correo y compárate en sesiones, racha, toneladas, kilómetros, mejores 5 y 10 km, bici, natación y marcas de fuerza.
- **Admin**: quién está en línea ahora y cuándo se vio por última vez a cada usuario (no solo el último inicio de sesión).
- **Más contenido**: 85 ejercicios (49 nuevos), 63 platos de casa (con buscador) y 26 recetas.

## 1.12.0 · 3 dic 2026
- **Hasta 6 días de cada deporte**: carrera, bici, natación y estaciones HYROX van ahora de 1 a 6 (el gimnasio, de 2 a 6). Si no caben en días distintos, el plan junta dos deportes el mismo día (nunca dos sesiones del mismo).
- **Natación por series**: apunta tu sesión serie a serie (veces × metros, estilo, descanso, tiempo y nota), por ejemplo 1.000 m crol + 500 m mariposa. Se puede empezar vacía, desde la sesión del plan, desde un enfoque o desde tus plantillas, reordenar y quitar series, y guardarla como plantilla. En el historial se ven las series y se puede repetir.
- **Enfoques de natación**: Velocidad, Resistencia, Fuerza y Técnica, cada uno con su forma de entrenar y ajustado a los metros que elijas. Si eliges uno, las sesiones del plan siguen ese enfoque con los metros de tu semana.
- **Frase de Hoy**: cambia sola cada 45 s, al azar y sin repetirse, con frases de tus deportes (las de lo que toca hoy salen más) y algunas de los clásicos.

## 1.11.0 · 3 dic 2026
- **Días por deporte**: al crear el plan (y en el asistente de bienvenida) eliges cuántos días de gimnasio (2-6), carrera (1-4), bici (1-3), natación (1-3) y estaciones HYROX (1-2). El generador los reparte sin pisarse y avisa si pasas de 9 sesiones.
- **Natación**: estilo Mariposa; sesiones del plan con bloques (calentamiento, técnica, principal, vuelta a la calma) que crecen por semanas, bajan en descarga y se adaptan a lo que sueles nadar; 9 ejercicios de técnica explicados.
- **Frase de la fase** según tu deporte principal (HYROX, carrera, bici, natación o gimnasio).
- **Metabolismo**: el gasto del entreno cuenta bici y natación; fila «Total según la fórmula» y nota de cuándo se usa tu gasto real.
- **Objetivos de todos los deportes**: natación (distancia y tiempo), bici (distancia y velocidad) y km por semana, agrupados por deporte, con sugerencias según lo que haces. En la bienvenida puedes poner peso objetivo y marca para tu prueba, y tu meta principal sale en Hoy.
- Perfil: queda solo «Borrar cuenta» (fuera «Borrar todos mis datos»).
- Arreglado el número grande de días para la prueba en Hoy, que salía pequeño.

## 1.10.3 · 3 dic 2026
- Pantalla de arranque dentro de `index.html` (logo y nombre, con su CSS en línea): se pinta en cuanto llega la página, sin esperar a descargar y ejecutar React, que la sustituye al cargar. Baja el primer pintado en móviles lentos.
- Lighthouse en producción (v1.10.2): Desktop 97 · 100 · 100 · 100 y Mobile 79-87 · 100 · 100 · 100.

## 1.10.2 · 3 dic 2026
- Lighthouse (producción): Mobile 87 · 96 · 100 · 100 y Desktop 99 · 96 · 100 · 100. Arreglos para subir la accesibilidad: los elementos con `aria-label` sin rol válido (pantallas de carga, carriles de semanas, vasos de agua, reparto de macros, semana del plan…) llevan ahora `role="status"`, `"img"` o `"group"`.
- CLS en el móvil: los números que suben animados (días para la prueba, kcal) reservan desde el principio el ancho de su valor final, así no empujan el texto de al lado.

## 1.10.1 · 3 dic 2026
- Limpieza: 216 reglas de CSS sin uso fuera (monedas, estatuas, lección antigua, águila, temas…): 9.947 → 8.666 líneas y 177 → 152 KB, sin cambios visibles (comprobado con capturas antes y después de 21 pantallas en ordenador y móvil). Fuera tres archivos que ya no usaba nadie.
- Accesibilidad: zona táctil mínima de 24 px en enlaces y botones de texto (WCAG 2.5.8), el botón «Ver» de la contraseña más grande y los números decorativos ocultos a lectores de pantalla. Revisión de las 21 pantallas: todos los botones, campos e imágenes tienen nombre o etiqueta, sin identificadores duplicados.
- Al compartir el enlace (WhatsApp, LinkedIn…) sale una vista previa nueva con dos capturas de la app; descripción, `canonical`, etiquetas Open Graph y de X, `robots.txt` y `sitemap.xml`.

## 1.10.0 · 3 dic 2026
- Hoy: la columna de la lección pasa a ser «Preparación de hoy»: nota de 0 a 100 (sueño, energía, agujetas y carga de los últimos 3 días), qué hacer según la nota, la marca a batir en el ejercicio principal del día y una frase corta. La tarjeta «¿Cómo estás hoy?» se integra en ella (no se repite). Fuera las medallas de los dioses.
- Guía del primer uso: 4 pasos que señalan Preparación, Lo siguiente, la Misión y el menú. Sale una vez tras la bienvenida y se puede volver a ver desde Perfil → Ajustes.
- Sin cobertura: con conexión, todas las secciones se descargan por detrás para poder abrirlas sin red; sin red ya no intenta recargar al fallar una pieza.
- Prueba de la interfaz en un navegador real (Playwright) en GitHub Actions, con un PostgreSQL temporal: registro, bienvenida, guía, preparación, agua, entreno, comida, cerrar sesión y volver a entrar.
- README y documentación técnica al día, con capturas nuevas (cuenta con datos de ejemplo) e insignia del estado de las pruebas.

## 1.9.10 · 3 dic 2026
- Acceso: sin la frase bajo el lema; el aviso legal en dos líneas limpias («Privacidad y aviso legal» ya no se parte); las ventajas, en tres tarjetas iguales con icono, título y una línea. El correo ya no se escribe con mayúscula inicial en el móvil.
- Al cerrar sesión o entrar, las pestañas recordadas (Perfil, Entreno, Progreso…) vuelven a la primera: Perfil abre en «Resumen».

## 1.9.9 · 3 dic 2026
- Pantalla negra al volver a la app (iPhone): la app se abre al momento con la sesión guardada y la comprueba por detrás; las peticiones se cortan a los 12 s si la red no responde; el service worker abre la copia guardada si la red tarda más de 4 s; si falta una pieza de una versión anterior (tras publicar), recarga sola una vez; y si algo falla, sale una pantalla con «Volver a cargar» en vez de negro.
- Dioses: en lugar de figuras, medallas con el símbolo clásico de cada uno (rayo, tridente, lechuza, maza, lira, escudo y lanza, arco y luna, caduceo, corona de laurel, martillo y yunque, diadema, bidente) en línea dorada sobre bronce, con el aro exterior girando muy despacio.
- Acceso rediseñado: una sola columna centrada, sin dibujos: logo pequeño, lema con «Evoluciona.» en cursiva dorada, tarjeta del formulario y tres ventajas debajo.

## 1.9.8 · 3 dic 2026
- Sincronización en 1-3 s: un único «pulso» (`GET /api/live`, que ahora devuelve también la versión de tus datos) cada 4 s con la app a la vista (15 s si la ventana está detrás). Los cambios se suben a los 0,7 s.
- Acceso: fuera el águila; en el ordenador, estatua de Nike (la victoria) junto al lema, con el estilo de los dioses de Hoy. En el móvil, sin emblema.
- «Añadir ejercicio»: el buscador ya no muestra un segundo recuadro amarillo por dentro al escribir.

## 1.9.7 · 3 dic 2026
- Sincronización automática: lo que apuntas en un dispositivo aparece solo en el otro, sin recargar (comprueba cada 20 s si hay cambios con `GET /api/data/version`, y también al volver a la app o a la ventana).
- Versiones nuevas: al publicar, la app se actualiza sola la siguiente vez que la abres (también en el iPhone).
- Avisos: etiqueta «Activos» junto al título en vez del mensaje verde; el botón de prueba desaparece después de usarlo. Títulos claros en cada aviso («Aviso de prueba», «Descanso terminado», «Bebe agua»…).
- Acceso: emblema nuevo (águila imperial romana con corona de laurel) y, en el iPhone, la pantalla ya no queda tapada por la barra de la hora.
- La ventana «Añadir ejercicio» (y las demás ventanas dentro de una página) salen centradas: la animación de entrada ya no las desplaza.
- La franja «Entrenando en tu iPhone» tiene fondo opaco: al bajar ya no se ve lo de debajo.

## 1.9.6 · 3 dic 2026
- Lecciones: 36 frases reales de autores griegos y romanos, con su obra, cada una con el dios que mejor la representa; no se repite dios dos días seguidos. Fuera dos frases de atribución dudosa.
- «Tu semana»: el domingo (y el lunes, de la semana anterior) sale en Hoy un resumen con kilos levantados, km, metros nadados, días ganados, racha, comparación con la semana anterior y tus récords.
- Récord al momento: al marcar una serie que supera tu mejor marca sale un aviso dorado con la marca anterior, el móvil vibra y la serie queda marcada con una copa.
- Más rápida: cada dios se descarga solo cuando se ve (Hoy pasa de 97 KB a 31 KB), el buscador y la bienvenida solo se descargan si hacen falta, las fuentes ya no bloquean el primer pintado y React va en un archivo aparte que el navegador guarda entre versiones.
- `npm run push:keys` genera también el CRON_SECRET, lo añade todo a tu .env y te da el bloque listo para pegar en Vercel.

## 1.9.5 · 3 dic 2026
- Hoy: puedes ir a días anteriores (flechas o tocando un día de la semana, hasta 30 días atrás) y completar lo que se te olvidó: agua, pasos, sueño, creatina, peso, energía, marcas de entreno y comida de ese día. La racha se recalcula.
- Perfil: la foto se cambia o se elimina tocando el círculo; fuera «Editar perfil» y «Quitar foto».
- Ajustes · Cuerpo: Altura, Edad y Grasa en una fila y «Sexo» como selector Hombre / Mujer que siempre se lee entero.
- Lección: en el ordenador sale en una columna vertical a la izquierda, a todo el alto de la pantalla (moneda, dios, frase, «Para hoy» y flechas). En pantallas muy anchas va en el hueco libre de la izquierda; se mueve con la página como el resto de tarjetas. En el móvil, como tarjeta.
- 12 dioses en estatuas de cuerpo entero, en el dorado de la app y con luces y sombras, uno por lección: Zeus (cetro y rayo), Atenea (casco, lanza y escudo con lechuza), Heracles (piel de león y maza), Apolo (laurel y lira), Ares (casco con cresta, lanza y escudo), Ártemis (arco y carcaj), Poseidón (tridente), Hermes (sombrero y sandalias con alas y caduceo), Nike (alas y corona de la victoria), Hefesto (martillo y yunque), Hera (diadema y cetro) y Hades (corona oscura, bidente y manto).
- «Para hoy» rediseñado: tablilla con filo dorado a la izquierda, icono y etiqueta en una línea y el texto a todo el ancho.
- Frase de la lección más elegante: centrada, en cursiva, con comilla dorada grande y el autor entre dos filetes.

## 1.9.4 · 2 dic 2026
- Lección de los antiguos: panel izquierdo a todo el alto con una moneda griega (perfil de Zeus, Heracles o Poseidón) que se acuña al aparecer y un brillo que la recorre.
- Ventanas de confirmación para todo lo que no se puede deshacer: descartar un entreno, cambiar de entreno a medias, borrar una sesión, borrar la cuenta, borrar todos los datos y borrar usuarios (admin).
- Nuevo selector de ejercicios (buscador, músculos y figuras) al añadir un ejercicio al entreno, a una sesión guardada o a una rutina.
- Mientras entrenas no sale el historial.
- Objetivo y datos del cuerpo solo en Perfil → Ajustes (en Metabolismo, una línea con enlace). Objetivo compacto y «Sexo» que se lee entero.
- La interfaz ya no se mueve a los lados al cambiar de pestaña.
- Pie de página más limpio: marca y «Privacidad y aviso legal».
- Semanas del plan con número, fecha y fase, y los km a la derecha.
- «Borrar» con borde rojo también en el ordenador.
- /api/live crea su tabla sola si falta y la app deja de insistir si el servidor falla.

## 1.9.3 · 2 dic 2026
- Admin en el móvil: cada usuario es una tarjeta con sus datos ordenados y los 4 botones en cuadrícula.
- Kynetia siempre en oscuro: fuera la opción de apariencia.
- Perfil → Ajustes: «Tus datos» por secciones (perfil, cuerpo, objetivo y metas del día) con un solo «Guardar cambios», y «Preferencias» con interruptores.
- Metabolismo: «Claves para conseguirlo» según tu objetivo (definir, mantener o volumen) y «Tus datos» en una línea.
- Pestañas de 2-3 opciones a partes iguales también en el móvil (Mi diario / Guía de comidas).
- Récords con icono de trofeo propio en vez del emoji.
- Editar sesiones guardadas (series, pesos, reps, ejercicios, fecha y nota) y editar las rutinas del plan con el lápiz.
- Medidas: fecha y «Guardar medidas» juntos a la derecha.
- Más espacio entre «Hoy toca» y el formulario.

## 1.9.2 · 2 dic 2026
- Lección de los antiguos rediseñada: medallón con trazo dorado fino que se dibuja (casco corintio de perfil, escudo espartano o columna jónica), cita grande, número romano, «Para hoy» y flechas para pasar lecciones.
- Fuera la cuenta de demostración: sin botón, sin ruta y `npm run db:setup` borra el usuario demo con todos sus datos.

## 1.9.1 · 2 dic 2026
- Carrera, natación y bici con el mismo formato: a la izquierda apuntar; a la derecha la semana (con lo ya hecho tachado) y debajo el historial.
- Nota del historial con letra normal y la etiqueta «Nota».
- «Añadir a…» del buscador de comida del mismo alto que el campo de gramos.
- Detalle completo de cada sesión de gimnasio: duración, series, repeticiones, volumen y récords; cada ejercicio serie a serie con volumen y 1RM, comparado con la vez anterior.
- Hoy: fuera la frase de arriba; «Lección de los antiguos» grande, con ilustración griega animada (casco espartano o escudo, laurel que se dibuja, greca que gira y brillo dorado).

## 1.9.0 · 2 dic 2026
- **Para cualquier deporte**: al crear la cuenta eliges qué entrenas (gimnasio, correr, ciclismo, natación, HYROX) y se crea tu plan. Entreno solo enseña tus deportes.
- **Ciclismo** nuevo: rodaje, series y salida larga en el plan, registro con km, minutos, desnivel y velocidad.
- **Entreno en el móvil**: el descanso guarda su hora de fin (no se pierde al cambiar de app ni se queda pillado), aviso push al terminar el descanso con el móvil bloqueado, pesos con decimales (27,5), barra de sesión compacta, tarjeta de ejercicio más limpia y franja «Entrenando» en todas las secciones y en otros dispositivos.
- En Android, notificación fija del entreno con el botón «Serie hecha».
- **Guía de comidas** según tu objetivo, con los gramos calculados y «Añadir al diario».
- **Casi 380 alimentos** (pimientos, Nocilla, pescados, embutidos, comida rápida…) y búsqueda que entiende plurales.
- **Historiales nuevos**: fecha, datos en etiquetas, la nota aparte y borrar discreto.
- Hoy: «Lo siguiente» y «Lección de los antiguos» con emblemas griegos. Inicio desaparece: todo empieza en Hoy.
- Acceso más compacto en el móvil. La creatina se puede quitar de la misión.

## 1.8.1 · 2 dic 2026
- Arreglado: con la app abierta en varias pestañas, si en una se entra con otra cuenta o se cierra sesión, las demás se recargan solas. Así nunca se mezclan ni se suben los datos de una cuenta a otra.

## 1.8.0 · 2 dic 2026
- Cuenta de demostración («Probar con datos de ejemplo») con 10 semanas de datos que se regeneran en cada entrada.
- Objetivos sugeridos para cada usuario según su meta, su prueba, su plan y sus marcas, con el motivo de cada uno.
- «Descargar mis datos» a todo el ancho, con tarjetas grandes.
- Ninguna tarjeta de objetivos se queda sola a medio ancho.
- Pruebas automáticas en GitHub Actions, licencia MIT y README nuevo con capturas.

## 1.7.0
- Plan para cualquier prueba (HYROX, media maratón, 10 km, otra o ninguna) con su fecha.
- Menú de 7 secciones (Ejercicios dentro de Entreno y Metabolismo dentro de Progreso).
- Recuperar contraseña por correo o con contraseña temporal del administrador.
- Política de privacidad y aviso legal, con consentimiento al registrarse.
- Límite de peticiones por IP y pruebas automáticas (`npm test`).
- Frase del día en Hoy.

## 1.6.0
- Plan a medida (generador de rutinas), días intercambiables, natación y medidas corporales.
- Objetivos con fecha límite y objetivos sugeridos.
- Avisos push con la app cerrada (Web Push sin librerías) y cron diario.

## 1.0.0 – 1.5.0
- Fases 1 a 10: base React + Vite, datos y perfil, plan de 20 semanas, entreno, biblioteca de ejercicios, comida, metabolismo, progreso, PWA y backend con cuentas, sincronización y administración.
