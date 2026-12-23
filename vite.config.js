import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { communityApi } from "./mock-api/communityApi.js";

// Serves the shared demo Community API at /api on this dev server, so the
// admin panel and the website can reach it at http://localhost:3200/api.
// Remove this plugin when the real backend is live.
const communityApiPlugin = {
  name: "community-api",
  configureServer(server) {
    server.middlewares.use("/api", communityApi());
  },
  configurePreviewServer(server) {
    server.middlewares.use("/api", communityApi());
  },
};

export default defineConfig({
  plugins: [react(), communityApiPlugin],
  server: { port: 3200, watch: { ignored: ["**/mock-api/db.json*"] } },
  build: {
    rollupOptions: {
      output: { manualChunks: { recharts: ["recharts"], vendor: ["react", "react-dom", "react-router-dom"] } },
    },
  },
});
