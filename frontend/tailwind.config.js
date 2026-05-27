/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
      },
      colors: {
        brand: {
          dark: "#0F172A", // slate-900
          darker: "#020617", // slate-950
          primary: "#6366F1", // indigo-500
          secondary: "#10B981", // emerald-500
          accent: "#F59E0B" // amber-500
        }
      }
    },
  },
  plugins: [],
}
