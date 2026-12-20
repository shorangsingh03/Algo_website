/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#050505",
        cosmos: "#0b0b0d",
        starlight: "#F3EFE6",
        stellar: "var(--accent, #E8B35A)",
        stellarlight: "var(--accent-light, #F5D79E)",
        // Compatibility aliases
        ink: "#050505",
        surface: "#0b0b0d",
        paper: "#F3EFE6",
        ember: "var(--accent, #E8B35A)",
        emberlight: "var(--accent-light, #F5D79E)",
      },
    },
  },
  plugins: [],
}
