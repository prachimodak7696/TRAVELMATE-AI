/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        palette: {
          navy: "#102A43",
          ocean: "#168AAD",
          sky: "#76C7E8",
          cream: "#F8F5EF",
          orange: "#FF9F43",
          white: "#FFFFFF",
        },
        travel: {
          navy: "#102A43",
          ocean: "#168AAD",
          sky: "#76C7E8",
          cream: "#F8F5EF",
          orange: "#FF9F43",
          dark: "#0b1928",
          slate: "#1e3a5f",
          muted: "#627d98",
          light: "#F8F5EF",
          card: "#FFFFFF",
          teal: {
            DEFAULT: "#168AAD",
            light: "#52B69A",
            dark: "#102A43",
            50: "#EBF8FA",
            100: "#D3F1F6",
            600: "#168AAD",
          },
          cyan: {
            DEFAULT: "#1A759F",
            light: "#76C7E8",
          },
          amber: {
            DEFAULT: "#FF9F43",
            light: "#FFEAA7",
          },
          coral: "#F43F5E",
          emerald: "#10B981"
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'Poppins', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(16, 42, 67, 0.06), 0 2px 6px -1px rgba(16, 42, 67, 0.04)',
        'premium': '0 12px 36px -4px rgba(16, 42, 67, 0.12), 0 4px 14px -2px rgba(16, 42, 67, 0.05)',
        'floating': '0 24px 48px -10px rgba(16, 42, 67, 0.18), 0 8px 20px -4px rgba(16, 42, 67, 0.08)',
        'glow-teal': '0 0 25px -5px rgba(22, 138, 173, 0.5)',
        'glow-orange': '0 0 25px -5px rgba(255, 159, 67, 0.5)',
      }
    },
  },
  plugins: [],
}
