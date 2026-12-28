import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sf: {
          void: 'var(--sf-bg-void)',
          base: 'var(--sf-bg-base)',
          surface: 'var(--sf-bg-surface)',
          elevated: 'var(--sf-bg-elevated)',
          border: 'var(--sf-border-subtle)',
          'border-strong': 'var(--sf-border-strong)',
          text: 'var(--sf-text-primary)',
          'text-secondary': 'var(--sf-text-secondary)',
          'text-muted': 'var(--sf-text-muted)',
          'text-disabled': 'var(--sf-text-disabled)',
          forca: 'var(--sf-attr-forca)',
          inteligencia: 'var(--sf-attr-inteligencia)',
          energia: 'var(--sf-attr-energia)',
          'disciplina-gold': 'var(--sf-attr-disciplina-gold)',
          'disciplina-violet': 'var(--sf-attr-disciplina-violet)',
          'disciplina-violet-text': 'var(--sf-attr-disciplina-violet-text)',
        },
      },
      fontFamily: {
        sans: ['var(--sf-font-sans)'],
        mono: ['var(--sf-font-mono)'],
      },
      borderRadius: {
        'sf-sm': 'var(--sf-radius-sm)',
        'sf-md': 'var(--sf-radius-md)',
        'sf-lg': 'var(--sf-radius-lg)',
        'sf-xl': 'var(--sf-radius-xl)',
      },
      boxShadow: {
        'sf-card': '0 8px 24px rgba(0, 0, 0, 0.32)',
        'sf-nav': '0 -4px 24px rgba(0, 0, 0, 0.45)',
        'sf-forca': '0 0 18px rgba(255, 77, 90, 0.25)',
        'sf-inteligencia': '0 0 18px rgba(34, 211, 238, 0.25)',
        'sf-energia': '0 0 18px rgba(34, 197, 94, 0.25)',
        'sf-disciplina':
          '0 0 22px rgba(250, 204, 21, 0.22), 0 0 24px rgba(168, 85, 247, 0.22)',
      },
    },
  },
  plugins: [],
};

export default config;
