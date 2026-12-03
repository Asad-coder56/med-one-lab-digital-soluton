import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const apiProxy = {
  '/api': {
    target: 'http://localhost:3001',
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyRequest, request) => {
        proxyRequest.setHeader('x-office-client-ip', request.socket.remoteAddress || '');
      });
    },
  },
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['med-one-lab-digital.png', 'assistant-avatar.jpg'],
      manifest: {
        name: 'MED-ONE LAB & Solutions',
        short_name: 'MED-ONE LAB',
        description: 'Top-Rated Pathological Laboratory & Digital Solutions',
        theme_color: '#0A2463',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/med-one-lab-digital.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/med-one-lab-digital.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              /^\/api\/(tests|categories|branches|site|doctors|reviews)/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'medone-public-api-cache',
              networkTimeoutSeconds: 5,
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: apiProxy,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
    proxy: apiProxy,
  },
});
