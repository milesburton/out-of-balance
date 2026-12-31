import { resolve } from "node:path";
import { defineConfig } from "vite";

const page = (name: string): string => resolve(import.meta.dirname, name);

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      input: {
        counter: page("index.html"),
        town: page("town.html"),
        history: page("history.html"),
      },
    },
  },
});
