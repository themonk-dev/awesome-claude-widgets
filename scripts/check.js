// Checks every widget: its files, its widget.json, its copy of the design system, and that it
// renders every size and Lock Screen accessory in every sample state without errors.
import { execFile } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import {
  DESIGN_SYSTEM,
  GALLERY_INDEX,
  ROOT,
  buildGalleryIndex,
  formatIndex,
  listWidgets,
  readJson,
  widgetPath,
} from "./lib/widgets.js";

const REQUIRED_FILES = ["widget.js", "widget.json", "sample.json", "README.md", "renders"];

const RENDER_CHECK = path.join(import.meta.dirname, "lib/render-check.js");
const RENDER_TIMEOUT = 30_000;

function checkManifest(manifest) {
  const problems = [];
  const words = manifest.name?.split(" ").length ?? 0;
  if (words < 2 || words > 4) problems.push("name should be 2 to 4 words");
  if (typeof manifest.prompt !== "string") problems.push("prompt should be a string");
  if (!Array.isArray(manifest.hosts)) problems.push("hosts should be a list");
  if (typeof manifest.location !== "boolean") problems.push("location should be true or false");
  if (!Array.isArray(manifest.settings) || manifest.settings.length > 0) {
    problems.push("settings should be an empty list");
  }
  if (!Array.isArray(manifest.updates)) problems.push("updates should be a list");
  return problems;
}

// Widget code is untrusted: run it in its own Node process that can read the repo and nothing
// more. It can't write files, start processes or workers, or see environment variables.
async function checkRenders(slug) {
  const args = [
    "--permission",
    `--allow-fs-read=${ROOT}`,
    "--disallow-code-generation-from-strings",
    RENDER_CHECK,
    slug,
  ];
  try {
    const { stdout } = await promisify(execFile)(process.execPath, args, {
      cwd: ROOT,
      env: {},
      timeout: RENDER_TIMEOUT,
      maxBuffer: 1024 * 1024,
    });
    const problems = JSON.parse(stdout.trimEnd().split("\n").at(-1));
    if (Array.isArray(problems) && problems.every(problem => typeof problem === "string")) {
      return problems;
    }
    return ["render check gave no result"];
  } catch (error) {
    if (error.killed) return [`render check took over ${RENDER_TIMEOUT / 1000} seconds`];
    return [`render check failed: ${error.stderr?.trim().split("\n").at(-1) ?? error.message}`];
  }
}

async function checkWidget(slug, designSystem) {
  const missing = [];
  for (const file of REQUIRED_FILES) {
    await access(widgetPath(slug, file)).catch(() => missing.push(file));
  }
  if (missing.length > 0) return [`missing ${missing.join(", ")}`];

  const problems = checkManifest(await readJson(widgetPath(slug, "widget.json")));
  const source = await readFile(widgetPath(slug, "widget.js"), "utf8");
  if (!source.startsWith(designSystem)) {
    problems.push("design system copy is out of date; run pnpm sync");
  }
  problems.push(...(await checkRenders(slug)));
  return problems;
}

async function checkGalleryIndex() {
  const current = await readFile(GALLERY_INDEX, "utf8").catch(() => "");
  return current === formatIndex(await buildGalleryIndex())
    ? []
    : ["gallery/widgets.json is out of date; run pnpm gallery"];
}

// Runs `task` on every item, a few at a time, and returns the results in order.
async function mapPooled(items, task) {
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]);
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, worker));
  return results;
}

const designSystem = await readFile(DESIGN_SYSTEM, "utf8");
const slugs = await listWidgets();
const results = await mapPooled(slugs, slug =>
  checkWidget(slug, designSystem).catch(error => [error.message]),
);
const failures = results.flatMap((problems, index) =>
  problems.map(problem => `${slugs[index]}: ${problem}`),
);
failures.push(...(await checkGalleryIndex()));

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log("All widgets pass.");
}
