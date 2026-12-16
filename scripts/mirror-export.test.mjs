import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { mirror, prepare } from "./mirror-export.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "publication-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, "public");
  const output = join(root, "out");
  for (const dir of [source, output]) {
    mkdirSync(join(dir, "data"), { recursive: true });
    writeFileSync(join(dir, "data/source.json"), "{}");
  }
  mkdirSync(join(output, "_next/static"), { recursive: true });
  mkdirSync(join(output, "_next/build-id"));
  writeFileSync(join(output, "_next/static/main.js"), "script");
  writeFileSync(join(output, "index.html"), "page");
  writeFileSync(join(output, "data/__next.txt"), "route");
  return { root, source, output };
}

test("repeated builds preserve authored assets and clear only generated copies", t => {
  const { root, source, output } = fixture(t);
  prepare(root);
  mirror(root);
  assert.ok(existsSync(join(source, "_next/build-id")));
  writeFileSync(join(source, "data/source.json"), "updated");
  writeFileSync(join(source, "notes.html"), "local");
  prepare(root);
  assert.equal(readFileSync(join(source, "data/source.json"), "utf8"), "updated");
  assert.equal(readFileSync(join(source, "notes.html"), "utf8"), "local");
  for (const file of ["_next", "index.html", "data/__next.txt"]) {
    assert.ok(!existsSync(join(source, file)));
  }
  writeFileSync(join(output, "data/source.json"), "updated");
  writeFileSync(join(output, "index.html"), "new page");
  mirror(root);
  assert.equal(readFileSync(join(source, "index.html"), "utf8"), "new page");
});

test("an edited generated copy stops cleanup before any files are removed", t => {
  const { root, source } = fixture(t);
  mirror(root);
  writeFileSync(join(source, "index.html"), "edited");
  assert.throws(() => prepare(root), /Edited generated file/);
  assert.equal(readFileSync(join(source, "index.html"), "utf8"), "edited");
  assert.ok(existsSync(join(source, "_next/static/main.js")));
});

test("cleanup tolerates a partial mirror and a missing output directory", t => {
  const { root, source, output } = fixture(t);
  mirror(root);
  rmSync(output, { recursive: true });
  rmSync(join(source, "data/__next.txt"));
  prepare(root);
  prepare(root);
  assert.ok(!existsSync(join(source, "_next")));
  assert.ok(existsSync(join(source, "data/source.json")));
});

test("a conflicting export never overwrites an existing source file", t => {
  const { root, source } = fixture(t);
  writeFileSync(join(source, "index.html"), "authored");
  assert.throws(() => mirror(root), /Export conflicts/);
  assert.equal(readFileSync(join(source, "index.html"), "utf8"), "authored");
  assert.ok(!existsSync(join(source, "_next")));
});
