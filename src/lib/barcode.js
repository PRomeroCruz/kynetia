/* =========================================================
   Lector de códigos de barras EAN-13 / EAN-8 / UPC-A, sin librerías.
   El iPhone no trae lector en el navegador (BarcodeDetector), así que
   se lee a mano: se toman varias líneas horizontales de la imagen de la
   cámara, se pasan a blanco y negro y se miden las barras.
   ========================================================= */

// Anchos (espacio, barra, espacio, barra) de cada dígito en código L.
// El código G es el mismo al revés y el R (mitad derecha) empieza por barra con los mismos anchos.
const L = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map((s) => s.split('').map(Number));
const G = L.map((w) => [...w].reverse());
// Primer dígito del EAN-13 según el orden de códigos L (0) y G (1) en la mitad izquierda
const PARITY = ['000000', '001011', '001101', '001110', '010011', '011001', '011100', '010101', '010110', '011010'];

/* Dígito que mejor encaja con 4 anchos medidos (y su error) */
function bestDigit(runs, tables) {
  const tot = runs.reduce((a, b) => a + b, 0);
  let best = { d: -1, err: Infinity, t: 0 };
  tables.forEach((table, t) =>
    table.forEach((w, d) => {
      const err = runs.reduce((a, r, i) => a + Math.abs((r / tot) * 7 - w[i]), 0);
      if (err < best.err) best = { d, err, t };
    })
  );
  return best;
}

/* Dígito de control EAN (también vale para EAN-8 y UPC-A con un 0 delante) */
export function checksumOk(code) {
  const ds = code.split('').map(Number);
  const check = ds.pop();
  const sum = ds.reverse().reduce((a, d, i) => a + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

/* Intenta leer un código a partir de las anchuras de barras y espacios (empezando en una barra) */
function decodeRuns(runs) {
  const tryAt = (i, digits) => {
    const total = digits === 13 ? 59 : 43;
    if (i + total > runs.length) return null;
    const seg = runs.slice(i, i + total);
    const modules = digits === 13 ? 95 : 67;
    const unit = seg.reduce((a, b) => a + b, 0) / modules;
    // Guardas: 1-1-1 al principio y al final, y 1-1-1-1-1 en el centro
    const guard = (k, n) => seg.slice(k, k + n).every((r) => r / unit > 0.5 && r / unit < 1.6);
    const half = digits === 13 ? 6 : 4;
    const mid = 3 + half * 4;
    if (!guard(0, 3) || !guard(mid, 5) || !guard(total - 3, 3)) return null;
    let out = '';
    let parity = '';
    let err = 0;
    for (let k = 0; k < half; k += 1) {
      const b = bestDigit(seg.slice(3 + k * 4, 7 + k * 4), digits === 13 ? [L, G] : [L]);
      if (b.err > 1.6) return null;
      out += b.d;
      parity += b.t;
      err += b.err;
    }
    for (let k = 0; k < half; k += 1) {
      const b = bestDigit(seg.slice(mid + 5 + k * 4, mid + 9 + k * 4), [L]);
      if (b.err > 1.6) return null;
      out += b.d;
      err += b.err;
    }
    if (digits === 13) {
      const first = PARITY.indexOf(parity);
      if (first < 0) return null;
      out = first + out;
    }
    return checksumOk(out) ? { code: out, err } : null;
  };
  let best = null;
  // Los índices pares son barras (la lista empieza en barra)
  for (let i = 0; i < runs.length; i += 2) {
    for (const n of [13, 8]) {
      const r = tryAt(i, n);
      if (r && (!best || r.err < best.err)) best = r;
    }
  }
  return best;
}

/* Una línea de grises (0 negro … 255 blanco) → código o null. Prueba también al revés */
export function decodeRow(gray) {
  const n = gray.length;
  if (n < 60) return null;
  // Umbral local (media móvil): aguanta sombras y reflejos
  const win = Math.max(16, Math.round(n / 12));
  const pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i += 1) pre[i + 1] = pre[i] + gray[i];
  const bits = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) {
    const a = Math.max(0, i - win);
    const b = Math.min(n, i + win);
    const mean = (pre[b] - pre[a]) / (b - a);
    bits[i] = gray[i] < mean - 4 ? 1 : 0; // 1 = barra (oscuro)
  }
  const toRuns = (arr) => {
    const runs = [];
    let i = 0;
    while (i < arr.length && arr[i] === 0) i += 1; // empezar en la primera barra
    while (i < arr.length) {
      const v = arr[i];
      let len = 0;
      while (i < arr.length && arr[i] === v) {
        len += 1;
        i += 1;
      }
      runs.push(len);
    }
    if (runs.length % 2 === 0) runs.pop(); // acabar en barra
    return runs;
  };
  return decodeRuns(toRuns(bits))?.code || decodeRuns(toRuns([...bits].reverse()))?.code || null;
}

/* ImageData de la cámara → código o null (mira varias líneas alrededor del centro) */
export function decodeImage(img) {
  const { width: w, height: h, data } = img;
  const votes = {};
  for (let k = 0; k < 13; k += 1) {
    const y = Math.round(h * (0.3 + 0.4 * (k / 12)));
    const row = new Uint8Array(w);
    for (let x = 0; x < w; x += 1) {
      const p = (y * w + x) * 4;
      row[x] = (data[p] * 299 + data[p + 1] * 587 + data[p + 2] * 114) / 1000;
    }
    const c = decodeRow(row);
    if (c) votes[c] = (votes[c] || 0) + 1;
  }
  const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

/* Para pruebas: dibuja un EAN-13 como línea de grises (módulo de «px» píxeles) */
export function renderEan13(code, px = 3) {
  const ds = code.split('').map(Number);
  const par = PARITY[ds[0]];
  const mods = [1, 0, 1];
  const put = (w, startBar) => w.forEach((n, i) => mods.push(...Array(n).fill((i % 2 === 0) === startBar ? 1 : 0)));
  for (let k = 0; k < 6; k += 1) put((par[k] === '0' ? L : G)[ds[1 + k]], false);
  mods.push(0, 1, 0, 1, 0);
  for (let k = 0; k < 6; k += 1) put(L[ds[7 + k]], true);
  mods.push(1, 0, 1);
  const quiet = Array(12 * px).fill(235);
  return [...quiet, ...mods.flatMap((m) => Array(px).fill(m ? 25 : 235)), ...quiet];
}
