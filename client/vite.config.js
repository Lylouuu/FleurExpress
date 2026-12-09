import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Série 2 - Ex 2 - Q5 : le front (port 5173) et le back Express (port 5000)
// n'ont pas la même origine. Le proxy de Vite transmet ces chemins au back-end :
// pour le navigateur tout vient de localhost:5173, donc pas de blocage CORS
// et le cookie de session est bien envoyé.
const backend = "http://localhost:5000";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": backend,
      "/like": backend,
      "/uploads": backend,
    },
  },
});
