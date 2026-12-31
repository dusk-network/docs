import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadConfigFromFile } from "vite";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const page = (route) => read("dist" + route.replace(/\/$/, "") + "/index.html");
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

// Use Vite's runner to load Starlight and the sidebar just as Astro does.
const { config } = await loadConfigFromFile(
  { command: "build", mode: "production" },
  "astro.config.js",
  process.cwd(),
  "error",
  undefined,
  "runner",
);

test("each Astro redirect points directly to a canonical page and a valid fragment", () => {
  for (const [source, target] of Object.entries(config.redirects)) {
    const redirect = page(source);
    assert.ok(redirect.includes('http-equiv="refresh" content="0;url=' + target + '"'), source);
    assert.ok(redirect.includes('name="robots" content="noindex"'), source);
    assert.ok(redirect.includes('rel="canonical" href="' + config.site + target + '"'), source);

    const [path, fragment] = target.split("#");
    const html = page(path);
    assert.doesNotMatch(html, /http-equiv="refresh"/i, source);
    assert.ok(html.includes('rel="canonical" href="' + config.site + path + '"'), target);
    if (fragment) assert.ok(html.includes(' id="' + fragment + '"'), target);
  }
});

test("permanent Cloudflare redirects match the static fallback for both URL forms", () => {
  const expected = {
    "/learn/introduction": "/learn/overview/",
    "/learn/economic-information/tokenomics": "/learn/tokenomics/",
    "/learn/digital-assets/mica": "/learn/deep-dive/assets-and-regulations/#mica-eu",
    "/developer/smart-contract/core-concepts": "/developer/duskvm/overview/",
  };
  for (const prefix of ["/itn", "/nocturne"]) {
    expected[prefix + "/fast-sync"] = "/operator/guides/fast-sync/";
    expected[prefix + "/node-running-guide"] = "/operator/provisioner/";
    expected[prefix + "/upgrade-node"] = "/operator/guides/upgrade-node/";
  }

  const rules = read("deploy/redirects").trim().split(/\r?\n/);
  const expectedRules = [];
  for (const [source, target] of Object.entries(expected)) {
    assert.equal(config.redirects[source], target, source);
    expectedRules.push(source + " " + target + " 301", source + "/ " + target + " 301");
  }
  assert.deepEqual([...rules].sort(), [...expectedRules].sort());
});

test("the DuskEVM reference separates testnet settings from planned mainnet", () => {
  const html = page("/developer/duskevm/reference/");
  const rows = [...html.matchAll(/<tr>(.*?)<\/tr>/gs)].map(([, row]) =>
    [...row.matchAll(/<t[hd]>(.*?)<\/t[hd]>/gs)].map(([, cell]) => text(cell)),
  );
  const mainnet = rows[0].findIndex((label) => /mainnet.*planned/i.test(label));
  assert.ok(mainnet > 1);
  assert.match(rows[0][1], /testnet/i);
  for (const [field, testValue, plannedValue] of [
    ["Chain ID", "745", "744"],
    ["HTTPS RPC", "https://rpc.testnet.evm.dusk.network", "https://rpc.evm.dusk.network"],
    ["WSS RPC", "wss://wss.testnet.evm.dusk.network", "wss://wss.evm.dusk.network"],
    ["Explorer", "https://explorer.testnet.evm.dusk.network", "https://explorer.evm.dusk.network"],
  ]) {
    const row = rows.find(([name]) => name === field);
    assert.equal(row[1], testValue);
    assert.equal(row[mainnet], plannedValue);
  }
  assert.match(text(html), /DuskEVM Mainnet[^.]*744[^.]*not live/i);
  assert.doesNotMatch(text(html), /mainnet returns/i);
});

test("ecosystem listings distinguish testnet use from announced integration work", () => {
  const ecosystem = text(page("/learn/ecosystem/"));
  assert.match(ecosystem, /Pieswap[^.]*DuskEVM Testnet/i);
  assert.match(ecosystem, /Chainlink[^.]*announced integration work involving Chainlink technology/i);
});

test("whitepaper links use the current 2024 revision", () => {
  for (const route of ["deep-dive/duskds-tx-models", "core-components", "overview", "cryptography"]) {
    const html = page("/learn/" + route);
    assert.ok(html.includes('href="https://dusk.network/media/Dusk_Whitepaper_2024_ad30509752.pdf"'), route);
    assert.doesNotMatch(html, /4db72f92a1/, route);
  }
});

test("each official wallet listing identifies its publisher", () => {
  const items = [...page("/use/wallets/").matchAll(/<li>(.*?)<\/li>/gs)].map(([, item]) => item);
  const listing = (url) => {
    const item = items.find((item) => item.includes('href="' + url + '"'));
    assert.ok(item, url);
    return text(item);
  };
  const id = "gcbboponngpmioapekmkajmffefaacld";
  const chrome = listing("https://chromewebstore.google.com/detail/dusk-wallet/" + id);
  assert.match(chrome, /Dusk Network B\.V\./);
  assert.ok(chrome.includes(id));
  const firefox = listing("https://addons.mozilla.org/en-US/firefox/addon/dusk-wallet/");
  assert.match(firefox, /Hein Dauven.*Experimental/);
});

test("evergreen guides use current Citadel naming and onchain spelling", () => {
  for (const route of [
    "developer/digital-identity/protocol", "developer/duskevm/quickstart", "developer/duskevm/reference",
    "developer/duskvm/quickstart", "developer/duskvm/reference", "developer/integrations/exchanges",
    "learn/core-components", "learn/core-values", "learn/cryptography", "learn/deep-dive/duskds-tx-models",
    "learn/ecosystem", "learn/glossary", "learn/guides/duskevm-bridge", "learn/guides/staking-basics",
    "learn/hyperstaking", "learn/overview", "learn/privacy-on-dusk", "learn/tokenization-comparison",
    "learn/tokenomics", "operator/networks", "use/wallets",
  ]) {
    const [, main] = page("/" + route).match(/<main\b[^>]*>(.*?)<\/main>/s);
    const prose = main.replace(/<(pre|code|blockquote)\b[^>]*>.*?<\/\1>/gs, "");
    assert.doesNotMatch(text(prose), /\b(?:Citadel 2|on-chain)\b/i, route);
  }
});
