import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";

// BASE_PATH is set by the GitHub Pages workflow (e.g. "/aoc-2026"); "/" locally.
export default defineConfig({
  site: process.env.SITE_URL,
  base: process.env.BASE_PATH || "/",
  integrations: [mdx()],
  markdown: { shikiConfig: { themes: { light: "github-light", dark: "github-dark" } } },
  vite: {
    // Solutions, samples and bench results live outside site/.
    server: { fs: { allow: [".."] } },
    worker: { format: "es" },
  },
});
