import { hash } from "node:crypto";
import {
  cpSync, existsSync, lstatSync, readFileSync, readdirSync,
  rmdirSync, unlinkSync, writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";

const manifest = ".export-mirror.json";
const digest = file => hash("sha256", readFileSync(file));

// Walk actual directory entries rather than trusting paths from a cache file.
function inventory(root) {
  if (!lstatSync(root).isDirectory()) throw new Error(`Expected a directory: ${root}`);
  const files = new Map();
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    const file = join(entry.parentPath, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symlink in static export: ${file}`);
    if (entry.isFile()) files.set(relative(root, file), file);
  }
  return files;
}

// Next copies public assets into out/. Only mirror newly generated files back.
// Record their digests before copying so an interrupted copy can be cleaned up.
export function mirror(root) {
  const target = join(root, "public");
  const output = join(root, "out");
  const sources = inventory(target);
  const generated = new Map();
  for (const [name, file] of inventory(output)) {
    const source = sources.get(name);
    if (!source) generated.set(name, digest(file));
    else if (digest(source) !== digest(file)) throw new Error(`Export conflicts with ${source}`);
  }
  writeFileSync(join(root, manifest), JSON.stringify(Object.fromEntries(generated)), { flag: "wx" });
  cpSync(output, target, {
    recursive: true,
    force: false,
    filter: file => !sources.has(relative(output, file)),
  });
}

// Next reserves public/_next. Remove only files created by the previous mirror,
// checking the whole set before changing anything in case a copy was edited.
export function prepare(root) {
  const record = join(root, manifest);
  if (!existsSync(record)) return;
  const generated = JSON.parse(readFileSync(record, "utf8"));
  const target = join(root, "public");
  const copies = [];
  for (const [name, file] of inventory(target)) {
    if (!Object.hasOwn(generated, name)) continue;
    if (digest(file) !== generated[name]) {
      throw new Error(`Edited generated file: ${file}. Save your edits and move the copy before rebuilding.`);
    }
    copies.push(file);
  }
  for (const file of copies) unlinkSync(file);
  // Empty directories under the reserved path also prevent Next from starting.
  const reserved = join(target, "_next");
  if (existsSync(reserved)) removeEmptyDirectories(reserved);
  unlinkSync(record);
}

function removeEmptyDirectories(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) removeEmptyDirectories(join(dir, entry.name));
  }
  if (!readdirSync(dir).length) rmdirSync(dir);
}

if (import.meta.main) {
  if (process.argv[2] === "--prepare") prepare(process.cwd());
  else mirror(process.cwd());
}
