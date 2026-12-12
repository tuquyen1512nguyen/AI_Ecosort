import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const useEmulators = process.env.VITE_USE_FIREBASE_EMULATORS === "1";

// https://vitejs.dev/config/
export default defineConfig({
  envDir: useEmulators ? false : undefined,
  plugins: [react()],
  server: {
    port: 5173,
    host: useEmulators ? "127.0.0.1" : true,
  },
});
