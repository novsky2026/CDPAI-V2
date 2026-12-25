/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}', './*.jsx'],
  theme: {
    extend: {
      colors: {
        primary: '#002FA7',
        ink: '#1B2559',
        muted: '#718096',
        canvas: '#F8F9FA',
      },
      fontFamily: {
        sans: ['Poppins', 'HarmonyOS Sans SC', 'HarmonyOS Sans', 'sans-serif'],
      },
      boxShadow: {
        nav: '0 21px 27px -10px rgba(0,47,167,0.3)',
        composer: '0 12px 10px -10px rgba(0,47,167,0.1)',
        panel: '0 24px 64px rgba(27,37,89,0.14)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateX(16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'drawer-in': {
          '0%': { opacity: '0', transform: 'translateX(100%)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'drawer-out': {
          '0%': { opacity: '1', transform: 'translateX(0)' },
          '100%': { opacity: '0', transform: 'translateX(100%)' },
        },
        'fly-out': {
          '0%': { opacity: '1', transform: 'scale(1) translateY(0)', filter: 'blur(0px)' },
          '100%': { opacity: '0', transform: 'scale(0.94) translateY(12px)', filter: 'blur(2px)' },
        },
        ripple: {
          '0%': { boxShadow: '0 0 0 0 rgba(0,47,167,0.2)' },
          '100%': { boxShadow: '0 0 0 10px rgba(0,47,167,0)' },
        },
        blink: {
          '0%, 80%, 100%': { opacity: '0.25', transform: 'translateY(0)' },
          '40%': { opacity: '1', transform: 'translateY(-2px)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .28s ease-out both',
        'slide-in': 'slide-in .24s ease-out both',
        'drawer-in': 'drawer-in .32s cubic-bezier(0.22,1,0.36,1) both',
        'drawer-out': 'drawer-out .22s cubic-bezier(0.4,0,0.2,1) forwards',
        'fly-out': 'fly-out .32s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        ripple: 'ripple .55s ease-out',
        blink: 'blink 1.1s infinite ease-in-out',
      },
    },
  },
  plugins: [],
};
