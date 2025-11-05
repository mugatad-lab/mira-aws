import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    './*.{ts,tsx}',
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      // Jira's color palette
      colors: {
        // Primary colors
        primary: {
          50: '#DEEBFF',
          100: '#B3D4FF',
          200: '#4C9AFF',
          300: '#2684FF',
          400: '#0052CC', // Primary blue
          500: '#0747A6',
          600: '#172B4D',
          700: '#0C1426',
        },
        // Neutral colors
        neutral: {
          0: '#FFFFFF',
          50: '#F4F5F7',
          100: '#F4F5F7',
          200: '#EBECF0',
          300: '#DFE1E6',
          400: '#C1C7D0',
          500: '#97A0AF',
          600: '#6B778C',
          700: '#42526E',
          800: '#172B4D',
          900: '#091E42',
        },
        // Status colors
        status: {
          todo: '#42526E',
          'in-progress': '#0052CC',
          testing: '#FFAB00',
          done: '#36B37E',
          bugs: '#FF5630',
        },
        // Success colors
        success: {
          50: '#E3FCEF',
          100: '#ABF5D1',
          200: '#79F2C0',
          300: '#57D9A3',
          400: '#36B37E',
          500: '#00875A',
          600: '#006644',
        },
        // Warning colors
        warning: {
          50: '#FFFAE6',
          100: '#FFF0B3',
          200: '#FFE380',
          300: '#FFC400',
          400: '#FFAB00',
          500: '#FF8B00',
          600: '#FF8B00',
        },
        // Error colors
        error: {
          50: '#FFEBEE',
          100: '#FFCDD2',
          200: '#EF9A9A',
          300: '#E57373',
          400: '#EF5350',
          500: '#FF5630',
          600: '#D32F2F',
        },
        // Background colors
        background: {
          primary: '#F4F5F7',
          secondary: '#FFFFFF',
          tertiary: '#F4F5F7',
          inverse: '#172B4D',
        },
        // Surface colors
        surface: {
          primary: '#FFFFFF',
          secondary: '#F4F5F7',
          tertiary: '#EBECF0',
          inverse: '#253858',
        },
        // Border colors
        border: {
          primary: '#DFE1E6',
          secondary: '#C1C7D0',
          tertiary: '#EBECF0',
          focus: '#4C9AFF',
        },
        // Text colors
        text: {
          primary: '#172B4D',
          secondary: '#6B778C',
          tertiary: '#97A0AF',
          inverse: '#FFFFFF',
          link: '#0052CC',
          'link-hover': '#0747A6',
        },
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        foreground: 'hsl(var(--foreground))',
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      // Jira's spacing system (8px base unit)
      spacing: {
        '0': '0px',
        '1': '4px',   // 0.5 * 8px
        '2': '8px',   // 1 * 8px
        '3': '12px',  // 1.5 * 8px
        '4': '16px',  // 2 * 8px
        '5': '20px',  // 2.5 * 8px
        '6': '24px',  // 3 * 8px
        '7': '28px',  // 3.5 * 8px
        '8': '32px',  // 4 * 8px
        '9': '36px',  // 4.5 * 8px
        '10': '40px', // 5 * 8px
        '12': '48px', // 6 * 8px
        '14': '56px', // 7 * 8px
        '16': '64px', // 8 * 8px
        '20': '80px', // 10 * 8px
        '24': '96px', // 12 * 8px
        '28': '112px', // 14 * 8px
        '32': '128px', // 16 * 8px
        '40': '160px', // 20 * 8px
        '48': '192px', // 24 * 8px
        '56': '224px', // 28 * 8px
        '64': '256px', // 32 * 8px
      },
      // Jira's border radius
      borderRadius: {
        'none': '0px',
        'sm': '2px',    // Small radius for inputs, buttons
        'md': '3px',    // Medium radius for cards, dropdowns
        'lg': '4px',    // Large radius for modals, panels
        'xl': '6px',    // Extra large radius for large components
        '2xl': '8px',   // Very large radius for special cases
        'full': '9999px', // Full radius for avatars, pills
      },
      // Jira's typography
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'Oxygen',
          'Ubuntu',
          'Cantarell',
          '"Fira Sans"',
          '"Droid Sans"',
          '"Helvetica Neue"',
          'sans-serif'
        ],
        mono: [
          'SF Mono',
          'Monaco',
          '"Cascadia Code"',
          '"Roboto Mono"',
          'Consolas',
          '"Liberation Mono"',
          '"Courier New"',
          'monospace'
        ],
      },
      fontSize: {
        'xs': ['11px', { lineHeight: '16px', letterSpacing: '0em' }],
        'sm': ['12px', { lineHeight: '16px', letterSpacing: '0em' }],
        'base': ['14px', { lineHeight: '20px', letterSpacing: '0em' }],
        'lg': ['16px', { lineHeight: '24px', letterSpacing: '0em' }],
        'xl': ['18px', { lineHeight: '28px', letterSpacing: '0em' }],
        '2xl': ['20px', { lineHeight: '28px', letterSpacing: '-0.01em' }],
        '3xl': ['24px', { lineHeight: '32px', letterSpacing: '-0.01em' }],
        '4xl': ['28px', { lineHeight: '36px', letterSpacing: '-0.01em' }],
        '5xl': ['32px', { lineHeight: '40px', letterSpacing: '-0.01em' }],
      },
      fontWeight: {
        normal: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;

export default config;
