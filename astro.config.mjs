import { defineConfig, passthroughImageService } from "astro/config";
import sitemap from "@astrojs/sitemap";
import starlight from "@astrojs/starlight";

const base = process.env.SITE_BASE ?? "/";

export default defineConfig({
  site: "https://escurel.io",
  base,
  trailingSlash: "always",
  devToolbar: { enabled: false },
  image: { service: passthroughImageService() },
  integrations: [
    sitemap({
      filter: (page) =>
        !page.endsWith("/404/") &&
        !page.includes("/404.html") &&
        !page.endsWith("/imprint/") &&
        !page.endsWith("/privacy/"),
    }),
    starlight({
      title: "Escurel",
      logo: { src: "./src/assets/logo.svg" },
      favicon: "/favicon.svg",
      description:
        "Buy the AI. Own the knowledge. Escurel connects skills, linked instances, event cascades, and live API/DB connectors across Claude, ChatGPT, and Codex.",
      head: [
        { tag: "link", attrs: { rel: "preconnect", href: "https://fonts.googleapis.com" } },
        {
          tag: "link",
          attrs: { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
        },
        {
          tag: "link",
          attrs: {
            rel: "stylesheet",
            href: "https://fonts.googleapis.com/css2?family=Arvo:wght@700&family=JetBrains+Mono:wght@400;500&family=Lato:wght@400;700;900&display=swap",
          },
        },
      ],
      social: [
        { icon: "github", label: "GitHub", href: "https://github.com/DataZooDE/escurel" },
      ],
      editLink: {
        baseUrl: "https://github.com/DataZooDE/escurel-landingpage/edit/main/",
      },
      customCss: [
        "./src/styles/nidorel-tokens.css",
        "./src/styles/theme.css",
        "./src/styles/landing.css",
      ],
      components: {
        Footer: "./src/components/Footer.astro",
        Head: "./src/components/Head.astro",
        Header: "./src/components/Header.astro",
        Hero: "./src/components/Hero.astro",
        ThemeProvider: "./src/components/ThemeProvider.astro",
        ThemeSelect: "./src/components/ThemeSelect.astro",
      },
      credits: false,
      lastUpdated: false,
      pagefind: false,
      sidebar: [
        {
          label: "Start",
          items: [
            { label: "Overview", slug: "start/overview" },
            { label: "Why learning loops", slug: "start/why-loops" },
            { label: "Solo quickstart", slug: "start/quickstart" },
            { label: "Packages & source", slug: "start/install" },
          ],
        },
        {
          label: "Guides",
          items: [
            { label: "Claude Code & Codex", slug: "guides/claude-code-plugin" },
            { label: "MCP & clients", slug: "guides/mcp-and-clients" },
            { label: "Desktop UI & visual tour", slug: "guides/desktop-ui" },
            { label: "Workspaces & sync", slug: "guides/workspaces-and-sync" },
            { label: "Embeddings & search", slug: "guides/embeddings-and-search" },
            { label: "Document ingestion", slug: "guides/document-ingestion" },
            { label: "Backups & recovery", slug: "guides/backups-and-recovery" },
          ],
        },
        {
          label: "Model",
          items: [
            { label: "Skills & instances", slug: "model/skills-and-instances" },
            { label: "Personal KB pack", slug: "model/personal-kb" },
            { label: "Project memory", slug: "model/project-memory" },
            { label: "Review & loops", slug: "model/review-and-loops" },
          ],
        },
        {
          label: "Deploy",
          items: [
            { label: "Which tier to run", slug: "deploy" },
            { label: "Solo (Local)", slug: "deploy/local-mode", badge: { text: "Solo", variant: "success" } },
            { label: "Team & Department", slug: "deploy/hosted-team", badge: { text: "Hosted", variant: "note" } },
            { label: "Organisation (Server)", slug: "deploy/server-mode", badge: { text: "Custom", variant: "tip" } },
            { label: "Desktop, VS Code & TUI", slug: "deploy/vscode-and-tui" },
            { label: "Integrations", slug: "deploy/integrations", badge: { text: "Organisation", variant: "tip" } },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "CLI reference", slug: "reference/cli" },
            { label: "MCP tools", slug: "reference/mcp-tools" },
            { label: "Environment & config", slug: "reference/env" },
            { label: "FAQ & troubleshooting", slug: "reference/faq" },
          ],
        },
      ],
    }),
  ],
});
