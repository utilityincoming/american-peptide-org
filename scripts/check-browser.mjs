import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const origin = "https://americanpeptide.org";
const sitemap = readFileSync("out/sitemap.xml", "utf8");
const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => url);
// The v0.1 page repeats the canonical 0.1.1 text, so it is public but not in the sitemap.
urls.push(origin + "/standards/evidence-tier/v0.1");
assert.ok(urls.length > 1, "Build the site before checking the browser layout");

const executablePath = process.env.CHROME_PATH ||
  ["/usr/bin/google-chrome", "/usr/bin/chromium"].find(path => existsSync(path));
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(page.url() + " " + error.message));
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

  // The enlarged-text pass left the navigation disclosure open over the 404.
  const menu = page.locator(".nav summary");
  await menu.focus();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".nav details[open]").count(), 0);
  assert.ok(await menu.evaluate(el => el === document.activeElement));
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

  await menu.click();
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Data" }).click();
  await page.waitForURL(origin + "/data");
  await page.locator('.nav a[aria-current="page"][href="/data"]').first().waitFor({ state: "attached" });
  assert.equal(await page.locator(".nav details[open]").count(), 0);
  const comparison = page.getByRole("region", { name: "Snapshot comparison" });
  assert.ok(await comparison.evaluate(el => el.scrollWidth <= el.clientWidth),
    "Snapshot downloads should fit at 375px");
  const summary = page.locator("main summary").first();
  await summary.focus();
  await page.keyboard.press("Enter");
  assert.ok(await page.locator("details[open]").count(), "Field schema should open from the keyboard");
  await page.keyboard.press("Space");
  assert.equal(await page.locator("details[open]").count(), 0);

  await page.setViewportSize({ width: 768, height: 850 });
  await page.goto(origin);
  await page.locator('main a[href="/methods/reconstitution"]').click();
  await page.waitForURL(origin + "/methods/reconstitution");
  assert.equal(await page.locator("main h1").innerText(), "Peptide reconstitution calculator method");
  const calculator = page.getByRole("link", { name: "Open calculator on AmericanPeptide.com" });
  assert.equal(await calculator.getAttribute("href"), "https://americanpeptide.com/tools/reconstitution-calculator");
  await page.getByRole("link", { name: "See the worked example" }).click();
  await page.waitForURL(origin + "/methods/reconstitution#worked-example");
  assert.ok(await page.locator("h2#worked-example:target").isVisible());

  await page.goto(origin + "/methods/blend");
  await page.locator(".toc button[aria-expanded]").click();
  await page.locator('.toc a[href="#edge-cases"]').click();
  await page.waitForURL("**/methods/blend#edge-cases");
  const heading = await page.locator(":target").boundingBox();
  const header = await page.locator(".top").boundingBox();
  assert.ok(heading.y >= header.y + header.height && heading.y < 850, "Section heading must be visible");

  await page.setViewportSize({ width: 1440, height: 850 });
  await page.locator('.toc a[href="#formulas"]').click();
  await page.locator('.toc a[href="#formulas"][aria-current="location"]').waitFor({ timeout: 3000 });
  const contents = await page.locator(".toc").boundingBox();
  assert.ok(contents.y >= header.height && contents.y < 200, "Section links should stay visible beside the article");
  // An alias should share the frozen release, without unrelated query parameters.
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(origin + "/standards/evidence-tier/v0.1?source=example");
  const reader = page.getByRole("navigation", { name: "Sections" });
  const toggle = reader.locator("button[aria-expanded]");
  await toggle.click();
  await page.keyboard.press("Escape");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  assert.ok(await toggle.evaluate(el => el === document.activeElement));
  await toggle.press("Enter");
  const fragment = "#4-freshness-and-revalidation";
  await reader.locator(`a[href="${fragment}"]`).click();
  await reader.locator(`a[href="${fragment}"][aria-current]`).waitFor({ state: "attached", timeout: 3000 });
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  const sectionBox = await page.locator(":target").boundingBox();
  const bar = await reader.boundingBox();
  assert.ok(sectionBox.y >= bar.y + bar.height && sectionBox.y < 850);
  const share = reader.getByRole("button", { name: /Copy section link/ });
  const pinned = origin + "/standards/evidence-tier/0.1.1" + fragment;
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true, value: { writeText: async text => { window.copied = text; } },
  }));
  await share.click();
  await reader.getByText("Link copied", { exact: true }).waitFor({ timeout: 3000 });
  assert.equal(await page.evaluate(() => window.copied), pinned);
  assert.equal((await page.locator(":target").boundingBox()).y, sectionBox.y);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await share.click();
  const manual = reader.getByRole("textbox");
  assert.equal(await manual.inputValue(), pinned);
  assert.ok(await manual.evaluate(el => el.selectionStart === 0 && el.selectionEnd === el.value.length));
  await manual.press("Escape");
  await reader.getByRole("link", { name: "Back to top" }).click();
  await page.waitForURL("**/v0.1?source=example#main");
  assert.equal(await page.evaluate(() => scrollY), 0);
  await page.getByText("Cite this release", { exact: true }).click();
  const releaseCitation = page.locator("main details[open]");
  assert.match(await releaseCitation.getByRole("link", { name: "BibTeX" }).getAttribute("href"), /0\.1\.1.*\.bib$/);

  await page.setViewportSize({ width: 768, height: 850 });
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
  const loadExample = page.getByRole("button", { name: "Load example" });
  const clearExample = page.getByRole("button", { name: "Clear example" });
  const fixture = JSON.parse(readFileSync("out/standards/evidence-tier/0.1.1/examples/vendor-price.json", "utf8"));
  const type = page.getByLabel("Record type");
  for (const kind of ["provenance", "claim"]) {
    await type.selectOption(kind);
    await loadExample.click();
    assert.deepEqual(JSON.parse(await input.inputValue()), kind === "claim" ? fixture : fixture.provenance);
    await validate.click();
    await status.filter({ hasText: /^Valid under JSON Schema/ }).waitFor({ timeout: 5000 });
    await clearExample.click();
    assert.equal(await input.inputValue(), "");
    assert.ok(await validate.isDisabled());
  }
  await input.fill("{");
  assert.equal(await loadExample.count(), 0);
  await validate.click();
  await status.filter({ hasText: "Invalid JSON" }).waitFor({ timeout: 5000 });
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  await input.fill("{}");
  await validate.click();
  await status.filter({ hasText: "Invalid under JSON Schema" }).waitFor({ timeout: 5000 });
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  await page.getByLabel("Open JSON file").setInputFiles("out/standards/evidence-tier/0.1.1/examples/vendor-price.json");
  await page.waitForFunction(() => document.querySelector("#claim-json").value.includes("example.vendor-price"));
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
    for (const ext of ["bib", "ris", "json"]) {
      const selector = `a[href^="/cite/records/"][href$=".${ext}"]`;
      const href = await page.locator("main " + selector).getAttribute("href");
      assert.equal(await page.locator("footer " + selector).getAttribute("href"), href);
      files[ext] = readFileSync("out" + href, "utf8");
    }
    assert.ok(files.ris.includes(`ET  - ${versions}\r\n`));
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

  await page.goto(origin + "/standards/evidence-tier/validate?version=0.2.0");
  await page.getByLabel("Schema release").selectOption("0.2.0");
  await page.getByRole("button", { name: "Load example" }).click();
  await page.getByRole("button", { name: "Validate JSON" }).click();
  await page.locator('form [role="status"]').filter({ hasText: "Valid under JSON Schema 0.2.0" }).waitFor({ timeout: 5000 });
  await page.getByLabel("Record type").selectOption("collection");
  await page.locator("#claim-json").fill("");
  await page.getByRole("button", { name: "Load example" }).click();
  await page.getByRole("button", { name: "Validate JSON" }).click();
  await page.locator('form [role="status"]').filter({ hasText: "Valid under JSON Schema 0.2.0" }).waitFor({ timeout: 5000 });

  await page.goto(origin + "/standards/evidence-tier/compare?from=0.1.1&to=0.1.0");
  await checkSelection("compare", { from: "0.1.1", to: "0.1.0" });
  const left = page.getByLabel("Left release");
  await left.selectOption("0.1.0");
  await checkSelection("compare", { from: "0.1.0", to: "0.1.0" });
  await page.getByLabel("Right release").selectOption("0.1.1");
  await checkSelection("compare", { from: "0.1.0", to: "0.1.1" });
  await page.goBack();
  await checkSelection("compare", { from: "0.1.0", to: "0.1.0" });
  await page.setViewportSize({ width: 375, height: 850 });
  const table = page.locator(".diff-table");
  await page.getByRole("button", { name: /Differences/ }).click();
  await page.getByText("No differences between these releases.").waitFor({ timeout: 3000 });
  await left.selectOption("0.1.1");
  await table.locator("#term-scope[data-status=Removed]").waitFor({ timeout: 3000 });
  await page.getByRole("button", { name: "Swap releases" }).click();
  await table.locator("#term-scope[data-status=Added]").waitFor({ timeout: 3000 });
  await checkSelection("compare", { from: "0.1.0", to: "0.1.1" });
  assert.equal(await table.locator('tbody tr[data-status=""]').count(), 0);
  assert.ok(await table.evaluate(el => el.offsetWidth <= el.parentElement.clientWidth));
  assert.ok(await table.locator('[id="term-estimate_kind.commercial"]').getByText("Same JSON. See the release log.").isVisible());
  const filteredRows = await table.locator("tbody tr").count();
  await page.getByRole("button", { name: /All terms/ }).click();
  const allRows = await table.locator("tbody tr").count();
  assert.ok(allRows > filteredRows);
  assert.equal(await page.getByRole("button", { name: /All terms/ }).textContent(), `All terms (${allRows})`);

  await page.goto(origin + "/cite");
  await page.getByRole("link", { name: "Find a page citation" }).click();
  const search = page.getByRole("searchbox");
  await search.fill("SCHEMA validator");
  const results = page.locator("main li[id]");
  await results.first().waitFor({ timeout: 3000 });
  assert.equal(await results.count(), 3);
  assert.equal(await results.getByRole("link", { name: "RIS" }).count(), 3);
  await search.fill("Schema validator. Evidence Tier Schema 0.1.0");
  assert.equal(await results.count(), 1);
  assert.match(await results.getByRole("link", { name: "Open page" }).getAttribute("href"),
    /^\/standards\/evidence-tier\/validate\?version=/);
  const citation = await results.locator("p").textContent();
  const copy = results.getByRole("button", { name: "Copy citation" });
  // Exercise success and permission denial without touching the system clipboard.
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true, value: { writeText: async value => { window.copied = value; } },
  }));
  await copy.click();
  await results.getByText("Copied", { exact: true }).waitFor({ timeout: 3000 });
  assert.equal(await page.evaluate(() => window.copied), citation);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await copy.click();
  await results.getByText(/Copy command/).waitFor({ timeout: 3000 });
  assert.equal(await page.evaluate(() => window.getSelection().toString()), citation);
  await search.fill("2026-11-18");
  assert.equal(await results.getByRole("link", { name: "Open snapshot" }).count(), 3);
  await search.fill("unmatched citation query");
  assert.equal(await results.count(), 0);
  await page.getByRole("button", { name: "Clear search" }).click();
  assert.ok(await results.count() > 1);

  const historyPath = "/data/compound-history";
  const latest = JSON.parse(readFileSync("out/data/snapshots.json", "utf8")).snapshots.at(-1).date;
  await page.locator(`footer a[href="${historyPath}"]`).click();
  await page.locator(`main a[href="${historyPath}/${latest}"]`).click();
  await page.waitForURL(origin + historyPath + "/" + latest);
  await page.waitForLoadState("networkidle");
  const verifyFile = page.getByLabel("Check a downloaded file");
  const published = `out/data/${latest}/compounds.json`;
  const altered = readFileSync(published);
  altered[0] ^= 1; // Same length, different checksum.
  const requests = [];
  const track = request => requests.push(request.url());
  page.on("request", track);
  await verifyFile.setInputFiles({ name: "altered.json", mimeType: "application/json", buffer: altered });
  await page.locator('main [role="status"][data-state="mismatch"]').waitFor({ timeout: 5000 });
  await verifyFile.setInputFiles(published);
  await page.locator('main [role="status"][data-state="match"]').waitFor({ timeout: 5000 });
  page.off("request", track);
  assert.deepEqual(requests, [], "Checking a file should stay entirely local");

  await page.locator(`main a[href="/changelog#dataset-${latest}"]`).click();
  await page.locator(`#dataset-${latest}:target`).waitFor({ timeout: 5000 });
  await page.waitForLoadState("networkidle");
  const note = await page.locator(":target").boundingBox();
  assert.ok(note.y >= (await page.locator(".top").boundingBox()).height && note.y < 850);
  const sections = page.locator(".toc button[aria-expanded]");
  await sections.focus();
  await page.keyboard.press("Enter");
  await page.locator('.toc a[href="#schema-releases"]').click();
  await page.locator("#schema-releases:target").waitFor({ timeout: 5000 });
  // The search directory should cover every public page without sending queries.
  const trigger = page.getByRole("button", { name: "Search publications" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Find a publication" });
  const query = dialog.getByRole("searchbox");
  await dialog.waitFor({ timeout: 3000 });
  const entries = await dialog.locator("a").evaluateAll(links => links.map(a => a.href));
  assert.deepEqual(entries.filter(href => !href.includes("#")).sort(), [...urls].sort());
  await page.waitForLoadState("networkidle");
  page.on("request", track);
  await dialog.getByRole("button", { name: "Data", exact: true }).click();
  await query.fill(latest);
  const hit = dialog.getByRole("link");
  assert.equal(await hit.count(), 1);
  assert.equal(await hit.getAttribute("href"), historyPath + "/" + latest);
  await query.press("ArrowDown");
  assert.ok(await hit.evaluate(el => el === document.activeElement));
  await hit.press("ArrowUp");
  assert.ok(await query.evaluate(el => el === document.activeElement));
  await query.fill("unmatched publication query");
  await dialog.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await hit.count(), entries.length);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
  await page.keyboard.press("Control+k");
  for (const [terms, expected] of [
    ["peptide reconstitution calculator", "/methods/reconstitution"],
    ["averagine", "/methods/averagine"],
    ["half life calculator", "/methods/pharmacokinetics"],
    ["peptide clinical trials database", "/data/trial-cohort"],
    ["peptide research statistics", "/reports/peptide-research-2026"],
    ["clinical trial evidence", "/standards/evidence-tier/examples"],
  ]) {
    await query.fill(terms);
    assert.equal(await hit.first().getAttribute("href", { timeout: 3000 }), expected, terms);
  }
  await query.fill("comparison schema");
  page.off("request", track);
  assert.deepEqual(requests, []);
  await query.press("Enter");
  await page.waitForURL(origin + "/standards/evidence-tier/compare", { timeout: 5000 });

  // The two queries in this frozen snapshot have one trial in common.
  // A shared record must reopen the exact source row, even after filtering.
  await page.goto(origin + "/data", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Browse records" }).click();
  const preview = page.locator("#records");
  const recordSearch = preview.getByRole("searchbox");
  const details = preview.getByRole("region", { name: "Record details" });
  await preview.getByRole("button", { name: "Next records" }).click();
  await preview.getByText(/^6–10 of /).waitFor({ timeout: 3000 });
  await recordSearch.fill("no such identifier");
  await preview.getByText("No matching records").waitFor({ timeout: 3000 });
  await preview.getByRole("button", { name: "Clear search" }).click();
  await preview.getByRole("combobox", { name: "Snapshot" }).selectOption("2026-12-13");
  await preview.getByRole("button", { name: /^Trials/ }).click();
  await recordSearch.waitFor({ timeout: 5000 });
  await page.waitForLoadState("networkidle");
  page.on("request", track);
  await recordSearch.fill("nct06803888");
  const trials = preview.locator("li a");
  await trials.nth(1).waitFor({ timeout: 3000 });
  assert.equal(await trials.count(), 2);
  const rowHash = "#record-2026-12-13-trials-index-6";
  assert.equal(await trials.nth(1).getAttribute("href"), rowHash);
  await trials.nth(1).click();
  await details.getByText("tirzepatide", { exact: true }).waitFor({ timeout: 3000 });
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async text => { window.copied = text; } },
  }));
  await details.getByRole("button", { name: "Copy record link" }).click();
  await details.getByText("Link copied").waitFor({ timeout: 3000 });
  page.off("request", track);
  // Filtering can bring the lazy footer logo into view.
  assert.deepEqual(requests.filter(url => url !== origin + "/favicon.svg"), []);
  assert.equal(await page.evaluate(() => window.copied), origin + "/data" + rowHash);
  await page.reload({ waitUntil: "networkidle" });
  await details.getByText("tirzepatide", { exact: true }).waitFor({ timeout: 3000 });
  const recordTitle = await details.getByRole("heading").boundingBox();
  assert.ok(recordTitle.y >= (await page.locator(".top").boundingBox()).height && recordTitle.y < 850);
  await details.getByRole("button", { name: "Back to results" }).click();
  await preview.getByRole("combobox", { name: "Snapshot" }).selectOption("2026-11-18");
  await details.getByText("2026-11-18").waitFor({ timeout: 3000 });
  assert.equal(await details.getByText("Snapshot JSON").getAttribute("href"), "/data/2026-11-18/trials-index.json");

  // Valid JSON with an extra space should fail verification. Retry uses the unmodified file.
  const halfLifeFile = "/data/2026-11-18/pk-half-lives.json";
  await page.route(origin + halfLifeFile, route => route.fulfill({
    contentType: "application/json", body: readFileSync("out" + halfLifeFile, "utf8") + " ",
  }), { times: 1 });
  await preview.getByRole("button", { name: /^Half-life inputs/ }).click();
  await preview.getByRole("alert").waitFor({ timeout: 3000 });
  assert.equal(await details.count(), 0);
  await preview.getByRole("button", { name: "Retry" }).click();
  await details.getByText("Erratum E-002").waitFor({ timeout: 3000 });
  await page.goto(origin + "/data#record-2026-11-18-compounds-999999");
  await preview.getByText("This link does not match a published record.").waitFor({ timeout: 3000 });
  await preview.getByRole("button", { name: "Browse all records" }).click();
  await recordSearch.waitFor({ timeout: 3000 });
  await preview.getByRole("link", { name: "Close record browser" }).click();
  await preview.waitFor({ state: "hidden", timeout: 3000 });

  await page.getByRole("link", { name: "Trial cohort", exact: true }).click();
  await page.getByRole("link", { name: "Browse studies" }).click();
  await recordSearch.fill("NCT03951753");
  assert.equal(await trials.count(), 1);
  await trials.first().click();
  await details.getByText("semaglutide, tirzepatide", { exact: true }).waitFor({ timeout: 3000 });
  assert.equal(await details.getByRole("link", { name: "ClinicalTrials.gov", exact: true }).getAttribute("href"),
    "https://clinicaltrials.gov/study/NCT03951753");
  assert.ok(page.url().includes("/data/trial-cohort#record-"));
  await page.reload({ waitUntil: "networkidle" });
  await details.getByText("NCT03951753", { exact: true }).waitFor({ timeout: 3000 });
  assert.equal(await details.getByText("Earlier snapshot").count(), 0);

  await page.goto(origin + "/reports/peptide-research-2026", { waitUntil: "networkidle" });
  const charts = JSON.parse(readFileSync("out/reports/2026-12-31/figures.json", "utf8")).charts;
  for (const chart of charts) {
    const control = page.getByRole("button", { name: chart.label, exact: true });
    await control.click();
    assert.equal(await control.getAttribute("aria-pressed"), "true");
    assert.deepEqual(await page.locator("[data-series] strong").allTextContents(),
      chart.bars.map(bar => String(bar.count)));
    assert.equal(await page.getByText("Download chart (PNG)").getAttribute("href"),
      `/reports/2026-12-31/${chart.key}.png`);
  }

  await page.setViewportSize({ width: 675, height: 975 });
  await page.emulateMedia({ media: "print" });
  for (const path of ["/standards/evidence-tier/compare?from=0.1.1&to=0.1.0", "/data/claims/pk-half-lives"]) {
    await page.goto(origin + path);
    await page.locator(".print-source").getByText(origin + path, { exact: true }).waitFor({ timeout: 3000 });
    assert.ok(!await page.locator(".skip-link").isVisible());
    assert.ok(await page.locator("main table").count());
    assert.ok(await page.locator("main table").evaluateAll(tables =>
      tables.every(table => table.scrollWidth <= table.parentElement.clientWidth + 1)));
  }

  assert.deepEqual(errors, []);
  console.log(`Checked ${urls.length} pages and the 404 at four widths and 200% text size, light and dark axe scans, font swap, skip navigation, calculators, schema history, citation downloads, snapshot verification, release navigation, publication search, print layout, pinned section links and dataset browsing`);
} finally {
  await browser.close();
}
