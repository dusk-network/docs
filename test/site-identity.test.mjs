import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";

const dist = new URL("../dist/", import.meta.url);
const readBuilt = (path, encoding = "utf8") => readFile(new URL(path, dist), encoding);

const homepage = await readBuilt("index.html");
const innerPage = await readBuilt("use/wallets/index.html");

// Every built documentation page, by path. Redirect stubs have no layout, so they are left out.
const pages = new Map();
for (const file of await readdir(dist, { recursive: true })) {
  if (!file.endsWith(".html")) continue;
  const path = file.replaceAll("\\", "/");
  const html = await readBuilt(path);
  if (!/<meta http-equiv="refresh"/.test(html)) pages.set(path, html);
}

const titles = (html) => [...html.matchAll(/<title>(.*?)<\/title>/g)].map(([, title]) => title);
const metaContents = (html, key) =>
  [...html.matchAll(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`, "g"))].map(
    ([, content]) => content,
  );
const jsonLd = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, json]) =>
    JSON.parse(json),
  );
const jsonLdTypes = (html) =>
  jsonLd(html)
    .flat()
    .flatMap((entry) => entry["@graph"] ?? [entry])
    .flatMap((node) => node["@type"]);

test("the checks below cover the built documentation pages", () => {
  assert.ok(pages.size > 50, `found only ${pages.size} pages`);
  assert.ok(pages.has("index.html"));
  assert.ok(pages.has("use/wallets/index.html"));
});

test("page titles and Open Graph metadata name the site Dusk Docs", () => {
  assert.deepEqual(titles(homepage), ["Dusk Docs | Use, Build and Operate on Dusk"]);
  assert.deepEqual(titles(innerPage), ["Wallets | Dusk Docs"]);

  for (const [path, html] of pages) {
    assert.deepEqual(metaContents(html, "og:site_name"), ["Dusk Docs"], path);
  }
});

test("only the homepage describes the WebSite", () => {
  assert.deepEqual(jsonLd(homepage), [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": "https://docs.dusk.network/#website",
      name: "Dusk Docs",
      alternateName: ["Dusk Documentation", "docs.dusk.network"],
      url: "https://docs.dusk.network/",
      inLanguage: "en",
      publisher: { "@id": "https://dusk.network/#organization" },
    },
  ]);

  for (const [path, html] of pages) {
    if (path === "index.html") continue;
    assert.ok(!jsonLdTypes(html).includes("WebSite"), `${path} also describes the WebSite`);
  }
});

test("the header still reads DOCS next to the light and dark logos", () => {
  for (const html of [homepage, innerPage]) {
    const siteTitles = html.match(/<a href="\/" class="site-title[\s\S]*?<\/a>/g);
    assert.equal(siteTitles?.length, 1);

    const [siteTitle] = siteTitles;
    assert.equal(siteTitle.replace(/<[^>]+>/g, "").trim(), "DOCS");
    assert.match(siteTitle, /<img class="light:sl-hidden print:hidden[^>]*logo-dark\./);
    assert.match(siteTitle, /<img class="dark:sl-hidden print:block[^>]*logo-light\./);
    assert.match(siteTitle, /<span[^>]* translate="no">/);
  }
});

test("social image descriptions match the text in the images", () => {
  for (const [path, html] of pages) {
    for (const key of ["og:image:alt", "twitter:image:alt"]) {
      assert.deepEqual(
        metaContents(html, key),
        ["Dusk - Regulated markets, settled in seconds"],
        path,
      );
    }
  }
});

test("every page links each icon once", () => {
  for (const [path, html] of pages) {
    const icons = html
      .match(/<link [^>]*rel="[^"]*icon"[^>]*>/g)
      .map((tag) =>
        Object.fromEntries(
          [...tag.matchAll(/([a-z]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]),
        ),
      );

    assert.deepEqual(
      icons,
      [
        { rel: "icon", type: "image/png", sizes: "48x48", href: "/favicon.png" },
        { rel: "icon", type: "image/svg+xml", sizes: "any", href: "/favicon.svg" },
        { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
        { rel: "shortcut icon", href: "/favicon.ico", type: "image/x-icon" },
      ],
      path,
    );
  }
});

// The icon must stay readable on any search-result background: a dark mark on its own light disc.
async function assertDarkMarkOnLightDisc(image, size) {
  const { data, info } = await sharp(image)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [size, size]);

  let mark = 0;
  let disc = 0;
  for (let index = 0; index < data.length; index += 4) {
    const [red, green, blue, alpha] = data.subarray(index, index + 4);
    if (alpha < 240) continue;
    const brightness = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    if (brightness < 40) mark += 1;
    if (brightness > 200) disc += 1;
  }

  const area = size * size;
  assert.ok(mark > area * 0.15, `${size}px icon has a dark mark (${mark}/${area})`);
  assert.ok(disc > area * 0.2, `${size}px icon has a light disc (${disc}/${area})`);
}

test("the icons show a dark mark on a light disc", async () => {
  await assertDarkMarkOnLightDisc(await readBuilt("favicon.png", null), 48);
  await assertDarkMarkOnLightDisc(await readBuilt("apple-touch-icon.png", null), 180);

  const svg = await readBuilt("favicon.svg");
  assert.match(svg, /fill="#101010"/);
  assert.match(svg, /fill="#E2DFE9"/);
  assert.doesNotMatch(svg, /mix-blend-mode|prefers-color-scheme/);
});

test("every favicon.ico frame shows the same icon", async () => {
  const ico = await readBuilt("favicon.ico", null);
  assert.deepEqual([...ico.subarray(0, 4)], [0, 0, 1, 0]);

  const frames = Array.from({ length: ico.readUInt16LE(4) }, (_, index) => {
    const entry = 6 + index * 16;
    const offset = ico.readUInt32LE(entry + 12);
    return { size: ico[entry], png: ico.subarray(offset, offset + ico.readUInt32LE(entry + 8)) };
  });
  assert.deepEqual(
    frames.map(({ size }) => size),
    [16, 32, 48],
  );
  for (const { size, png } of frames) await assertDarkMarkOnLightDisc(png, size);
});
