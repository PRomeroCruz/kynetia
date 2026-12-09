# Documentación técnica · Kynetia

[← Volver al README](../README.md)

## Índice

- [Arquitectura](#arquitectura)
- [Tecnologías](#tecnologías)
- [Arrancar en local](#arrancar-en-local)
- [Variables de entorno](#variables-de-entorno)
- [Publicar en Vercel](#publicar-en-vercel)
- [API](#api)
- [Base de datos](#base-de-datos)
- [Seguridad](#seguridad)
- [Decisiones de diseño](#decisiones-de-diseño)
- [Pruebas](#pruebas)
- [Estructura del proyecto](#estructura-del-proyecto)

## Arquitectura

Los datos se guardan primero en el dispositivo (funciona sin conexión) y se suben solos 0,7 s después de cada cambio. El servidor guarda el documento completo, con una versión para detectar conflictos, y además lo copia a tablas relacionales (entrenos, series, carreras, pesos y comida) que alimentan las estadísticas del panel de administración.

**Sincronización entre dispositivos.** Mientras la app está a la vista, cada 4 s (15 s si la ventana está detrás de otra) hace una sola consulta, `GET /api/live`, que devuelve la sesión de entreno en curso en otro dispositivo y la versión de los datos. Si la versión es más nueva, descarga los cambios. Así, lo que se apunta en el móvil aparece en el ordenador en 1-3 s sin recargar. Si el servidor falla, espera cada vez más antes de volver a preguntar.

**Robustez en el móvil.** Si ya había sesión, la app se abre al momento con ella y la comprueba por detrás. Las peticiones se cortan a los 12 s. El service worker abre la copia guardada si la red tarda más de 4 s. Con conexión, todas las secciones se descargan por detrás para poder abrirlas sin red. Si tras publicar una versión nueva falta alguna pieza de la anterior, la app recarga sola una vez, y si algo falla se muestra un aviso con «Volver a cargar» en vez de una pantalla en blanco.

## Tecnologías

| Parte | Tecnología |
|---|---|
| Frontend | React 19, Vite, CSS propio (variables y temas), hash routing, carga diferida de páginas |
| Estado | Context API + localStorage (offline first) y sincronización con el servidor |
| PWA | Manifest y service worker propio (red primero para páginas, caché para recursos) |
| Backend | Node.js 20+ y Express 4 |
| Base de datos | PostgreSQL 16 en Neon (Frankfurt) |
| Despliegue | Vercel: web estática, API como función y 6 tareas programadas (3 avisos, cada uno con su hora de invierno y de verano) |
| Correo | API de Resend (sin SDK) |
| Pruebas | node:test (lógica y API), Playwright (interfaz en Chromium) y GitHub Actions |

No se usan librerías de interfaz, de gráficas, de Excel ni de notificaciones.

## Arrancar en local

Requisitos: Node.js 20.6 o superior y una base de datos PostgreSQL (la de Neon es gratuita).

```bash
git clone https://github.com/PRomeroCruz/kynetia.git
cd kynetia
npm install
cp .env.example .env   # pega tu DATABASE_URL
npm run db:setup       # crea las tablas
npm run dev            # web y API en http://localhost:5173
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Web y API en modo desarrollo |
| `npm run build` | Versión final en `dist/` |
| `npm run preview` | Sirve la versión final (para probar la PWA y el modo sin conexión) |
| `npm run db:setup` | Crea o actualiza las tablas |
| `npm run push:keys` | Genera las claves de los avisos (VAPID y `CRON_SECRET`), las añade a `.env` y da el bloque para pegar en Vercel |
| `npm test` | Pruebas de la lógica (y de la API si hay `TEST_DATABASE_URL`) |
| `npm run test:e2e` | Compila y prueba la interfaz en un navegador real (necesita `DATABASE_URL` de una base de datos de pruebas) |

El primer usuario que se registra (o el indicado en `ADMIN_EMAIL`) es el administrador.

## Variables de entorno

| Variable | Obligatoria | Para qué |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión a PostgreSQL |
| `ADMIN_EMAIL` | No | Correo que será administrador |
| `APP_URL` | No | Dirección pública (enlaces de los correos) |
| `RESEND_API_KEY`, `MAIL_FROM` | No | Correos de recuperación de contraseña |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | No | Avisos push |
| `CRON_SECRET` | No | Protege los dos crons diarios de avisos (mañana y tarde) |
| `RATE_LIMIT` | No | `off` desactiva los límites (solo para pruebas) |

`.env` está en `.gitignore` y nunca se sube al repositorio.

## Publicar en Vercel

1. En [vercel.com](https://vercel.com), **Add New → Project** y selecciona este repositorio. Vercel detecta Vite automáticamente.
2. En **Settings → Environment Variables**, añade al menos `DATABASE_URL`.
3. Pulsa **Deploy**. A partir de ahí, cada `git push` publica la nueva versión.

`vercel.json` envía `/api/*` a la función de `api/index.js`, programa el cron de avisos y hace que el service worker se actualice siempre.

### Correo de recuperación (opcional)

1. Crea una cuenta en [resend.com](https://resend.com) y una API key.
2. Añade `RESEND_API_KEY` en `.env` y en Vercel.
3. Con el remitente de pruebas (`onboarding@resend.dev`) solo llegan correos a tu propio email. Para enviar a cualquiera, verifica un dominio en Resend y cambia `MAIL_FROM`.

Sin correo configurado, el administrador puede generar una contraseña temporal desde el panel de administración.

## API

Todas las rutas empiezan por `/api` y responden JSON.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado del servidor |
| POST | `/auth/register` | Crear cuenta |
| POST | `/auth/login` | Iniciar sesión |
| POST | `/auth/logout` | Cerrar sesión |
| GET · PATCH · DELETE | `/auth/me` | Usuario actual, cambiar nombre, borrar cuenta |
| POST | `/auth/password` | Cambiar contraseña |
| POST | `/auth/forgot` · `/auth/reset` | Recuperar contraseña |
| GET · PUT | `/data` | Descargar o guardar los datos (control de versión, `409` si hay conflicto) |
| GET | `/data/version` | Solo la versión de los datos |
| GET · PUT | `/live` | Sesión de entreno en curso (y versión de los datos, para el «pulso» de sincronización); programa el aviso de fin de descanso |
| GET | `/admin/stats` · `/admin/users` | Estadísticas y usuarios (solo admin) |
| PATCH · DELETE | `/admin/users/:id` | Rol, bloqueo, contraseña temporal o borrado (solo admin) |
| GET · POST | `/push/key` · `/push/subscribe` · `/push/unsubscribe` · `/push/test` | Avisos push |
| GET · POST | `/friends` | Tu código, tus amigos con su resumen e invitaciones; invitar con código o correo |
| POST · DELETE | `/friends/:id/accept` · `/friends/:id` | Aceptar una invitación; quitar amigo, rechazar o cancelar |
| POST · DELETE | `/friends/challenges` · `/friends/challenges/:id` | Proponer un reto a un amigo; quitarlo (cualquiera de los dos) |
| GET | `/food/barcode/:código` | Producto del súper por su código de barras (Open Food Facts, con caché en memoria) |
| GET | `/cron/morning` · `/cron/reminders` · `/cron/evening` | Avisos push: 9 h el entreno del día, 17 h lo que falta y 20 h si queda una sesión sin apuntar (los invoca Vercel) |

## Base de datos

El esquema completo está en [`server/schema.sql`](../server/schema.sql). Las tablas nuevas se crean solas al arrancar (`CREATE TABLE IF NOT EXISTS`).

```mermaid
erDiagram
  users ||--o{ sessions : "inicia"
  users ||--|| user_data : "documento con todos sus datos (versionado)"
  users ||--o{ workouts : "copia para estadísticas"
  workouts ||--o{ workout_sets : "series"
  users ||--o{ runs : ""
  users ||--o{ body_weights : ""
  users ||--o{ daily_nutrition : ""
  users ||--o{ push_subscriptions : "móviles con avisos"
  users ||--o{ password_resets : "enlaces de un solo uso"
  users ||--o| live_sessions : "entreno en curso y fin del descanso"
  users ||--o{ friendships : "invita / acepta"
  users ||--o{ challenges : "reta (from_id) / es retado (to_id)"
```

| Tabla | Para qué sirve |
|---|---|
| `users` | Cuenta: correo, hash de la contraseña, rol, bloqueo, código de amigo y última conexión |
| `sessions` | Sesiones abiertas (solo el hash del token) |
| `user_data` | Todos los datos de la app en un JSON con número de versión (sincronización sin conflictos) |
| `workouts`, `workout_sets`, `runs`, `body_weights`, `daily_nutrition` | Copia relacional para las estadísticas del administrador |
| `push_subscriptions` | Dispositivos que reciben avisos |
| `password_resets` | Recuperación de contraseña |
| `live_sessions` | Entreno en curso (para verlo en otro dispositivo) y hora de fin del descanso |
| `friendships` | Amistades: pendiente o aceptada |
| `challenges` | Retos: quién reta a quién, qué se mide, cuántos días y desde cuándo |

## Seguridad

- Contraseñas con scrypt y sal aleatoria; nunca se guardan en claro.
- Sesión en cookie `HttpOnly`, `Secure` (en HTTPS) y `SameSite=Lax`; en la base de datos solo se guarda el hash SHA-256 del token.
- Bloqueo de 15 minutos tras 5 intentos fallidos y límite de peticiones por IP.
- Enlaces de recuperación de un solo uso que caducan en 1 hora (solo se guarda su hash).
- Las peticiones que modifican datos solo se aceptan desde la propia web (comprobación de origen).
- Cada usuario solo accede a sus datos; el rol de administrador se comprueba en el servidor.
- Política de privacidad y aviso legal, con consentimiento explícito al registrarse.

## Decisiones de diseño

- **Un documento JSON por usuario, no solo tablas.** La app funciona sin conexión: todo se guarda primero en el móvil y se sube entero con un número de versión. Si dos dispositivos guardan a la vez, el servidor responde `409` y la app pregunta qué copia quedarse. Las tablas relacionales son una copia para las estadísticas.
- **Asistentes de dieta y entreno con reglas, no con IA generativa.** Funcionan sin conexión, al momento, sin coste por uso y siempre dan cantidades coherentes (gramos, series, descansos) que se pueden comprobar con pruebas unitarias.
- **Retos y comparación calculados en el servidor con los datos de cada uno.** Así nadie puede inventarse su marcador y cada usuario decide qué deportes comparte (lo oculto no sale de su cuenta).
- **Dos tareas por aviso.** Vercel programa en UTC y España cambia de hora. Cada aviso tiene una tarea de invierno y otra de verano; solo envía la que cae en la hora de España que toca.
- **Fechas del servidor en hora de España** (`TZ=Europe/Madrid`), para que «hoy» en los retos y los avisos sea el mismo día que ve el usuario.
- **Aviso de fin de descanso por dos vías.** El servidor manda un push a la hora exacta y, si no hay push, el propio navegador programa un aviso al pasar la app a segundo plano.
- **Carga por partes.** Cada sección, cada pestaña de Entreno y los asistentes se descargan al abrirlos, para que la primera carga en el móvil sea ligera.
- **Estilos en 29 archivos** (`src/styles/partes/`), cargados en orden desde `src/styles/index.js`: el orden importa porque lo de abajo manda.
- **Lector de códigos de barras propio.** Safari (iPhone) no trae `BarcodeDetector`; el lector lee varias líneas de la imagen de la cámara, mide las barras y comprueba el dígito de control. Donde el navegador sí lo trae (Android), se usa el suyo. La consulta a Open Food Facts pasa por el servidor para identificarse como piden sus normas.
- **Importaciones sin librerías.** GPX (carrera y bici) y CSV de Hevy se leen con código propio y tienen sus pruebas.

## Accesibilidad

- Toda la interfaz en español (`lang="es"`), con un solo `h1` por pantalla y navegación con teclado (Tab, Esc en diálogos, Ctrl + K).
- Todos los botones, interruptores y pestañas tienen nombre accesible y todos los campos tienen etiqueta; los dibujos decorativos están ocultos a los lectores de pantalla.
- Zona táctil mínima de 24 px (WCAG 2.5.8) y respeto de «reducir movimiento» del sistema.
- Diálogos con `role="dialog"`/`alertdialog`, y avisos con `role="status"`.
- Contraste AA del texto en los dos temas, revisado pantalla por pantalla (el dorado del tema claro se oscureció para cumplirlo).

## Pruebas

```bash
npm test                                      # lógica: 1RM, metabolismo, plan, generador, objetivos, récords, resumen semanal, preparación, Excel, amigos y retos, GPX, Hevy, lista de la compra y plan que se reajusta
TEST_DATABASE_URL=postgresql://... npm test   # además, la API contra una base de datos de pruebas vacía
DATABASE_URL=postgresql://... npm run test:e2e  # la interfaz de principio a fin en Chromium
```

La prueba de la interfaz (`tests/e2e/app.e2e.js`) hace lo mismo que un usuario nuevo. Crea una cuenta, pasa la bienvenida y la guía, marca su preparación, apunta agua, empieza un entreno, marca una serie y lo descarta confirmando. Después abre Comida, cierra sesión, vuelve a entrar y comprueba que sus datos siguen ahí. Falla si la página o el servidor dan algún error.

Las pruebas de la API (`tests/api.test.js`) cubren registro, sesiones, conflictos de versión, permisos de administración, bloqueo por intentos, amistades, retos con su marcador y privacidad por deporte.

GitHub Actions lo ejecuta en cada push con dos trabajos. El primero levanta un PostgreSQL 16 vacío, lanza las pruebas de la lógica y de la API y compila. El segundo levanta un PostgreSQL 16 temporal, crea las tablas, instala Chromium y hace la prueba de la interfaz.

## Estructura del proyecto

```
api/index.js          La API como función de Vercel
server/               Express: app, autenticación, correo, avisos push, límites y esquema SQL
  routes/             auth, data, admin, push (avisos), live (entreno en directo) y friends (amigos y retos)
src/
  main.jsx · App.jsx  Entrada y puerta de acceso (cuenta obligatoria)
  pages/              Hoy, Entreno, Comida, Progreso, Amigos, Plan, Perfil, Admin, Acceso, Privacidad e Informe
  components/         Cabecera, gráficas, iconos, buscador Ctrl + K, bienvenida, guía, temporizador, diálogos…
  store/              StoreContext (datos) y AccountContext (cuenta y sincronización)
  lib/                Fechas, plan y su reajuste, generador, asistentes, entrenos, comida, metabolismo, progreso, amigos y retos, GPX, Hevy, Excel, PWA y push
  data/               Plan, ejercicios, alimentos, recetas, frases y Hyrox
  styles/index.js     Carga los estilos en orden (styles/partes/: uno por pantalla o tema)
tests/                Pruebas unitarias y de la API (node:test)
  e2e/                Prueba de la interfaz en el navegador (Playwright)
docs/screenshots/     Capturas del README
```
