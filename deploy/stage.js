/**
 * Stages dist/ into deploy/site/ beside deploy/site/_headers for Cloudflare
 * Workers Static Assets (wrangler.jsonc), enforcing fail-closed build and
 * asset-limit invariants before modifying deploy/site/.
 */

import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/** Cloudflare Workers Assets single-file size limit (25 MiB). */
export const MAX_ASSET_BYTES = 25 * 1024 * 1024;

/** Cloudflare Workers Assets file count limit (Free plan ceiling). */
export const MAX_ASSET_FILES = 20_000;

/** Files required in dist/ before staging. */
const REQUIRED_FILES = ["index.html", "404.html", "robots.txt", "sitemap.xml"];

/** Cloudflare control files that must come from deploy/, never from dist/. */
const CLOUDFLARE_FILES = ["_headers", "_redirects", ".assetsignore"];

/**
 * Copies `build` to `site` after validating required files, absence of
 * Cloudflare control files, asset size/count limits, and `headers`.
 *
 * @param {string} build
 * @param {string} site
 * @param {string} headers
 * @param {{ maxAssetBytes?: number, maxAssetFiles?: number }} [limits]
 * @returns {string}
 */
export function stage(
  build,
  site,
  headers,
  { maxAssetBytes = MAX_ASSET_BYTES, maxAssetFiles = MAX_ASSET_FILES } = {},
) {
  if (!statSync(build, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`${build} does not exist or is not a directory: run npm run build`);
  }

  const own = CLOUDFLARE_FILES.filter((file) => existsSync(join(build, file)));
  if (own.length) {
    throw new Error(
      `${build} contains ${own.join(" and ")}, which would override deploy/headers`,
    );
  }

  const missing = REQUIRED_FILES.filter(
    (file) => !statSync(join(build, file), { throwIfNoEntry: false })?.isFile(),
  );
  if (missing.length) {
    throw new Error(`${build} is missing required files: ${missing.join(", ")}`);
  }

  const entries = readdirSync(build, { recursive: true, withFileTypes: true }).filter((entry) =>
    entry.isFile(),
  );

  // Reserve 1 slot for the generated _headers file.
  if (entries.length + 1 > maxAssetFiles) {
    throw new Error(
      `${build} has ${entries.length} files (+ _headers), over Cloudflare's ${maxAssetFiles}-file limit`,
    );
  }

  for (const entry of entries) {
    const fullPath = join(entry.parentPath, entry.name);
    const { size } = statSync(fullPath);
    if (size > maxAssetBytes) {
      const rel = relative(build, fullPath).replaceAll("\\", "/");
      throw new Error(
        `/${rel} is ${size} bytes, over Cloudflare's ${maxAssetBytes}-byte single-file limit`,
      );
    }
  }

  const headerText = readFileSync(headers, "utf8");
  if (!/^\/\*$/mu.test(headerText)) {
    throw new Error(`${headers} has no /* rule`);
  }

  rmSync(site, { force: true, recursive: true });
  cpSync(build, site, { recursive: true });
  writeFileSync(join(site, "_headers"), headerText);

  return site;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const to = stage(
      fileURLToPath(new URL("../dist", import.meta.url)),
      fileURLToPath(new URL("site", import.meta.url)),
      fileURLToPath(new URL("headers", import.meta.url)),
    );
    console.log(`Staged dist/ at ${relative(process.cwd(), to)}/ with _headers`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
