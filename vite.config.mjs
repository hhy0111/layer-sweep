import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/pixi')) {
            return 'pixi';
          }

          if (id.includes('node_modules/@capacitor') || id.includes('node_modules/@capacitor-community/admob')) {
            return 'capacitor';
          }

          return undefined;
        }
      }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5173
  }
});
