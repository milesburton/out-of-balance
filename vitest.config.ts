import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    coverage: {
      include: ["src/**"],
      exclude: [
        "src/main.ts",
        "src/ui3d/**",
        "src/town/main.ts",
        "src/town/scene.ts",
        "src/town/people.ts",
        "src/town/shutters.ts",
        "src/town/shapes.ts",
        "src/**/*.css",
      ],
      thresholds: { lines: 80, branches: 80, functions: 80, statements: 80 },
    },
  },
});
