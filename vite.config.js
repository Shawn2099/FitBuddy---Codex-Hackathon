import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [tailwindcss()],
  // Two pages: the app, and the borderless desktop buddy (desktop/main.cjs).
  build: { rollupOptions: { input: { main: "index.html", pet: "pet.html" } } },
  test: { include: ["tests/**/*.test.js"] },
});
