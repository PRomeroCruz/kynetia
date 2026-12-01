import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // para abrirla también desde el móvil en la misma wifi
    open: true
  }
});
