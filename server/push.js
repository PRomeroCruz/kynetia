import { createCipheriv, createECDH, createHmac, createPrivateKey, randomBytes, sign } from 'node:crypto';

/* =========================================================
   Notificaciones push (Web Push) sin librerías
   - Cifrado del mensaje: RFC 8291 (aes128gcm).
   - Identificación del servidor: VAPID (RFC 8292), firma ES256.
   Claves en las variables VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY
   (se generan con `npm run push:keys`).
   ========================================================= */
const b64u = {
  enc: (buf) => Buffer.from(buf).toString('base64url'),
  dec: (s) => Buffer.from(String(s), 'base64url')
};

const hmac = (key, data) => createHmac('sha256', key).update(data).digest();

export const pushConfigured = () => !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

/* Cifra el mensaje para una suscripción. `asPrivate` y `salt` solo se pasan en las pruebas. */
export function encrypt(payload, { p256dh, auth }, { asPrivate, salt } = {}) {
  const uaPublic = b64u.dec(p256dh);
  const authSecret = b64u.dec(auth);
  const ecdh = createECDH('prime256v1');
  if (asPrivate) ecdh.setPrivateKey(b64u.dec(asPrivate));
  else ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const secret = ecdh.computeSecret(uaPublic);
  const s = salt ? b64u.dec(salt) : randomBytes(16);

  const prkKey = hmac(authSecret, secret);
  const ikm = hmac(prkKey, Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic, Buffer.from([1])]));
  const prk = hmac(s, ikm);
  const cek = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16);
  const nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12);

  const cipher = createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(payload), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096);
  return Buffer.concat([s, rs, Buffer.from([asPublic.length]), asPublic, body]);
}

/* Cabecera de autorización VAPID para el servicio de push de esa suscripción */
export function vapidHeader(endpoint, { publicKey, privateKey, subject }) {
  const pub = b64u.dec(publicKey);
  const key = createPrivateKey({
    key: { kty: 'EC', crv: 'P-256', x: b64u.enc(pub.subarray(1, 33)), y: b64u.enc(pub.subarray(33, 65)), d: privateKey },
    format: 'jwk'
  });
  const head = b64u.enc(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const claims = b64u.enc(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject }));
  const sig = sign('sha256', Buffer.from(`${head}.${claims}`), { key, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${head}.${claims}.${b64u.enc(sig)}, k=${publicKey}`;
}

/* Envía una notificación. Devuelve 'ok', 'gone' (suscripción caducada) o 'error'. */
export async function sendPush(sub, message) {
  const keys = {
    publicKey: process.env.VAPID_PUBLIC_KEY,
    privateKey: process.env.VAPID_PRIVATE_KEY,
    subject: process.env.VAPID_SUBJECT || `mailto:${process.env.ADMIN_EMAIL || 'admin@kynetia.app'}`
  };
  try {
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: vapidHeader(sub.endpoint, keys),
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: '43200',
        Urgency: 'normal'
      },
      body: encrypt(JSON.stringify(message), sub)
    });
    if (res.status === 404 || res.status === 410) return 'gone';
    return res.ok ? 'ok' : 'error';
  } catch {
    return 'error';
  }
}
