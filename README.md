# escurel-landingpage

The landing page and documentation site for **Escurel** ([https://escurel.io](https://escurel.io)), built with **Astro** and **Starlight** and hosted on **Firebase Hosting**.

## Local development

Requires **Node.js 24+**.

```bash
npm ci
npm run dev
```

## Build & verification

```bash
npm run build         # Builds dist/ (HTML, assets, Pagefind index, sitemap, llms.txt)
npm run check:links   # Verifies every internal href/src in dist/ resolves
npm run check:seo     # Verifies titles, descriptions, canonicals, OG tags, JSON-LD, h1, sitemap, robots, llms.txt
npm run check         # Runs build + check:links + check:seo
npm run preview       # Serves dist/ locally
```

Override the base path for staging builds with `SITE_BASE`:

```bash
SITE_BASE=/preview npm run build
SITE_BASE=/preview npm run check:links
```

## Firebase Hosting setup

The site deploys to Firebase Hosting project `escurel-landingpage` (see `.firebaserc` and `firebase.json`):

1. Create the `escurel-landingpage` project in the Firebase Console and connect the custom domain `escurel.io`.
2. Generate a service account key with Firebase Hosting Admin permissions and store it as the `FIREBASE_SERVICE_ACCOUNT` GitHub repository secret.
3. Pushes to `main` deploy to the live channel via `.github/workflows/firebase-hosting-merge.yml`; pull requests deploy previews via `.github/workflows/firebase-hosting-pull-request.yml`.

## Generated LLM files

- `/llms.txt` — concise sidebar-ordered docs index (`src/pages/llms.txt.ts`)
- `/llms-full.txt` — full documentation concatenated as Markdown (`src/pages/llms-full.txt.ts`)

## License

Website source code is licensed under the [MIT License](./LICENSE). Escurel itself is licensed under [BSL-1.1](https://github.com/DataZooDE/escurel/blob/main/LICENSE).
