// Verifies every internal href and src across all generated HTML pages in dist/ resolves.
// Usage: npm run build && node scripts/check-links.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const dist = path.join(import.meta.dirname, "..", "dist");
if (!existsSync(dist)) {
  console.error("check-links: dist/ does not exist — run npm run build first.");
  process.exit(1);
}

const rawBase = process.env.SITE_BASE ?? "/";
const base = rawBase.replace(/\/?$/, "/");

const files = readdirSync(dist, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith(".html"));

const bad = new Set();

for (const f of files) {
  const html = readFileSync(path.join(dist, f), "utf8");
  const dir = path.posix.join(base, path.dirname(f).replace(/^\.$/, ""), "/");

  for (const [, u] of html.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) {
    if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/.test(u)) continue;
    const resolved = u.startsWith("/") ? u : path.posix.join(dir, u);
    if (!resolved.startsWith(base)) {
      bad.add(`${f} -> ${u} (outside base ${base})`);
      continue;
    }
    const rel = resolved.slice(base.length);
    let target = path.join(dist, rel);
    if (existsSync(target) && statSync(target).isDirectory()) {
      target = path.join(target, "index.html");
    }
    if (!existsSync(target)) {
      bad.add(`${f} -> ${u}`);
    }
  }
}

if (bad.size > 0) {
  console.error("Broken internal links found:\n" + [...bad].sort().join("\n"));
  process.exit(1);
}

console.log(`links: ${files.length} HTML pages checked, all internal links resolve (base="${base}")`);
