import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const dist = new URL("../dist/", import.meta.url);
const readBuilt = (path) => readFile(new URL(path, dist), "utf8");
const oldPage = "learn/verify-team-account/index.html";

const builtTextFiles = async () =>
  (await readdir(dist, { recursive: true }))
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => /\.(html|xml|txt)$/.test(path));

test("the old Verify Team Account URL redirects to Stay safe", async () => {
  const redirectPage = await readBuilt(oldPage);

  assert.match(
    redirectPage,
    /<meta http-equiv="refresh" content="0;url=\/learn\/stay-safe\/">/,
  );
  assert.match(redirectPage, /<meta name="robots" content="noindex">/);
  assert.match(
    redirectPage,
    /<link rel="canonical" href="https:\/\/docs\.dusk\.network\/learn\/stay-safe\/">/,
  );
});

test("Stay safe takes the old page's place in the sidebar and sitemap", async () => {
  const page = await readBuilt("learn/stay-safe/index.html");
  const sitemap = await readBuilt("sitemap-0.xml");

  assert.match(page, /<title>Stay safe \| DOCS<\/title>/);
  assert.match(
    page,
    /Trust and Community[\s\S]*?<a href="\/learn\/stay-safe" aria-current="page"[^>]*>\s*<span[^>]*>Stay Safe<\/span>[\s\S]*?<a href="\/learn\/community"/,
  );
  assert.match(sitemap, /<loc>https:\/\/docs\.dusk\.network\/learn\/stay-safe\/<\/loc>/);
});

test("only the redirect still mentions the old Verify Team Account URL", async () => {
  for (const path of await builtTextFiles()) {
    if (path === oldPage) continue;

    assert.doesNotMatch(
      await readBuilt(path),
      /verify-team-account/,
      `${path} still refers to the old page`,
    );
  }
});

test("no built page ships the client-side account checker", async () => {
  for (const path of await builtTextFiles()) {
    assert.doesNotMatch(
      await readBuilt(path),
      /<verify-account\b/,
      `${path} still ships the account checker`,
    );
  }
});

test("Stay safe warns about the scams that use Dusk's name", async () => {
  const page = await readBuilt("learn/stay-safe/index.html");
  const section = page.match(
    /<h2 id="known-scams">[\s\S]*?(?=<h2 id="how-to-spot-impersonation">)/,
  )?.[0];

  assert.ok(section, "the Known scams section must come before How to spot impersonation");

  const text = section.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

  assert.match(
    text,
    /There is no Dusk airdrop, no early-supporter rewards program, and no token claim page\. Any site that offers one is a scam/,
  );
  assert.match(text, /Dusk has no official Medium account or publication\./);
  assert.match(text, /The only official Discord invite is discord\.gg\/dusk-official\./);
  assert.match(section, /<a href="https:\/\/dusk\.network\/links\/"/);
  assert.match(section, /<a href="#official-channels"/);
});

test("every Discord invite in the docs is the official one", async () => {
  const invite = /discord(?:app)?\.(?:gg|com\/invite)\/([\w-]+)/gi;
  const codes = new Set();

  for (const path of await builtTextFiles()) {
    for (const [, code] of (await readBuilt(path)).matchAll(invite)) codes.add(code);
  }

  assert.deepEqual([...codes], ["dusk-official"]);
});
