<div align="center">

<h1>Kynetia</h1>

<p><strong>Entrena. Registra. Evoluciona.</strong></p>

<p>Planificación y seguimiento de entrenamiento, nutrición y progreso en una sola aplicación.</p>

<p>
  <a href="https://kynetia.vercel.app"><strong>Abrir la aplicación</strong></a>
  &nbsp;·&nbsp;
  <a href="docs/TECNICO.md">Documentación técnica</a>
  &nbsp;·&nbsp;
  <a href="#autor">Autor</a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/PWA-offline-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA">
  <a href="https://github.com/PRomeroCruz/kynetia/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/PRomeroCruz/kynetia/ci.yml?branch=main&style=flat-square&label=pruebas" alt="Pruebas"></a>
  <img src="https://img.shields.io/badge/licencia-MIT-555?style=flat-square" alt="Licencia MIT">
</p>

<br>

<img src="docs/screenshots/hoy.png" width="24%" alt="Hoy: lo siguiente, avisos y cuenta atrás">
<img src="docs/screenshots/preparacion.png" width="24%" alt="Preparación del día">
<img src="docs/screenshots/entreno.png" width="24%" alt="Entreno en curso con aviso de récord">
<img src="docs/screenshots/progreso.png" width="24%" alt="Progreso semanal">

</div>

<br>

## Sobre la aplicación

Kynetia está pensada para quien prepara una prueba, como un HYROX, una media maratón o un 10 km, sin dejar el gimnasio ni descuidar la alimentación, y también para quien solo hace gimnasio, carrera, natación o ciclismo. El usuario indica sus deportes, sus días disponibles, su objetivo y su fecha, y la aplicación genera un plan de veinte semanas a su medida. Cada día muestra qué toca, permite registrarlo en segundos y refleja la evolución con datos reales.

<div align="center">
<img src="docs/screenshots/escritorio.png" width="88%" alt="Kynetia en el ordenador">
</div>

## Funcionalidades

|  |  |
|---|---|
| **Hoy** | La misión del día (entreno, pasos, agua, sueño, creatina y comida), lo siguiente que toca y la racha. Se pueden completar días anteriores. |
| **Preparación** | Nota de 0 a 100 según el sueño, la energía, las agujetas y la carga reciente, con la marca a batir en el ejercicio principal del día. |
| **Planificación** | Plan hasta la prueba elegida (hasta 20 semanas, más corto si la fecha está cerca), para cualquier combinación de gimnasio, carrera, natación, ciclismo y HYROX, de 1 a 6 días cada uno, con fases y descargas. |
| **Entrenamiento** | Registro de series con propuesta de pesos, descanso editable con aviso, récords al momento, 91 ejercicios con técnica animada, rutinas desplegables y editables, sesiones por bloques en natación, carrera y bici, 22 deportes más y asistente de entrenamiento por objetivo, nivel, material y lesiones. |
| **Nutrición** | Diario de comidas con más de 370 alimentos, 63 platos de casa y 26 recetas, objetivos de calorías y macros, y asistente de dieta (comidas al día, prioridad, alergias, presupuesto…) que pasa el día al diario para ir marcando lo que comes. |
| **Progreso** | Resumen semanal, gráficas, objetivos con fecha límite, medidas y metabolismo calculado a partir de la evolución del peso. |
| **Amigos** | Invitaciones con código y comparación de sesiones, kilómetros, tiempos de 5 y 10 km y marcas de fuerza (sin peso corporal ni comida). |
| **Multiplataforma** | Instalable como app, uso sin conexión, sincronización entre dispositivos en segundos y avisos push con la app cerrada: por la mañana lo que toca entrenar y por la tarde lo que falta. |

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/comida.png" alt="Comida"></td>
    <td width="33%"><img src="docs/screenshots/plan.png" alt="Plan"></td>
    <td width="33%"><img src="docs/screenshots/acceso.png" alt="Acceso"></td>
  </tr>
</table>

## Tecnología

Frontend en **React 19** y **Vite**, backend en **Node.js** con **Express** y base de datos **PostgreSQL**, desplegado en **Vercel**. Las gráficas, la exportación a Excel y las notificaciones push se han desarrollado sin librerías externas. Cada cambio se comprueba en GitHub Actions con pruebas unitarias, de la API y de la interfaz en un navegador real.

La instalación, la API, el modelo de datos y las medidas de seguridad se detallan en la [documentación técnica](docs/TECNICO.md).

## Autor

**Pablo Andrés Romero Cruz** · Técnico Superior en Desarrollo de Aplicaciones Web

Proyecto desarrollado como Trabajo de Fin de Grado del C.F.G.S. en Desarrollo de Aplicaciones Web.

[GitHub](https://github.com/PRomeroCruz) · [LinkedIn](https://www.linkedin.com/in/pablo-romero-cruz-708b95419) · [parocruz18@gmail.com](mailto:parocruz18@gmail.com)

<br>

<sub>Distribuido bajo la licencia MIT. Las capturas usan una cuenta con datos de ejemplo.</sub>
