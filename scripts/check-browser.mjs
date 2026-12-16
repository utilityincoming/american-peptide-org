import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const origin = "https://americanpeptide.org";
const sitemap = readFileSync("out/sitemap.xml", "utf8");
const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => url);
assert.ok(urls.length, "Build the site before checking the browser layout");

const executablePath = process.env.CHROME_PATH ||
  ["/usr/bin/google-chrome", "/usr/bin/chromium"].find(path => existsSync(path));
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });

  // Resolve clean URLs against the local export. Keep analytics and external requests offline.
  await page.route("**/*", route => {
    const { origin: host, pathname } = new URL(route.request().url());
    if (host !== origin) return route.abort();
    if (pathname.startsWith("/_vercel/")) {
      return route.fulfill({ contentType: "application/javascript", body: "" });
    }
    const file = "out" + (pathname === "/" ? "/index" : pathname);
    const path = existsSync(file + ".html") ? file + ".html" : file;
    if (!existsSync(path)) {
      errors.push(`Missing asset ${pathname}`);
      return route.abort();
    }
    return route.fulfill({ path });
  });

  for (const url of [...urls, origin + "/404"]) {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await page.addScriptTag({ path: fileURLToPath(import.meta.resolve("axe-core/axe.min.js")) });
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      await page.emulateMedia({ colorScheme: width === 1440 ? "dark" : "light" });
      const issues = await page.evaluate(() => {
        const problems = [];
        if (document.documentElement.scrollWidth > innerWidth) problems.push("horizontal overflow");
        for (const el of document.querySelectorAll("a, button, input, select, summary, textarea")) {
          if (!el.offsetWidth || (el.offsetWidth >= 44 && el.offsetHeight >= 44)) continue;
          // Inline links surrounded by prose follow the text line height.
          if (el.matches("a") && el.parentElement.textContent.replace(el.textContent, "").trim()
            && !el.closest("nav, header, footer")) continue;
          problems.push(`Small target: ${el.outerHTML.slice(0, 110)}`);
        }
        return problems;
      });
      assert.deepEqual(issues, [], `${url} at ${width}px: ${issues.join(", ")}`);
      if (width !== 375 && width !== 1440) continue;
      const violations = await page.evaluate(async () => {
        const result = await window.axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        });
        return result.violations.map(v => `${v.id} on ${v.nodes[0].target}`);
      });
      assert.deepEqual(violations, [], `${url} at ${width}px: ${violations.join(", ")}`);
    }
    // Enlarge text independently of viewport width and expose all collapsed content.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
      document.querySelectorAll("details").forEach(el => { el.open = true; });
    });
    for (const width of [320, 375, 768]) {
      await page.setViewportSize({ width, height: 850 });
      const overflow = await page.evaluate(() => {
        const regions = document.querySelectorAll("html, .wrap, .nav a, .footer h2, .footer-meta p");
        return Array.from(regions).filter(el => el.scrollWidth > el.clientWidth + 1)
          .map(el => el.className || el.tagName);
      });
      assert.deepEqual(overflow, [], `${url} at ${width}px with enlarged text: ${overflow}`);
    }
  }

  await page.getByRole("link", { name: "American Peptide home", exact: true }).click();
  await page.waitForURL(origin + "/", { timeout: 5000 });
  await page.locator(".hero h1").waitFor({ timeout: 5000 });

  // Reproduce the narrow-screen fallback font swap without a timing threshold.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ colorScheme: "light" });
  const fonts = Promise.withResolvers();
  await page.route("**/*.woff2", async route => {
    await fonts.promise;
    await route.fallback();
  });
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  const title = page.locator(".hero h1");
  const fallbackHeight = await title.evaluate(el => el.offsetHeight);
  fonts.resolve();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await title.evaluate(el => el.offsetHeight), fallbackHeight, "Mobile headline shifted");
  await page.keyboard.press("Tab");
  assert.ok(await page.locator(".skip-link:focus").count(), "Skip link should receive first focus");
  await page.keyboard.press("Enter");
  await page.locator("main:focus").waitFor({ timeout: 3000 });

  await page.goto(origin + "/data");
  const comparison = page.getByRole("region", { name: "Snapshot comparison" });
  assert.ok(await comparison.evaluate(el => el.scrollWidth <= el.clientWidth),
    "Snapshot downloads should fit at 375px");
  const summary = page.locator("summary").first();
  await summary.focus();
  await page.keyboard.press("Enter");
  assert.ok(await page.locator("details[open]").count(), "Field schema should open from the keyboard");
  await page.keyboard.press("Space");
  assert.equal(await page.locator("details[open]").count(), 0);

  await page.setViewportSize({ width: 768, height: 850 });
  await page.goto(origin + "/methods/blend");
  await page.locator('.toc a[href="#edge-cases"]').click();
  await page.waitForURL("**/methods/blend#edge-cases");
  const heading = await page.locator(":target").boundingBox();
  const header = await page.locator(".top").boundingBox();
  assert.ok(heading.y >= header.y + header.height && heading.y < 850, "Section heading must be visible");

  await page.goto(origin + "/open-source");
  const forms = page.locator("main form");
  assert.ok(await forms.count(), "Expected interactive examples");
  for (const form of await forms.all()) {
    await form.getByRole("button").click();
    await form.locator('[role="status"] pre').waitFor({ timeout: 5000 });
  }

  await page.goto(origin + "/standards/evidence-tier/validate?version=0.1.1");
  await page.getByLabel("Schema release").selectOption("0.1.1");
  const input = page.locator("#claim-json");
  const validate = page.getByRole("button", { name: "Validate JSON" });
  const status = page.locator('form [role="status"]');
  await input.fill("{");
  await validate.click();
  await status.filter({ hasText: "Invalid JSON" }).waitFor({ timeout: 5000 });
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  await input.fill("{}");
  await validate.click();
  await status.filter({ hasText: "Invalid under JSON Schema" }).waitFor({ timeout: 5000 });
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  await input.fill(readFileSync("out/standards/evidence-tier/0.1.1/examples/vendor-price.json", "utf8"));
  await validate.click();
  await status.filter({ hasText: /^Valid under JSON Schema/ }).waitFor({ timeout: 5000 });

  assert.equal(await input.getAttribute("aria-invalid"), "false");

  // The footer and the active tool must reference the same exported selection.
  async function checkSelection(tool, params) {
    const versions = Object.values(params).join(" and ");
    const rendered = `${origin}/standards/evidence-tier/${tool}?${new URLSearchParams(params)}`;
    await page.locator(".footer-citation span").filter({ hasText: `Schema ${versions} ·` })
      .waitFor({ timeout: 5000 });
    const files = {};
    for (const ext of ["bib", "json"]) {
      const selector = `a[href^="/cite/records/"][href$=".${ext}"]`;
      const href = await page.locator("main " + selector).getAttribute("href");
      assert.equal(await page.locator("footer " + selector).getAttribute("href"), href);
      files[ext] = readFileSync("out" + href, "utf8");
    }
    assert.ok(files.bib.includes(`version = {${versions}}`));
    const metadata = JSON.parse(files.json);
    assert.equal(metadata.version, versions);
    assert.ok(metadata.alternateIdentifiers.some(item => item.alternateIdentifier === rendered));
  }

  const release = page.getByLabel("Schema release");
  const original = await input.inputValue();
  await release.selectOption("0.1.0");
  assert.equal(new URL(page.url()).search, "?version=0.1.0");
  await checkSelection("validate", { version: "0.1.0" });
  assert.equal(await status.textContent(), "");
  await validate.click();
  await status.filter({ hasText: /under JSON Schema 0\.1\.0/ }).waitFor({ timeout: 5000 });
  await page.goBack();
  await checkSelection("validate", { version: "0.1.1" });
  assert.equal(await release.inputValue(), "0.1.1");
  assert.equal(await input.inputValue(), original);
  assert.equal(await status.textContent(), "");
  await page.goForward();
  await page.reload();
  await checkSelection("validate", { version: "0.1.0" });
  assert.equal(await release.inputValue(), "0.1.0");

  await page.goto(origin + "/standards/evidence-tier/compare?from=0.1.1&to=0.1.0");
  await checkSelection("compare", { from: "0.1.1", to: "0.1.0" });
  const left = page.getByLabel("Left release");
  await left.selectOption("0.1.0");
  await checkSelection("compare", { from: "0.1.0", to: "0.1.0" });
  await page.getByLabel("Right release").selectOption("0.1.1");
  await checkSelection("compare", { from: "0.1.0", to: "0.1.1" });
  await page.goBack();
  await checkSelection("compare", { from: "0.1.0", to: "0.1.0" });
  assert.deepEqual(errors, []);
  console.log(`Checked ${urls.length} pages and the 404 at four widths and 200% text size, light and dark axe scans, font swap, skip navigation, calculators, schema history and citation downloads`);
} finally {
  await browser.close();
}
