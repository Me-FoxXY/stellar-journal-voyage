import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

export default defineConfig(({ mode }) => ({
  server: { port: 5173, strictPort: true },
  resolve: {
    tsconfigPaths: true,
    dedupe: ["react", "react-dom", "three"],
  },
  optimizeDeps: {
    include: ["zustand/react/shallow"],
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      server: { entry: "server" },
    }),
    nitro(mode === "vercel" ? { preset: "vercel" } : {}),
    viteReact(),
  ],
}));
