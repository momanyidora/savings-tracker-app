import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/pages/**/*.{js,ts,jsx,tsx,mdx}', './src/components/**/*.{js,ts,jsx,tsx,mdx}', './src/app/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: { extend: {
    colors: { primary: '#2563EB', navy: '#0F172A', success: '#16A34A', danger: '#DC2626', surface: '#F8FAFC' },
    fontFamily: { sans: ['Inter', 'sans-serif'] },
  } },
  plugins: [],
};
export default config;
