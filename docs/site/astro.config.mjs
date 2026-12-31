// @ts-check
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [
    starlight({
      title: "Out of Balance",
      description: "Finding, preventing and proving accounting faults in branch computer systems.",
      sidebar: [
        { label: "Overview", slug: "index" },
        { label: "Design", items: [{ slug: "design/why" }, { slug: "design/game" }, { slug: "design/safeguards" }, { slug: "design/graphics" }, { slug: "design/town" }, { slug: "design/brand" }] },
        { label: "Incidents", items: [{ slug: "incidents/duplicate-delivery" }, { slug: "incidents/remote-alteration" }, { slug: "incidents/one-sided-transfer" }] },
        { label: "Guides", items: [{ slug: "guides/developing" }, { slug: "guides/hosting" }] },
        {
          label: "Reference",
          items: [{ slug: "reference/architecture" }, { slug: "reference/roadmap" }],
        },
      ],
    }),
  ],
});
