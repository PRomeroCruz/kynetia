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

## Plan de entrenamiento

Por defecto, lunes a sábado (domingo descanso), torso / pierna con prioridad en pecho, hombro, brazos y pierna:

| Día | Gimnasio | Además |
|---|---|---|
| Lunes | P1 · Pierna cuádriceps | |
| Martes | T1 · Torso pecho y hombro | Carrera |
| Miércoles | T2 · Torso brazos y hombro | Natación suave |
| Jueves | P2 · Pierna glúteo y femoral | |
| Viernes | T3 · Torso pecho y brazos | Carrera |
| Sábado | HX · Hyrox estaciones (o rondas) | Carrera larga o rondas |

- **Plan a medida** (Plan → Crear mi plan a medida): días de gimnasio, tipo de rutina, músculos prioritarios y si quieres correr, Hyrox o natación. Genera las rutinas y reparte la semana (`src/lib/generator.js`).
- **Mover días** (Entreno → Gimnasio): toca un día y luego otro para intercambiarlos.
- **Días de cansancio**: con energía 1-2 o agujetas 4-5 en Hoy, la sesión trae una serie menos por ejercicio.
- **Natación**: pestaña propia en Entreno, con metros, minutos y ritmo por 100 m.

## Objetivos

En **Progreso → Objetivos**: peso, marca de fuerza, distancia o tiempo de carrera, sesiones, racha, días llegando a la proteína, test de estación Hyrox, tiempo total de HYROX y medidas corporales, cada uno con fecha límite. El botón **Sugeridos** propone objetivos para ahora, para el HYROX y para después, calculados con tus datos, y se añaden con un toque. En **Hoy** salen los tres más cercanos.

## Pruebas

```bash
npm test                                            # cálculos (1RM, metabolismo, plan, objetivos, Excel, cifrado)
TEST_DATABASE_URL=postgresql://... npm test         # además, la API contra una base de datos de pruebas
```

Usa una base de datos **vacía de pruebas** (por ejemplo, otra rama en Neon): las pruebas de la API borran los usuarios.

## Exportar

- **Excel**: Perfil → Datos y copia → Descargar Excel. Un `.xlsx` con hojas de gimnasio, carrera, peso, comida y día a día (generado en el navegador, sin librerías).
- **PDF**: Perfil → Datos y copia → Informe en PDF. Informe mensual listo para imprimir o guardar en PDF.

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
| 10 | Backend: Node.js + Express + PostgreSQL, registro e inicio de sesión, y administración | ✅ |

## Estructura

```
index.html
vite.config.js
public/                 Logo, iconos e imagen para redes
src/
  main.jsx              Punto de entrada
  App.jsx               Elige qué página se muestra según la URL
  components/           Header, Logo, Icon, Avatar, Ring, Meter, WeightChart, BarChart, LineChart, Heatmap, PageHeader, Footer, RestTimer, Elapsed, ExerciseFigure, Guide
  pages/                Inicio, Hoy, Entreno (con Ejercicios), Comida, Progreso (con Metabolismo), Plan, Perfil, Admin y Privacidad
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

## Servidor, cuentas y base de datos (fase 10)

La API está hecha con **Node.js + Express** y guarda los datos en **PostgreSQL**:

- `server/app.js`: la API (`/api/auth`, `/api/data`, `/api/admin`).
- `server/schema.sql`: las tablas (usuarios, sesiones, datos sincronizados, entrenos, series, carreras, pesos y comida por día).
- `api/index.js`: la misma API como función de Vercel.

Con `npm run dev` arrancan a la vez la web y la API. **Hace falta una cuenta para usar Kynetia**, así que la base de datos tiene que estar configurada (`DATABASE_URL`).

### 1. Crear la base de datos (gratis, en Neon)

1. Entra en [neon.tech](https://neon.tech) con tu cuenta de GitHub y crea un proyecto llamado `kynetia` (región Europa).
2. Copia la **connection string** (empieza por `postgresql://`).

### 2. Configurarla en tu ordenador

```bash
npm install                 # instala express y pg
cp .env.example .env        # en Windows: copy .env.example .env
```

Abre `.env` y pega la dirección en `DATABASE_URL`. Después:

```bash
npm run db:setup            # crea las tablas
npm run dev
```

Entra en **Cuenta → Crear cuenta**. El primer usuario que se registra es el **administrador** (o el correo que pongas en `ADMIN_EMAIL`) y ve la sección **Admin** en el menú.

### 3. Configurarla en Vercel

En tu proyecto de Vercel: **Settings → Environment Variables**, añade `DATABASE_URL` (y si quieres `ADMIN_EMAIL`) y vuelve a desplegar (**Deployments → Redeploy**).

### 4. Avisos con la app cerrada (opcional)

```bash
npm run push:keys
```

Copia las dos líneas que salen (`VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY`) en tu `.env` y en Vercel. Añade también en Vercel `CRON_SECRET` con una contraseña larga inventada. Cada tarde (hacia las 19-20 h) Vercel ejecuta `/api/cron/reminders` y manda a cada usuario un resumen de lo que le queda por hacer. Se activan en **Perfil → Ajustes → Avisos** con la sesión iniciada y la versión publicada.

Las notificaciones están hechas sin librerías: cifrado RFC 8291 (aes128gcm) y firma VAPID (RFC 8292) con el módulo `crypto` de Node.

### 5. Recuperar la contraseña (opcional)

1. Crea una cuenta gratis en [resend.com](https://resend.com) y una **API key**.
2. Ponla en `.env` y en Vercel como `RESEND_API_KEY`, y `APP_URL` con la dirección de tu web.
3. Con el remitente de pruebas (`onboarding@resend.dev`) Resend solo entrega correos a tu propio email. Para enviar a cualquiera, verifica un dominio propio en Resend y cambia `MAIL_FROM`.

Sin `RESEND_API_KEY`, la pantalla de acceso avisa de que pidas al administrador una **contraseña temporal** (Admin → botón «Contraseña» en el usuario).

### Seguridad

- Contraseñas con **scrypt** y sal aleatoria; nunca se guardan en claro.
- Sesión en una cookie **HttpOnly** y `SameSite=Lax`; en la base de datos solo se guarda el hash del token.
- Bloqueo de 15 minutos tras 5 intentos fallidos y límite de peticiones por IP (registro, acceso, recuperación y API en general).
- Enlaces de recuperación de un solo uso que caducan en 1 hora; se guarda solo su hash.
- Política de privacidad y aviso legal (`#privacidad`), con consentimiento explícito al registrarse.
- Las peticiones que cambian datos solo se aceptan desde la propia web.
- Cada usuario solo puede leer y escribir sus datos; el panel de administración comprueba el rol en el servidor.

### Sincronización

Para entrar hace falta cuenta. Los datos se guardan primero en el dispositivo (si ya has entrado, funciona sin conexión) y se suben solos al servidor. Al cerrar sesión se quitan del dispositivo. Si dos dispositivos cambian lo mismo a la vez, la app pregunta qué versión quedarse.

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
