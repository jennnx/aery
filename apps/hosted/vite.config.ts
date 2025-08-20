import { defineConfig, type PluginOption } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// https://vite.dev/config/
// Cast tailwindcss plugin to PluginOption to avoid TS type mismatches across Vite versions
const tw = tailwindcss() as unknown as PluginOption;

export default defineConfig({
  plugins: [tw, react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@aery/ui": path.resolve(__dirname, "../../packages/ui/src"),
      "@aery/types": path.resolve(__dirname, "../../packages/types/src"),
      "@aery/backend": path.resolve(__dirname, "../../packages/backend/convex"),
    },
  },
  server: {
    port: 5174,
  },
});
