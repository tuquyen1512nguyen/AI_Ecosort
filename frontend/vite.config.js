import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const useEmulators = process.env.VITE_USE_FIREBASE_EMULATORS === "1";

// https://vitejs.dev/config/
export default defineConfig({
  envDir: useEmulators ? false : undefined,
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/firebase") || id.includes("node_modules/@firebase")) {
            return "firebase-vendor";
          }
          if (
            id.includes("node_modules/react") ||
            id.includes("node_modules/react-dom") ||
            id.includes("node_modules/react-router")
          ) {
            return "react-vendor";
          }
          if (id.includes("node_modules/lucide-react")) {
            return "icons-vendor";
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    host: useEmulators ? "127.0.0.1" : true,
  },
});
