import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import path from "node:path"

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react") || id.includes("node_modules/react-dom")) {
            return "react-vendor"
          }
          if (id.includes("node_modules/framer-motion") || id.includes("node_modules/motion")) {
            return "motion-vendor"
          }
          if (id.includes("node_modules/lenis")) {
            return "lenis-vendor"
          }
          if (id.includes("node_modules/qrcode")) {
            return "qr-vendor"
          }
        },
      },
    },
  },
})
