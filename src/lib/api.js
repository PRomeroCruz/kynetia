/* =========================================================
   Cliente de la API (/api). Envía la cookie de sesión.
   Si no hay servidor (por ejemplo, solo con la app en local
   sin base de datos), lanza un error con `offline` o `noServer`.
   ========================================================= */
export class ApiError extends Error {
  constructor(message, status, body = {}) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function api(path, { method = 'GET', body, timeout = 12000 } = {}) {
  let res;
  // Si la red no responde (p. ej. el móvil recién despertado), se corta a los 12 s en vez de esperar sin fin
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = ctrl && setTimeout(() => ctrl.abort(), timeout);
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      signal: ctrl?.signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    clearTimeout(t);
    const e = new ApiError('Sin conexión con el servidor.', 0);
    e.offline = true;
    throw e;
  }
  clearTimeout(t);
  const type = res.headers.get('content-type') || '';
  if (!type.includes('application/json')) {
    // Sin API detrás (p. ej. `vite preview` o un hosting sin servidor)
    const e = new ApiError('No hay servidor de Kynetia conectado.', res.status);
    e.noServer = true;
    throw e;
  }
  const data = await res.json();
  if (!res.ok) throw new ApiError(data.error || 'Algo ha fallado.', res.status, data);
  return data;
}
