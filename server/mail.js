/* =========================================================
   Envío de correos con Resend (resend.com), sin librerías.
   Variables: RESEND_API_KEY y, opcional, MAIL_FROM.
   Sin clave, no se envía nada y se avisa al usuario.
   ========================================================= */
export const mailConfigured = () => !!process.env.RESEND_API_KEY;

export async function sendMail({ to, subject, html, text }) {
  if (!mailConfigured()) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM || 'Kynetia <onboarding@resend.dev>', to: [to], subject, html, text })
    });
    if (!res.ok) console.error('[mail]', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (err) {
    console.error('[mail]', err);
    return false;
  }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function resetEmail(name, link) {
  const text = `Hola ${name}:\n\nPara poner una contraseña nueva en Kynetia, abre este enlace (caduca en 1 hora):\n${link}\n\nSi no lo has pedido tú, ignora este correo: tu contraseña no cambia.`;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px;color:#161b2b">
  <h2 style="margin:0 0 12px;color:#946a1f">Kynetia</h2>
  <p>Hola ${esc(name)}:</p>
  <p>Para poner una contraseña nueva, pulsa el botón. El enlace caduca en 1 hora.</p>
  <p style="margin:24px 0"><a href="${esc(link)}" style="background:#e2bf7a;color:#120e06;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700">Poner contraseña nueva</a></p>
  <p style="color:#5d6577;font-size:13px">Si no lo has pedido tú, ignora este correo: tu contraseña no cambia.</p>
</div>`;
  return { subject: 'Restablece tu contraseña de Kynetia', html, text };
}
