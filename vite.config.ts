/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/statforge-logo.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon.svg'],
      manifest: {
        name: 'StatForge — Evolução de Atributos & Disciplina',
        short_name: 'StatForge',
        description:
          'Gamificação de rotina e metas diárias com Força, Inteligência, Energia, Disciplina e diários livres de Academia e Corrida.',
        theme_color: '#0D111A',
        background_color: '#07090F',
        display: 'standalone',
        start_url: '/',
        lang: 'pt-BR',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Metas de Hoje',
            short_name: 'Metas',
            description: 'Abrir check-in rápido das metas diárias',
            url: '/#goals',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Disciplina',
            short_name: 'Disciplina',
            description: 'Ver streak, bônus %, escudo e heatmap',
            url: '/#discipline',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Treinos (Livre)',
            short_name: 'Treinos',
            description: 'Abrir diário independente de Academia e Corrida',
            url: '/#training',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/core/__tests__/**/*.test.ts'],
    globals: true,
  },
});
