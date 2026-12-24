import type { Config } from 'tailwindcss'

export default {
  content: ['./src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: {
          950: '#0C0E1A',
          900: '#111321',
          800: '#1B1E33',
          700: '#242844',
          600: '#30355A',
        },
        paper: '#FBF6EE',
        cream: '#FFF6E9',
        dusk: '#F2A7B5',
        star: '#8FB8DE',
        amber: '#F6C177',
        violet: '#B8A7E8',
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', '"Songti SC"', 'STSong', 'serif'],
        sans: ['"Noto Sans SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        hand: ['"LXGW WenKai"', '"Kaiti SC"', 'KaiTi', 'serif'],
      },
      boxShadow: {
        soft: '0 12px 40px rgba(0,0,0,.28)',
        card: '0 8px 24px rgba(0,0,0,.18)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
} satisfies Config