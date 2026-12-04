-- =========================================================
-- Kynetia · base de datos (PostgreSQL)
-- Se puede ejecutar varias veces: solo crea lo que falta.
-- =========================================================

-- Usuarios de la aplicación
CREATE TABLE IF NOT EXISTS users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          text NOT NULL UNIQUE CHECK (email = lower(email)),
  name           text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  password_hash  text NOT NULL,
  role           text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  blocked        boolean NOT NULL DEFAULT false,
  failed_logins  integer NOT NULL DEFAULT 0,
  locked_until   timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  last_login_at  timestamptz,
  last_seen_at   timestamptz
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

-- Sesiones: se guarda solo el hash del token de la cookie
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_agent  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

-- Copia completa de los datos de la app de cada usuario (sincronización)
CREATE TABLE IF NOT EXISTS user_data (
  user_id     uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data        jsonb NOT NULL,
  version     integer NOT NULL DEFAULT 1,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Tablas relacionales que se rellenan a partir de los datos sincronizados.
-- Sirven para estadísticas y para el panel de administración.
CREATE TABLE IF NOT EXISTS workouts (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id          text NOT NULL,
  day         date NOT NULL,
  routine     text,
  duration_s  integer,
  sets        integer NOT NULL DEFAULT 0,
  volume_kg   numeric(10, 1) NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX IF NOT EXISTS workouts_day_idx ON workouts(day);

CREATE TABLE IF NOT EXISTS workout_sets (
  user_id     uuid NOT NULL,
  workout_id  text NOT NULL,
  position    integer NOT NULL,
  exercise    text NOT NULL,
  kg          numeric(6, 2),
  reps        integer,
  PRIMARY KEY (user_id, workout_id, position),
  FOREIGN KEY (user_id, workout_id) REFERENCES workouts(user_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS workout_sets_exercise_idx ON workout_sets(exercise);

CREATE TABLE IF NOT EXISTS runs (
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id       text NOT NULL,
  day      date NOT NULL,
  kind     text,
  km       numeric(6, 2),
  minutes  numeric(6, 1),
  PRIMARY KEY (user_id, id)
);

CREATE TABLE IF NOT EXISTS body_weights (
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day      date NOT NULL,
  kg       numeric(5, 1) NOT NULL,
  PRIMARY KEY (user_id, day)
);

CREATE TABLE IF NOT EXISTS daily_nutrition (
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day      date NOT NULL,
  kcal     integer NOT NULL,
  protein  integer NOT NULL,
  carbs    integer NOT NULL,
  fat      integer NOT NULL,
  PRIMARY KEY (user_id, day)
);

-- Suscripciones a notificaciones push (una por navegador o móvil)
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint    text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  p256dh      text NOT NULL,
  auth        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS push_user_idx ON push_subscriptions(user_id);

-- Enlaces para restablecer la contraseña (solo se guarda el hash; caducan en 1 hora)
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash  text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL,
  used        boolean NOT NULL DEFAULT false
);

-- Entreno en curso: para verlo desde otro dispositivo y avisar al acabar el descanso
CREATE TABLE IF NOT EXISTS live_sessions (
  user_id     uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data        jsonb,
  rest_token  text,
  rest_end    timestamptz,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Amigos: código para invitar y la relación entre dos usuarios
ALTER TABLE users ADD COLUMN IF NOT EXISTS friend_code text UNIQUE;
CREATE TABLE IF NOT EXISTS friendships (
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, friend_id),
  CHECK (user_id <> friend_id)
);
CREATE INDEX IF NOT EXISTS friendships_friend_idx ON friendships(friend_id);

-- Retos entre amigos (el marcador se calcula con los datos de cada uno)
CREATE TABLE IF NOT EXISTS challenges (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  metric     text NOT NULL,
  days       int  NOT NULL CHECK (days BETWEEN 1 AND 31),
  start_day  date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_id <> to_id)
);
CREATE INDEX IF NOT EXISTS challenges_from_idx ON challenges(from_id);
CREATE INDEX IF NOT EXISTS challenges_to_idx ON challenges(to_id);
