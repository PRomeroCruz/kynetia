/* Errores con código HTTP y un mensaje que se puede enseñar al usuario */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/* Express 4 no captura los errores de las funciones async: este envoltorio sí */
export const handle = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
