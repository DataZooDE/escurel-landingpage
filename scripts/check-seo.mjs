// Automated SEO, discoverability, metadata, Firebase header, and content-hygiene checks.
// Implements all 10 gate rules from landingpage-design-spec.md.
// Usage: npm run build && node scripts/check-seo.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const SITE_ORIGIN = "https://escurel.io";

if (!existsSync(dist)) {
  console.error("check-seo: dist/ does not exist — run npm run build first.");
  process.exit(1);
}

const errors = [];

// Rule 9: Forbidden-term check (constructed dynamically so source never embeds the term).
const forbiddenWord = String.fromCharCode(122, 111, 105);
const forbiddenRe = new RegExp(forbiddenWord, "i");
const ignoredDirs = new Set([".git", "node_modules", ".astro", "dist", ".firebase"]);
const textExt = new Set([
  ".md", ".mdx", ".astro", ".ts", ".js", ".mjs", ".cjs",
  ".json", ".css", ".html", ".xml", ".txt", ".svg", ".yml", ".yaml",
]);

function scanDir(dir, skipIgnored) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (skipIgnored && ignoredDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(full, skipIgnored);
    } else if (entry.isFile()) {
      if (entry.name === "package-lock.json") continue;
      if (!textExt.has(path.extname(entry.name).toLowerCase()) && entry.name !== "LICENSE") continue;
      const content = readFileSync(full, "utf8");
      if (forbiddenRe.test(content)) {
        errors.push(`forbidden term found in ${path.relative(root, full)}`);
      }
    }
  }
}

scanDir(root, true);
scanDir(dist, false);

// Rule 8: Required discoverability & brand artifacts in dist/.
const requiredArtifacts = [
  "sitemap-index.xml",
  "robots.txt",
  "llms.txt",
  "llms-full.txt",
  "favicon.svg",
  "og-image.png",
];
for (const rel of requiredArtifacts) {
  const full = path.join(dist, rel);
  if (!existsSync(full) || statSync(full).size === 0) {
    errors.push(`missing or empty required artifact: dist/${rel}`);
  }
}

const robotsPath = path.join(dist, "robots.txt");
if (existsSync(robotsPath)) {
  const robots = readFileSync(robotsPath, "utf8");
  if (!robots.includes("https://escurel.io/sitemap-index.xml")) {
    errors.push("dist/robots.txt must reference https://escurel.io/sitemap-index.xml");
  }
}

// Rule 10: Firebase Hosting header & routing checks.
const firebasePath = path.join(root, "firebase.json");
if (!existsSync(firebasePath)) {
  errors.push("missing firebase.json");
} else {
  const fb = JSON.parse(readFileSync(firebasePath, "utf8"));
  const hosting = fb.hosting;
  if (!hosting || hosting.public !== "dist") errors.push('firebase.json: hosting.public must be "dist"');
  if (!hosting || hosting.trailingSlash !== true) errors.push("firebase.json: hosting.trailingSlash must be true");
  const headers = hosting?.headers ?? [];
  const hasImmutable = headers.some(
    (h) =>
      String(h.source).includes("_astro") &&
      (h.headers ?? []).some((kv) => kv.key.toLowerCase() === "cache-control" && kv.value.includes("immutable"))
  );
  if (!hasImmutable) errors.push("firebase.json: missing immutable Cache-Control header for /_astro/**");
  const hasLlmsPlain = headers.some(
    (h) =>
      String(h.source).includes("llms.txt") &&
      String(h.source).includes("llms-full.txt") &&
      (h.headers ?? []).some(
        (kv) => kv.key.toLowerCase() === "content-type" && kv.value.toLowerCase().includes("text/plain")
      )
  );
  if (!hasLlmsPlain) {
    errors.push("firebase.json: missing Content-Type text/plain; charset=utf-8 header for llms.txt & llms-full.txt");
  }
}

// Rules 2-7: Per-page HTML SEO validation.
const decodeEntities = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));

const getMetaContent = (html, attr, key) => {
  const re1 = new RegExp(`<meta\\b[^>]*\\b${attr}="${key}"[^>]*\\bcontent="([^"]*)"`, "i");
  const re2 = new RegExp(`<meta\\b[^>]*\\bcontent="([^"]*)"[^>]*\\b${attr}="${key}"`, "i");
  const m = html.match(re1) || html.match(re2);
  return m ? decodeEntities(m[1]).trim() : undefined;
};

const routePathFor = (rel) => {
  const posix = rel.split(path.sep).join("/");
  if (posix === "index.html") return "/";
  if (posix.endsWith("/index.html")) return `/${posix.slice(0, -"index.html".length)}`;
  return `/${posix}`;
};

const htmlFiles = readdirSync(dist, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith(".html"))
  .sort();

const titles = new Map();
const descriptions = new Map();
let checkedPages = 0;

for (const rel of htmlFiles) {
  const html = readFileSync(path.join(dist, rel), "utf8");
  const routePath = routePathFor(rel);
  const is404 = rel === "404.html" || rel.endsWith("/404/index.html");
  const isLegal = routePath === "/imprint/" || routePath === "/privacy/";
  const isHome = routePath === "/";
  const isFaq = routePath === "/reference/faq/";

  // Rule 7: Single <h1>
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) {
    errors.push(`${rel}: expected exactly 1 <h1>, found ${h1Count}`);
  }

  // Rule 2: Unique <title> (20-70 chars on non-404 pages)
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]).trim() : "";
  if (!title) {
    errors.push(`${rel}: missing or empty <title>`);
  } else if (!is404) {
    if (title.length < 20 || title.length > 70) {
      errors.push(`${rel}: <title> length ${title.length} outside 20-70 chars ("${title}")`);
    }
    if (titles.has(title)) {
      errors.push(`${rel}: duplicate <title> "${title}" (also on ${titles.get(title)})`);
    } else {
      titles.set(title, rel);
    }
  }

  if (is404) continue;
  checkedPages++;

  // Rule 3: Meta description (120-155 chars & unique for indexable pages)
  const description = getMetaContent(html, "name", "description");
  if (!description) {
    errors.push(`${rel}: missing <meta name="description">`);
  } else if (!isLegal) {
    if (description.length < 120 || description.length > 155) {
      errors.push(`${rel}: description length ${description.length} outside 120-155 chars ("${description}")`);
    }
    if (descriptions.has(description)) {
      errors.push(`${rel}: duplicate meta description (also on ${descriptions.get(description)})`);
    } else {
      descriptions.set(description, rel);
    }
  }

  // Rule 4: Canonical URL matching built route path with trailing slash
  const expectedCanonical = `${SITE_ORIGIN}${routePath}`;
  const canonicalMatch =
    html.match(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]*)"/i) ||
    html.match(/<link\b[^>]*\bhref="([^"]*)"[^>]*\brel="canonical"/i);
  const canonical = canonicalMatch ? canonicalMatch[1].trim() : "";
  if (canonical !== expectedCanonical) {
    errors.push(`${rel}: canonical "${canonical}" !== expected "${expectedCanonical}"`);
  }

  // Rule 5: Open Graph & Twitter Cards
  for (const prop of ["og:title", "og:description", "og:url", "og:image"]) {
    const val = getMetaContent(html, "property", prop);
    if (!val) errors.push(`${rel}: missing <meta property="${prop}">`);
  }
  const ogImage = getMetaContent(html, "property", "og:image");
  if (ogImage && ogImage !== `${SITE_ORIGIN}/og-image.png`) {
    errors.push(`${rel}: og:image "${ogImage}" !== "${SITE_ORIGIN}/og-image.png"`);
  }
  const twitterCard = getMetaContent(html, "name", "twitter:card");
  if (twitterCard !== "summary_large_image") {
    errors.push(`${rel}: twitter:card "${twitterCard}" !== "summary_large_image"`);
  }

  // Rule 6: Valid JSON-LD on indexable pages
  if (!isLegal) {
    const ldScripts = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    if (ldScripts.length === 0) {
      errors.push(`${rel}: missing JSON-LD <script type="application/ld+json">`);
    } else {
      const types = new Set();
      for (const [, raw] of ldScripts) {
        try {
          const parsed = JSON.parse(raw);
          const nodes = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
          for (const node of nodes) {
            const t = node["@type"];
            if (Array.isArray(t)) t.forEach((x) => types.add(x));
            else if (t) types.add(t);
          }
        } catch (err) {
          errors.push(`${rel}: invalid JSON-LD (${err.message})`);
        }
      }
      if (isHome && !types.has("SoftwareApplication")) {
        errors.push(`${rel}: home JSON-LD missing SoftwareApplication`);
      } else if (isFaq && !types.has("FAQPage")) {
        errors.push(`${rel}: FAQ JSON-LD missing FAQPage`);
      } else if (!isHome && !isFaq && !types.has("TechArticle")) {
        errors.push(`${rel}: docs JSON-LD missing TechArticle`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error("SEO checks failed:\n- " + errors.join("\n- "));
  process.exit(1);
}

console.log(`seo: ${checkedPages} pages checked (+ artifacts, headers & content hygiene), all checks passed`);
