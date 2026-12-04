import Logo from '../components/Logo.jsx';

const UPDATED = '2 de diciembre de 2026';
const CONTACT = 'parocruz18@gmail.com';

/* Política de privacidad, cookies y aviso legal (RGPD y LSSI) */
export default function Privacidad({ onClose }) {
  return (
    <div className="page legal">
      <article className="card legal-card">
        <header className="legal-head">
          <Logo size={40} />
          <div>
            <h1>Privacidad y aviso legal</h1>
            <p className="mute small">Última actualización: {UPDATED}</p>
          </div>
        </header>

        <nav className="legal-toc" aria-label="Índice">
          <a href="#privacidad" onClick={(e) => { e.preventDefault(); document.getElementById('lg-resp')?.scrollIntoView({ behavior: 'smooth' }); }}>Responsable</a>
          <a href="#privacidad" onClick={(e) => { e.preventDefault(); document.getElementById('lg-datos')?.scrollIntoView({ behavior: 'smooth' }); }}>Qué datos guardamos</a>
          <a href="#privacidad" onClick={(e) => { e.preventDefault(); document.getElementById('lg-derechos')?.scrollIntoView({ behavior: 'smooth' }); }}>Tus derechos</a>
          <a href="#privacidad" onClick={(e) => { e.preventDefault(); document.getElementById('lg-cookies')?.scrollIntoView({ behavior: 'smooth' }); }}>Cookies</a>
          <a href="#privacidad" onClick={(e) => { e.preventDefault(); document.getElementById('lg-aviso')?.scrollIntoView({ behavior: 'smooth' }); }}>Aviso legal</a>
        </nav>

        <section id="lg-resp">
          <h2>1. Responsable</h2>
          <p>
            Kynetia es un proyecto de fin de grado del ciclo de Desarrollo de Aplicaciones Web, desarrollado por <b>Pablo Andrés Romero Cruz</b>. Para cualquier cuestión sobre tus datos puedes escribir a{' '}
            <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
          </p>
        </section>

        <section id="lg-datos">
          <h2>2. Qué datos guardamos y para qué</h2>
          <ul>
            <li>
              <b>Cuenta:</b> nombre, correo y contraseña (guardada cifrada, nunca en claro). Sirven para que entres y tengas tus datos en todos tus dispositivos.
            </li>
            <li>
              <b>Entrenamiento:</b> sesiones de gimnasio, series, carreras, natación, tests Hyrox, objetivos y tu plan.
            </li>
            <li>
              <b>Salud y cuerpo:</b> peso, medidas, altura, edad, sexo, % de grasa, sueño, energía y lo que comes. Son <b>datos de salud</b> (categoría especial del RGPD) y solo se usan para calcular tu plan, tus calorías y tu progreso.
            </li>
            <li>
              <b>Avisos:</b> si los activas, la dirección técnica que da tu navegador para enviarte notificaciones.
            </li>
          </ul>
          <p>
            <b>Base legal:</b> tu consentimiento explícito, que das al crear la cuenta (art. 6.1.a y 9.2.a del RGPD). Puedes retirarlo cuando quieras borrando tu cuenta. No usamos tus datos para publicidad, no hacemos perfiles comerciales y no los vendemos ni cedemos.
          </p>
          <p>
            <b>Cuánto tiempo:</b> mientras tengas la cuenta. Al borrarla se eliminan todos tus datos del servidor al momento. Los enlaces para cambiar la contraseña caducan en 1 hora.
          </p>
        </section>

        <section>
          <h2>3. Dónde se guardan</h2>
          <p>Los datos se guardan en tu dispositivo (para que la app funcione sin conexión) y en estos proveedores, que actúan como encargados del tratamiento:</p>
          <ul>
            <li>
              <b>Neon</b>: base de datos PostgreSQL, en servidores de la Unión Europea (Frankfurt).
            </li>
            <li>
              <b>Vercel</b>: alojamiento de la web y del servidor.
            </li>
            <li>
              <b>Resend</b>: envío del correo para restablecer la contraseña, si se usa.
            </li>
          </ul>
          <p>Las comunicaciones van cifradas (HTTPS). Algunos de estos proveedores pueden tratar datos fuera de la UE con las garantías del RGPD (cláusulas contractuales tipo).</p>
        </section>

        <section id="lg-derechos">
          <h2>4. Tus derechos</h2>
          <p>Puedes ejercer tus derechos de acceso, rectificación, supresión, portabilidad, oposición y limitación. La mayoría los tienes dentro de la propia app:</p>
          <ul>
            <li>
              <b>Acceso y portabilidad:</b> Perfil → Datos y copia → Descargar mis datos (Excel o copia completa).
            </li>
            <li>
              <b>Rectificación:</b> puedes cambiar cualquier dato en la app.
            </li>
            <li>
              <b>Supresión:</b> Perfil → Datos y copia → Borrar cuenta.
            </li>
          </ul>
          <p>
            Para cualquier otro caso, escribe a <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Si crees que no se han respetado tus derechos, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).
          </p>
        </section>

        <section id="lg-cookies">
          <h2>5. Cookies y almacenamiento</h2>
          <p>
            Kynetia solo usa una <b>cookie técnica</b> (<code>kyn_session</code>) para mantener tu sesión iniciada y el almacenamiento local del navegador para guardar tus datos y que la app funcione sin conexión. Son imprescindibles para el servicio, por eso no hace falta aceptarlas. No hay cookies de analítica ni de publicidad.
          </p>
          <p>Las tipografías se cargan desde Google Fonts, que puede recibir tu dirección IP al descargarlas.</p>
        </section>

        <section id="lg-aviso">
          <h2>6. Aviso legal</h2>
          <p>
            Titular del sitio: Pablo Andrés Romero Cruz · Contacto: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Kynetia es un proyecto académico, gratuito y sin ánimo de lucro.
          </p>
          <p>
            <b>Salud:</b> los planes, calorías y consejos de Kynetia son orientativos y no sustituyen el consejo de un médico, nutricionista o entrenador. Consulta a un profesional antes de empezar si tienes alguna lesión o problema de salud. Detente si sientes dolor.
          </p>
        </section>

        <footer className="legal-foot">
          {onClose ? (
            <button type="button" className="btn primary" onClick={onClose}>
              Volver al registro
            </button>
          ) : (
            <a className="btn" href="#hoy">
              Volver a Kynetia
            </a>
          )}
        </footer>
      </article>
    </div>
  );
}
