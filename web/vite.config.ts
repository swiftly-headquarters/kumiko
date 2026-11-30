import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "next/navigation": here("./lib/next-navigation.ts"),
      "@": here("."),
    },
  },
  server: { port: 5173, strictPort: true },
  build: { outDir: "../server/dist/web", emptyOutDir: true },
})
