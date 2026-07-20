import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // host: true → écoute sur 0.0.0.0 pour être joignable depuis l'hôte via Docker.
  server: { port: 5173, host: true },
});
