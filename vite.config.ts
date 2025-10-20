import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/calendary/' : '/',
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  // plugins: [
  //   react(),
  //   // Temporarily disable componentTagger to avoid FullCalendar warnings
  //   // mode === "development" && componentTagger()
  // ].filter(Boolean),
  // define: {
  //   // Disable lovable-tagger for FullCalendar to avoid warnings
  //   __FULLCALENDAR_DISABLE_TAGGER__: true,
  // },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
