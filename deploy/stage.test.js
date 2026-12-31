import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { afterEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { MAX_ASSET_BYTES, MAX_ASSET_FILES, stage } from "./stage.js";

const HEADERS = fileURLToPath(new URL("headers", import.meta.url));
const created = [];

const makeDir = (files) => {
  const root = mkdtempSync(join(tmpdir(), "docs-stage-"));
  created.push(root);
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), body);
  }
  return root;
};

const listFiles = (root) =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)))
    .sort();

const validBuild = (overrides = {}) =>
  makeDir({
    "404.html": "<!doctype html><title>Not found</title>",
    "_astro/app.abc.js": "console.log('ok');",
    "index.html": "<!doctype html><title>Docs</title>",
    "robots.txt": "User-agent: *\nAllow: /\n",
    "sitemap.xml": "<sitemapindex/>",
    ...overrides,
  });

afterEach(() => {
  for (const dir of created.splice(0)) {
    rmSync(dir, { force: true, recursive: true });
  }
});

describe("deploy/stage.js", () => {
  it("replaces stale site files with the build and writes the Cloudflare headers and redirects", () => {
    const build = validBuild();
    const site = makeDir({ "stale.html": "old" });

    assert.equal(stage(build, site, HEADERS), site);
    assert.deepEqual(listFiles(site), [
      "404.html",
      "_astro/app.abc.js",
      "_headers",
      "_redirects",
      "index.html",
      "robots.txt",
      "sitemap.xml",
    ]);
    assert.equal(readFileSync(join(site, "_headers"), "utf8"), readFileSync(HEADERS, "utf8"));
    assert.equal(
      readFileSync(join(site, "_redirects"), "utf8"),
      readFileSync(new URL("redirects", import.meta.url), "utf8"),
    );
  });

  it("refuses builds containing Cloudflare control files without touching the existing site", () => {
    for (const control of ["_headers", "_redirects", ".assetsignore"]) {
      const site = makeDir({ "index.html": "served" });
      assert.throws(
        () => stage(validBuild({ [control]: "/* /index.html 200" }), site, HEADERS),
        new RegExp(`contains ${control.replace(".", "\\.")}`),
      );
      assert.deepEqual(listFiles(site), ["index.html"]);
    }
  });

  it("refuses builds missing required files or substituting a directory without touching the existing site", () => {
    const build = validBuild();
    rmSync(join(build, "404.html"));
    const site = makeDir({ "index.html": "served" });

    assert.throws(() => stage(build, site, HEADERS), /missing required files: 404\.html/);
    assert.deepEqual(listFiles(site), ["index.html"]);

    // An empty directory named 404.html must also fail closed.
    mkdirSync(join(build, "404.html"));
    assert.throws(() => stage(build, site, HEADERS), /missing required files: 404\.html/);
    assert.deepEqual(listFiles(site), ["index.html"]);
  });

  it("enforces Cloudflare's 25 MiB per-file and 20,000-file limits fail-closed", () => {
    assert.equal(MAX_ASSET_BYTES, 25 * 1024 * 1024);
    assert.equal(MAX_ASSET_FILES, 20_000);

    const site = makeDir({ "index.html": "served" });
    assert.throws(
      () => stage(validBuild({ "large.bin": "x".repeat(200) }), site, HEADERS, { maxAssetBytes: 100 }),
      /\/large\.bin is 200 bytes, over Cloudflare's 100-byte/,
    );
    assert.deepEqual(listFiles(site), ["index.html"]);

    assert.throws(
      () => stage(validBuild(), site, HEADERS, { maxAssetFiles: 6 }),
      /has 5 files \(\+ _headers and _redirects\), over Cloudflare's 6-file limit/,
    );
    assert.deepEqual(listFiles(site), ["index.html"]);
  });
});
