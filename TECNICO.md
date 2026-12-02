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
- [Pruebas](#pruebas)
- [Estructura del proyecto](#estructura-del-proyecto)

## Arquitectura

Los datos se guardan primero en el dispositivo y se suben solos 1,5 s después de cada cambio. El servidor guarda el documento completo, con una versión para detectar conflictos, y además lo copia a tablas relacionales (entrenos, series, carreras, pesos y comida) que alimentan las estadísticas del panel de administración.

## Tecnologías

| Parte | Tecnología |
|---|---|
| Frontend | React 19, Vite, CSS propio (variables y temas), hash routing, carga diferida de páginas |
| Estado | Context API + localStorage (offline first) y sincronización con el servidor |
| PWA | Manifest y service worker propio (red primero para páginas, caché para recursos) |
| Backend | Node.js 20+ y Express 4 |
| Base de datos | PostgreSQL 16 en Neon (Frankfurt) |
| Despliegue | Vercel: web estática, API como función y cron diario |
| Correo | API de Resend (sin SDK) |
| Pruebas | node:test + GitHub Actions |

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
| `npm run push:keys` | Genera las claves VAPID de los avisos |
| `npm test` | Pruebas automáticas |

El primer usuario que se registra (o el indicado en `ADMIN_EMAIL`) es el administrador.

## Variables de entorno

| Variable | Obligatoria | Para qué |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión a PostgreSQL |
| `ADMIN_EMAIL` | No | Correo que será administrador |
| `APP_URL` | No | Dirección pública (enlaces de los correos) |
| `DEMO` | No | `off` desactiva la cuenta de demostración |
| `RESEND_API_KEY`, `MAIL_FROM` | No | Correos de recuperación de contraseña |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | No | Avisos push |
| `CRON_SECRET` | No | Protege el cron diario de avisos |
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
| POST | `/auth/demo` | Entrar en la cuenta de demostración |
| POST | `/auth/logout` | Cerrar sesión |
| GET · PATCH · DELETE | `/auth/me` | Usuario actual, cambiar nombre, borrar cuenta |
| POST | `/auth/password` | Cambiar contraseña |
| POST | `/auth/forgot` · `/auth/reset` | Recuperar contraseña |
| GET · PUT | `/data` | Descargar o guardar los datos (control de versión, `409` si hay conflicto) |
| GET | `/admin/stats` · `/admin/users` | Estadísticas y usuarios (solo admin) |
| PATCH · DELETE | `/admin/users/:id` | Rol, bloqueo, contraseña temporal o borrado (solo admin) |
| GET · POST | `/push/key` · `/push/subscribe` · `/push/unsubscribe` · `/push/test` | Avisos push |
| GET | `/cron/reminders` | Avisos diarios (lo invoca Vercel) |

## Base de datos

El esquema completo está en [`server/schema.sql`](../server/schema.sql).

## Seguridad

- Contraseñas con scrypt y sal aleatoria; nunca se guardan en claro.
- Sesión en cookie `HttpOnly`, `Secure` (en HTTPS) y `SameSite=Lax`; en la base de datos solo se guarda el hash SHA-256 del token.
- Bloqueo de 15 minutos tras 5 intentos fallidos y límite de peticiones por IP.
- Enlaces de recuperación de un solo uso que caducan en 1 hora (solo se guarda su hash).
- Las peticiones que modifican datos solo se aceptan desde la propia web (comprobación de origen).
- Cada usuario solo accede a sus datos; el rol de administrador se comprueba en el servidor.
- Política de privacidad y aviso legal, con consentimiento explícito al registrarse.

## Pruebas

```bash
npm test                                      # cálculos: 1RM, metabolismo, plan, generador, objetivos, demo, Excel y cifrado
TEST_DATABASE_URL=postgresql://... npm test   # además, la API contra una base de datos de pruebas vacía
```

GitHub Actions ejecuta las pruebas y la compilación en cada push.

## Estructura del proyecto

```
api/index.js          La API como función de Vercel
server/               Express: app, autenticación, correo, avisos push, límites y esquema SQL
  routes/             auth, data, admin y push
src/
  main.jsx · App.jsx  Entrada y puerta de acceso (cuenta obligatoria)
  pages/              Inicio, Hoy, Entreno, Comida, Progreso, Plan, Perfil, Admin, Acceso, Privacidad e Informe
  components/         Cabecera, gráficas, iconos, buscador Ctrl + K, bienvenida, diálogos…
  store/              StoreContext (datos) y AccountContext (cuenta y sincronización)
  lib/                Fechas, plan, generador, entrenos, comida, metabolismo, progreso, Excel, PWA y push
  data/               Plan, ejercicios, alimentos, recetas, frases, Hyrox y cuenta demo
  styles/global.css   Tema y estilos
tests/                Pruebas unitarias y de la API (node:test)
docs/screenshots/     Capturas del README
```
