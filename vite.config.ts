import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// One site: merayap.my (website) and merayap.my/kb (game). New cities get their own folder (kt/, kl/ ...).
export default defineConfig({
  build: {
    rollupOptions: {
      output: { manualChunks: { three: ['three'] } },
      input: {
        site: resolve(__dirname, 'index.html'),
        kb: resolve(__dirname, 'kb/index.html'),
        admin: resolve(__dirname, 'admin/index.html'),
        privasi: resolve(__dirname, 'privasi/index.html'),
        syaratVendor: resolve(__dirname, 'syarat-vendor/index.html'),
      },
    },
  },
});
