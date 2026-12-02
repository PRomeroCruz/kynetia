<div align="center">

<img src="public/kynetia.svg" alt="Kynetia" width="96" />

# Kynetia

**Entrena. Registra. Evoluciona.**

Aplicación web para planificar, registrar y seguir tu entrenamiento (gimnasio, carrera, ciclismo, natación o HYROX), tu comida y tu progreso.

[![Pruebas](https://github.com/PRomeroCruz/kynetia/actions/workflows/ci.yml/badge.svg)](https://github.com/PRomeroCruz/kynetia/actions/workflows/ci.yml)
[![Web](https://img.shields.io/badge/web-kynetia.vercel.app-d4a85a)](https://kynetia.vercel.app)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169e1?logo=postgresql&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-instalable-5a0fc8)

### [👉 Pruébala en kynetia.vercel.app](https://kynetia.vercel.app)

Pulsa **«Probar con datos de ejemplo»** para entrar en una cuenta con 10 semanas de datos, sin registrarte.

</div>

---

<p align="center">
  <img src="docs/screenshots/hoy.png" alt="Hoy: misión del día" width="100%" />
</p>

## Índice

- [Qué es](#qué-es)
- [Capturas](#capturas)
- [Funciones](#funciones)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Arrancar en local](#arrancar-en-local)
- [Variables de entorno](#variables-de-entorno)
- [Publicar en Vercel](#publicar-en-vercel)
- [API](#api)
- [Base de datos](#base-de-datos)
- [Seguridad](#seguridad)
- [Pruebas](#pruebas)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Hoja de ruta](#hoja-de-ruta)
- [Autor](#autor)

## Qué es

Kynetia es el **Trabajo de Fin de Grado del ciclo de Desarrollo de Aplicaciones Web** de Pablo Andrés Romero Cruz. Nace de una necesidad real: preparar una prueba (un HYROX, una media maratón…) mientras se entrena en el gimnasio, se corre y se controla la comida, sin tener cuatro apps distintas.

Cada usuario elige su prueba y su fecha, y Kynetia le crea un **plan de 20 semanas** que termina ese día. Cada día le dice qué le toca (la **misión del día**), le deja registrarlo en segundos y le enseña cómo va: gráficas, objetivos, racha, logros y metabolismo real.

Funciona en el móvil como una app (PWA), también **sin conexión** en el gimnasio, y sincroniza los datos con su cuenta.

## Capturas

| Entrar (con cuenta demo) | Entreno |
|---|---|
| ![Acceso](docs/screenshots/acceso.png) | ![Entreno](docs/screenshots/entreno.png) |
| **Comida** | **Progreso y objetivos** |
| ![Comida](docs/screenshots/comida.png) | ![Progreso](docs/screenshots/progreso.png) |
| **Plan de 20 semanas** | **Perfil y datos** |
| ![Plan](docs/screenshots/plan.png) | ![Perfil](docs/screenshots/perfil.png) |

<p align="center"><img src="docs/screenshots/movil.png" alt="Kynetia en el móvil" width="300" /></p>

## Funciones

**Plan y día a día**
- **Para cualquier deporte**: al empezar eliges qué entrenas (gimnasio, correr, ciclismo, natación, HYROX) y Kynetia crea tu plan y solo te enseña lo tuyo.
- Plan de 20 semanas hacia **tu prueba** (10 km, media maratón, marcha ciclista, HYROX, otra o sin prueba), con fases, semanas de descarga y cuenta atrás.
- **Plan a medida**: días de gimnasio (3-6) o sin gimnasio, tipo de rutina, músculos prioritarios, carrera, bici, natación y Hyrox repartidos en la semana.
- **Hoy**: «Lo siguiente» (una sola cosa que hacer ahora), la misión del día (gimnasio, carrera, natación, pasos, agua, sueño, creatina, proteína, calorías y peso), el estado (energía y agujetas), la frase del día y la racha.
- Días intercambiables y **sesiones más ligeras** automáticas si estás cansado.

**Entreno**
- Registro de series (con decimales: 27,5 kg) con cronómetro, sugerencia de peso (progresión) y récords.
- **Descanso que no se pierde**: guarda su hora de fin, sigue aunque cambies de app y **avisa con el móvil bloqueado** (push desde el servidor). En Android, notificación fija con «Serie hecha».
- **«Entrenando»** visible en todas las secciones y desde otro dispositivo (el ordenador ve la sesión del móvil).
- Carrera, **ciclismo**, natación, tests de estaciones Hyrox y simulacros, con historiales que separan los datos de tus sensaciones.
- Biblioteca de ejercicios con figuras animadas, técnica y errores típicos; rutinas y ejercicios propios.

**Comida y metabolismo**
- **Guía de comidas** según tu objetivo: 5 comidas con los gramos calculados para tus calorías y tu proteína, que cambian cada día.
- Casi 380 alimentos, comidas guardadas, platos caseros, cenas con receta y alimentos propios.
- Proteína, hidratos y grasa del día con objetivos según tu meta (definir, mantener o volumen).
- **Metabolismo real**: compara lo que comes con cómo cambia tu peso y corrige tu gasto calculado.

**Progreso**
- Gráficas de peso, volumen, kilómetros y marcas; calendario de actividad; resumen semanal y logros.
- **Objetivos** con fecha límite (peso, fuerza, carrera, tiempos, racha, medidas, Hyrox…) y **objetivos sugeridos para cada usuario** según su meta, su prueba, su plan y sus marcas.
- Medidas corporales en cm.

**Cuenta y datos**
- Cuenta obligatoria con sincronización entre dispositivos, aviso de conflictos y funcionamiento sin conexión.
- Recuperación de contraseña por correo, panel de **administración** y **cuenta de demostración**.
- Exportar a **Excel** (generado en el navegador, sin librerías), **informe mensual en PDF** y copia completa en JSON.
- **Avisos push** con la app cerrada (Web Push implementado sin librerías).
- Tema oscuro y claro, buscador rápido (**Ctrl + K**) e instalable como app.

## Tecnologías

| Parte | Tecnología |
|---|---|
| Frontend | React 19, Vite, CSS propio (variables y temas), hash routing, carga diferida de páginas |
| Estado | Context API + `localStorage` (offline first) y sincronización con el servidor |
| PWA | Manifest, service worker propio (red primero para páginas, caché para recursos) |
| Backend | Node.js 20+ y Express 4 |
| Base de datos | PostgreSQL 16 en [Neon](https://neon.tech) (Frankfurt) |
| Despliegue | [Vercel](https://vercel.com): web estática + API como función + cron diario |
| Correo | API de [Resend](https://resend.com) (sin SDK) |
| Pruebas | `node:test` + GitHub Actions |

Sin librerías de UI, de gráficas, de Excel ni de notificaciones: todo está hecho a mano.

## Arquitectura

```mermaid
flowchart LR
  subgraph Navegador["Navegador / móvil (PWA)"]
    UI[React 19] --> Store[StoreContext<br/>localStorage]
    Store <--> Sync[AccountContext<br/>sincronización]
    SW[Service worker<br/>sin conexión]
  end
  Sync -- "HTTPS + cookie HttpOnly" --> API
  subgraph Vercel
    Static[Web estática<br/>dist/]
    API[API Express<br/>api/index.js]
    Cron[Cron 18:00 UTC] --> API
  end
  API --> DB[(PostgreSQL<br/>Neon)]
  API --> Mail[Resend<br/>correo]
  API --> Push[Web Push<br/>avisos]
```

Los datos se guardan primero en el dispositivo y se suben solos 1,5 s después de cada cambio. El servidor guarda el documento completo (con versión, para detectar conflictos) y además lo copia a **tablas relacionales** (entrenos, series, carreras, pesos y comida) para las estadísticas del panel de administración.

## Arrancar en local

Necesitas [Node.js](https://nodejs.org) 20.6 o superior y una base de datos PostgreSQL (la de Neon es gratis).

```bash
git clone https://github.com/PRomeroCruz/kynetia.git
cd kynetia
npm install
cp .env.example .env        # pega tu DATABASE_URL
npm run db:setup            # crea las tablas
npm run dev                 # web y API en http://localhost:5173
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Web y API en modo desarrollo |
| `npm run build` | Versión final en `dist/` |
| `npm run preview` | Sirve la versión final (para probar la PWA y el modo sin conexión) |
| `npm run db:setup` | Crea o actualiza las tablas |
| `npm run push:keys` | Genera las claves VAPID de los avisos |
| `npm test` | Pruebas automáticas |

El primer usuario que se registra (o el de `ADMIN_EMAIL`) es el **administrador**.

## Variables de entorno

| Variable | Obligatoria | Para qué |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión a PostgreSQL |
| `ADMIN_EMAIL` | No | Correo que será administrador |
| `APP_URL` | No | Dirección pública (enlaces de los correos) |
| `DEMO` | No | `off` quita la cuenta de demostración |
| `RESEND_API_KEY`, `MAIL_FROM` | No | Correos de recuperación de contraseña |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | No | Avisos push |
| `CRON_SECRET` | No | Protege el cron diario de avisos |
| `RATE_LIMIT` | No | `off` desactiva los límites (solo para pruebas) |

`.env` está en `.gitignore`: nunca se sube al repositorio.

## Publicar en Vercel

1. En [vercel.com](https://vercel.com), **Add New → Project** y elige este repositorio. Vercel detecta Vite solo.
2. En **Settings → Environment Variables**, añade al menos `DATABASE_URL`.
3. **Deploy**. Desde entonces, cada `git push` publica la versión nueva.

`vercel.json` envía `/api/*` a la función de `api/index.js`, programa el cron de avisos y hace que el service worker se actualice siempre.

### Avisos push: fin del descanso y recordatorios (recomendado)

1. `npm run push:keys` y copia `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY` en `.env` y en Vercel. Añade también `CRON_SECRET` (una contraseña larga inventada).
2. En el móvil, abre Kynetia y pulsa **Activar** en el aviso de fin de descanso (o Perfil → Ajustes → Avisos). En iPhone hay que instalarla antes: Compartir → «Añadir a pantalla de inicio».
3. Al marcar una serie, el servidor espera a que acabe el descanso y manda el aviso aunque tengas el móvil bloqueado. Los descansos de más de 5 minutos no se avisan (es el máximo de una función en el plan gratis de Vercel).

### Correo de recuperación (opcional)

1. Crea una cuenta en [resend.com](https://resend.com) y una API key.
2. Pon `RESEND_API_KEY` en `.env` y en Vercel.
3. Con el remitente de pruebas (`onboarding@resend.dev`) solo llegan correos a tu propio email. Para enviar a cualquiera, verifica un dominio propio en Resend y cambia `MAIL_FROM`.

Sin correo configurado, el administrador puede generar una **contraseña temporal** desde Admin.

## API

Todas las rutas empiezan por `/api` y responden JSON.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado del servidor |
| POST | `/auth/register` | Crear cuenta |
| POST | `/auth/login` | Entrar |
| POST | `/auth/demo` | Entrar en la cuenta de demostración |
| POST | `/auth/logout` | Salir |
| GET / PATCH / DELETE | `/auth/me` | Usuario actual, cambiar nombre, borrar cuenta |
| POST | `/auth/password` | Cambiar contraseña |
| POST | `/auth/forgot` · `/auth/reset` | Recuperar contraseña |
| GET / PUT | `/data` | Descargar o guardar los datos (con control de versión y 409 si hay conflicto) |
| GET | `/admin/stats` · `/admin/users` | Estadísticas y usuarios (solo admin) |
| PATCH / DELETE | `/admin/users/:id` | Rol, bloqueo, contraseña temporal o borrar (solo admin) |
| GET / POST | `/push/key` · `/push/subscribe` · `/push/unsubscribe` · `/push/test` | Avisos push |
| GET / PUT | `/live` | Entreno en curso (para otros dispositivos) y aviso al acabar el descanso |
| GET | `/cron/reminders` | Avisos diarios (lo llama Vercel) |

## Base de datos

```mermaid
erDiagram
  users ||--o{ sessions : tiene
  users ||--|| user_data : guarda
  users ||--o{ workouts : registra
  workouts ||--o{ workout_sets : contiene
  users ||--o{ runs : registra
  users ||--o{ body_weights : registra
  users ||--o{ daily_nutrition : registra
  users ||--o{ push_subscriptions : recibe
  users ||--o{ password_resets : pide
  users ||--o| live_sessions : entrena
```

El esquema completo está en [`server/schema.sql`](server/schema.sql).

## Seguridad

- Contraseñas con **scrypt** y sal aleatoria; nunca se guardan en claro.
- Sesión en una cookie **HttpOnly**, `Secure` (en HTTPS) y `SameSite=Lax`; en la base de datos solo se guarda el hash SHA-256 del token.
- Bloqueo de 15 minutos tras 5 intentos fallidos y **límite de peticiones por IP** (registro, acceso, recuperación, demo y API en general).
- Enlaces de recuperación de un solo uso que caducan en 1 hora (se guarda solo su hash).
- Las peticiones que cambian datos solo se aceptan desde la propia web (comprobación de origen).
- Cada usuario solo lee y escribe sus datos; el rol de administrador se comprueba en el servidor.
- Política de privacidad y aviso legal, con consentimiento explícito al registrarse.

## Pruebas

```bash
npm test                                         # cálculos: 1RM, metabolismo, plan, generador, objetivos, demo, Excel y cifrado
TEST_DATABASE_URL=postgresql://... npm test      # además, la API contra una base de datos de pruebas vacía
```

GitHub Actions ejecuta las pruebas y la compilación en cada `push` (insignia de arriba).

## Estructura del proyecto

```
api/index.js            La API como función de Vercel
server/                 Express: app, autenticación, correo, avisos push, límites y esquema SQL
  routes/               auth, data, admin y push
src/
  main.jsx · App.jsx    Entrada y puerta de acceso (cuenta obligatoria)
  pages/                Inicio, Hoy, Entreno, Comida, Progreso, Plan, Perfil, Admin, Acceso, Privacidad e Informe
  components/           Cabecera, gráficas, iconos, buscador Ctrl + K, bienvenida, diálogos…
  store/                StoreContext (datos) y AccountContext (cuenta y sincronización)
  lib/                  Fechas, plan, generador, entrenos, comida, metabolismo, progreso, Excel, PWA y push
  data/                 Plan, ejercicios, alimentos, recetas, frases, Hyrox y cuenta demo
  styles/global.css     Tema y estilos
tests/                  Pruebas unitarias y de la API (node:test)
docs/screenshots/       Capturas del README
```

## Hoja de ruta

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Base: React + Vite, marca, menú responsive y frase del día | ✅ |
| 2 | Datos y guardado, Perfil, foto y copias de seguridad | ✅ |
| 3 | Plan de 20 semanas, Hoy (misión del día, hábitos) y racha | ✅ |
| 4 | Entreno: series, cronómetro, descanso, progresión, carrera e Hyrox | ✅ |
| 5 | Biblioteca de ejercicios con figuras animadas y rutinas propias | ✅ |
| 6 | Comida: comidas guardadas, platos de casa, cenas y buscador | ✅ |
| 7 | Metabolismo estimado y real | ✅ |
| 8 | Progreso: gráficas, objetivos, calendario y logros | ✅ |
| 9 | PWA instalable y sin conexión, despliegue en Vercel | ✅ |
| 10 | Backend: Express + PostgreSQL, cuentas, sincronización y administración | ✅ |
| 11 | Plan para cualquier prueba, avisos push, recuperar contraseña, privacidad, límites, pruebas y cuenta demo | ✅ |
| 12 | Cualquier deporte y ciclismo, entreno en el móvil (descanso con aviso, sesión en directo), guía de comidas y 380 alimentos | ✅ |

Los cambios de cada versión están en el [CHANGELOG](CHANGELOG.md).

## Autor

**Pablo Andrés Romero Cruz** · Técnico Superior en Desarrollo de Aplicaciones Web

[GitHub](https://github.com/PRomeroCruz) · [LinkedIn](https://www.linkedin.com/in/pablo-romero-cruz-708b95419) · parocruz18@gmail.com

Distribuido bajo la [licencia MIT](LICENSE).
