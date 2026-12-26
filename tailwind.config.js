/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        court: { DEFAULT: '#02207a', deep: '#011657', line: '#1f47b8' },
        night: '#000c33',
        mango: { DEFAULT: '#f39a0b', deep: '#d97f00' },
        flame: '#d4480a',
        cream: { DEFAULT: '#f6dbaf', light: '#fdf0d8' },
        cp: {
          royal: {
            DEFAULT: '#032677',
            dark: '#021a54',
            light: '#0c359e',
            deep: '#01123d',
          },
          blue: {
            DEFAULT: '#1944ac',
            electric: '#255ff4',
            carolina: '#7ba4d5',
          },
          gold: {
            DEFAULT: '#e88c09',
            light: '#f5a623',
            bright: '#ffb300',
            pale: '#fcd34d',
          },
          orange: {
            DEFAULT: '#d45b0a',
            flame: '#ff5500',
            burnt: '#a33e03',
          },
          cream: {
            DEFAULT: '#f6dbaf',
            light: '#fef8ee',
            dark: '#e3be85',
          },
          dark: {
            DEFAULT: '#070b19',
            surface: '#0d1428',
            card: '#111a33',
            border: '#1c294e',
            muted: '#8b9bb4',
          }
        }
      },
      fontFamily: {
        display: ['"Sofia Sans Extra Condensed"', 'Impact', 'sans-serif'],
        varsity: ['"Sofia Sans Extra Condensed"', 'Impact', 'sans-serif'],
        graffiti: ['"Sofia Sans Extra Condensed"', 'Impact', 'sans-serif'],
        heading: ['"Sofia Sans"', 'sans-serif'],
        sans: ['"Sofia Sans"', 'sans-serif'],
      },
      boxShadow: {
        'glow-gold': '0 0 20px rgba(232, 140, 9, 0.45)',
        'glow-blue': '0 0 25px rgba(37, 95, 244, 0.5)',
        'glow-orange': '0 0 20px rgba(255, 85, 0, 0.45)',
        'street': '5px 5px 0px 0px #070b19',
        'street-gold': '4px 4px 0px 0px #e88c09',
        'street-blue': '4px 4px 0px 0px #032677',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.8', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.02)' },
        }
      },
      animation: {
        'marquee': 'marquee 22s linear infinite',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}
