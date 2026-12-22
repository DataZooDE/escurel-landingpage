// Generates /llms.txt and /llms-full.txt from the Starlight docs collection
// in sidebar order (Start, Guides, Model, Deploy, Reference), stripping MDX
// imports and component tags so language models get clean Markdown.
import { getCollection } from "astro:content";

const site = "https://escurel.io" + import.meta.env.BASE_URL.replace(/\/$/, "");

const sections: [string, string][] = [
  ["start", "Start"],
  ["guides", "Guides"],
  ["model", "Model"],
  ["deploy", "Deploy"],
  ["reference", "Reference"],
];

const sectionOf = (id: string) =>
  [...sections].reverse().find(([prefix]) => id === prefix || id.startsWith(prefix + "/"))?.[1];

// Matches the sidebar order in astro.config.mjs.
const ORDER = [
  "start/overview",
  "start/why-loops",
  "start/quickstart",
  "start/install",
  "guides/claude-code-plugin",
  "guides/mcp-and-clients",
  "guides/desktop-ui",
  "guides/workspaces-and-sync",
  "guides/embeddings-and-search",
  "guides/document-ingestion",
  "guides/backups-and-recovery",
  "model/skills-and-instances",
  "model/personal-kb",
  "model/project-memory",
  "model/review-and-loops",
  "deploy",
  "deploy/local-mode",
  "deploy/hosted-team",
  "deploy/server-mode",
  "deploy/vscode-and-tui",
  "deploy/integrations",
  "reference/cli",
  "reference/mcp-tools",
  "reference/env",
  "reference/faq",
];

const clean = (body: string) =>
  body
    .replace(/^import .*$/gm, "")
    .replace(/<Badge text="([^"]*)"[^>]*\/>/g, "[$1]")
    .replace(/<[A-Z][^>]*\/>/g, "")
    .replace(/[ \t]*<\/?(picture|source|img)\b[^>]*>\n?/g, "")
    .replace(/<\/?(div|details|summary|figure|figcaption|section|article|span)[^>]*>/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)\n?/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export async function pages(kind: "index" | "full") {
  const docs = (await getCollection("docs")).filter(
    (d) => d.id !== "index" && d.id !== "imprint" && d.id !== "privacy" && sectionOf(d.id)
  );
  const sectionRank = (id: string) => sections.findIndex(([, label]) => label === sectionOf(id));
  const itemRank = (id: string) => ORDER.indexOf(id) + 1 || 1000;

  docs.sort(
    (a, b) =>
      sectionRank(a.id) - sectionRank(b.id) ||
      itemRank(a.id) - itemRank(b.id) ||
      a.id.localeCompare(b.id)
  );

  const urlFor = (id: string) =>
    `${site}/${id.replace(/\/?index$/, "")}/`.replace(/([^:])\/+/g, "$1/");

  const header = [
    "# Escurel",
    "",
    "> Plain Markdown knowledge base and MCP server backed by a derived DuckDB BM25 + DuckIR index. Connect AI clients locally with a < 8 KB 10-tool personal profile (up to 76 tools in Solo full, 110 in server full), then run the same typed skills and files in Hosted Team or Self-Hosted Organisation deployments.",
    "",
  ];

  if (kind === "full") {
    const body = docs.map(
      (d) => `---\n\n# ${d.data.title}\n\nSource: ${urlFor(d.id)}\n\n${clean(d.body ?? "")}\n`
    );
    return [...header, ...body].join("\n");
  }

  const out = [
    ...header,
    `The full documentation in one file: ${site}/llms-full.txt`,
    "",
  ];

  let currentSection = "";
  for (const doc of docs) {
    const sec = sectionOf(doc.id)!;
    if (sec !== currentSection) {
      out.push("", `## ${sec}`, "");
      currentSection = sec;
    }
    const desc = doc.data.description ? `: ${doc.data.description}` : "";
    out.push(`- [${doc.data.title}](${urlFor(doc.id)})${desc}`);
  }

  out.push(
    "",
    "## Links",
    "",
    `- [Homepage](${site}/): Product overview with Solo, Team, and Organisation tiers, feature tour, interactive product interfaces, example workflows, and data sovereignty`,
    "- [GitHub repository](https://github.com/DataZooDE/escurel): Source code (BSL-1.1), releases, and issues",
    "- [GitHub Discussions](https://github.com/DataZooDE/escurel/discussions): Community Q&A",
    `- [Imprint](${site}/imprint/): Legal notice (DataZoo GmbH, Stuttgart)`,
    `- [Privacy](${site}/privacy/): GDPR privacy policy`
  );

  return out.join("\n") + "\n";
}
