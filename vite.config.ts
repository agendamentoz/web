import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/calendary/" : "/",
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    mode === "production" && VitePWA({
      registerType: "prompt",
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg}"]
      },
      includeAssets: ["favicon.ico", "apple-touch-icon.png", "masked-icon.svg"],
      manifest: {
        name: "Agenda Fácil - Sistema de Agendamento",
        short_name: "AgendaFácil",
        description: "Sistema completo para agendamento de salas, supervisores e estagiários",
        theme_color: "#ffffff",
        background_color: "#ffffff",
        display: "standalone",
        lang: "pt-BR",
        icons: [
          {
            src: "logo-black.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "logo-black.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      }
    })
  ].filter(Boolean),
  // plugins: [
  //   react(),
  //   // Temporarily disable componentTagger to avoid FullCalendar warnings
  //   // mode === "development" && componentTagger()
  // ].filter(Boolean),
  // define: {
  //   // Disable lovable-tagger for FullCalendar to avoid warnings
  //   __FULLCALENDAR_DISABLE_TAGGER__: true,
  // },
  esbuild: {
    logOverride: { "this-is-undefined-in-esm": "silent" }
  },

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
