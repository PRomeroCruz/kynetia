# Kynetia

> Entrena. Registra. Evoluciona.

Kynetia es una aplicación web responsive para planificar, registrar y seguir la actividad deportiva. Es el proyecto final del ciclo de Desarrollo de Aplicaciones Web de Pablo Andrés Romero Cruz.

Está hecha con **React 19 + Vite**. El backend (Node.js + Express + PostgreSQL) llega en la última fase.

## Arrancar en local

Necesitas [Node.js](https://nodejs.org) 20 o superior.

```bash
npm install
npm run dev
```

Se abre en `http://localhost:5173`.

## Atajos

- **Ctrl + K** (o ⌘ + K en Mac): buscador rápido para ir a cualquier sección, añadir tu batido o ver la técnica de un ejercicio.

## Hoja de ruta

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Base del proyecto: React + Vite, marca, menú responsive, navegación e inicio con la frase del día | ✅ |
| 2 | Datos y guardado (Context + localStorage), Perfil, foto y copias de seguridad | ✅ |
| 3 | Plan de 20 semanas, Hoy (misión del día, hábitos, estado) y racha | ✅ |
| 4 | Entreno: registro de series, cronómetro, descanso, progresión, carrera, tests Hyrox e historial | ✅ |
| 5 | Ejercicios: biblioteca con figuras animadas y guías, rutinas y ejercicios propios | ✅ |
| 6 | Comida: mis comidas, platos de casa, cenas con receta, «¿qué ceno hoy?» y buscador | ✅ |
| 7 | Metabolismo: gasto, mantenimiento, objetivos de calorías y metabolismo real | ✅ |
| 8 | Progreso: gráficas, objetivos, calendario, resumen semanal y logros | ✅ |
| 9 | PWA (instalable y sin conexión) y despliegue en Vercel | ✅ |
| 10 | Backend: Node.js + Express + PostgreSQL, registro e inicio de sesión, y administración | ⏳ |

## Estructura

```
index.html
vite.config.js
public/                 Logo, iconos e imagen para redes
src/
  main.jsx              Punto de entrada
  App.jsx               Elige qué página se muestra según la URL
  components/           Header, Logo, Icon, Avatar, Ring, Meter, WeightChart, BarChart, LineChart, Heatmap, PageHeader, Footer, RestTimer, Elapsed, ExerciseFigure, Guide
  pages/                Inicio, Hoy, Entreno, Ejercicios, Comida, Progreso, Metabolismo, Plan y Perfil
  store/StoreContext.jsx Estado global y guardado en localStorage
  hooks/useHashRoute.js Navegación por #secciones
  data/                 Secciones, frases, plan, ejercicios, Hyrox, alimentos y recetas
  lib/                  Fechas, imágenes, plan, misión, racha, entrenos, progresión y figuras animadas
  styles/global.css     Tema y estilos
```

## Publicar en GitHub (fase 1)

1. Crea en GitHub un repositorio vacío llamado `kynetia`, sin README.
2. Dentro de la carpeta del proyecto:

```bash
git init
git branch -M main
git add .
git commit -m "Fase 1: base con React + Vite, marca, menú y frase del día"
git remote add origin https://github.com/PRomeroCruz/kynetia.git
git push -u origin main
```

En las fases siguientes basta con:

```bash
git add .
git commit -m "Fase N: ..."
git push
```

## Probar la versión instalable en tu ordenador

El modo sin conexión y la instalación solo funcionan con la versión final (no con `npm run dev`):

```bash
npm run build     # crea la carpeta dist
npm run preview   # la sirve en http://localhost:4173
```

Abre esa dirección en Chrome y pulsa el icono de instalar de la barra de direcciones.

## Publicar en Vercel

1. Entra en [vercel.com](https://vercel.com) con tu cuenta de GitHub.
2. **Add New → Project** y elige el repositorio `kynetia`.
3. Vercel detecta Vite solo: comando `npm run build` y carpeta `dist`. Pulsa **Deploy**.
4. En un minuto tendrás una dirección tipo `kynetia.vercel.app`. Ábrela en el móvil y pulsa **Instalar** (Android) o **Compartir → Añadir a pantalla de inicio** (iPhone).

Desde entonces, cada `git push` publica la versión nueva sola. El archivo `vercel.json` hace que el service worker (`public/sw.js`) se actualice siempre.

> Tus datos se guardan en el navegador de cada dispositivo. Para pasarlos del ordenador al móvil, usa **Perfil → Datos y copia → Descargar copia** y **Restaurar copia**. En la fase 10 se guardarán en tu cuenta.
