import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/* La API (Express) se monta dentro del servidor de Vite:
   con `npm run dev` arrancan la web y la API a la vez. */
function kynetiaApi() {
  const mount = async (server) => {
    const { default: app } = await import('./server/app.js');
    server.middlewares.use((req, res, next) => (req.url.startsWith('/api') ? app(req, res, next) : next()));
  };
  return { name: 'kynetia-api', configureServer: mount, configurePreviewServer: mount };
}

export default defineConfig(({ mode }) => {
  // Variables del archivo .env (DATABASE_URL, ADMIN_EMAIL) para la API
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));
  return {
    plugins: [react(), kynetiaApi()],
    build: {
      rollupOptions: {
        output: {
          // React en su propio archivo: cambia muy poco, así el navegador lo guarda entre versiones
          manualChunks: { react: ['react', 'react-dom'] }
        }
      }
    },
    server: {
      host: true, // para abrirla también desde el móvil en la misma wifi
      open: true
    }
  };
});
