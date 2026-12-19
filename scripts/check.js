// Checks every widget: its files, its widget.json, its copy of the design system, and that it
// renders every size and Lock Screen accessory in every sample state without errors.
import { execFile } from "node:child_process";
import { access, readFile, readdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { COMPONENTS, INDEX, README, buildIndex, buildReadme, previewOf } from "./lib/catalog.js";
import {
  DESIGN_SYSTEM,
  ROOT,
  WIDGETS_DIR,
  SCREENSHOT,
  listRenders,
  listWidgets,
  readJson,
  widgetPath,
} from "./lib/widgets.js";

const REQUIRED_FILES = ["widget.js", "widget.json", "sample.json", "renders"];

// Renders are served from GitHub Pages, so an SVG must not carry anything that runs or loads.
const UNSAFE_SVG = [
  [/<script\b/i, "a script"],
  [/<foreignObject\b/i, "foreignObject"],
  [/<!(DOCTYPE|ENTITY)\b/i, "a DOCTYPE or entity"],
  [/\son[a-z]+\s*=/i, "an event handler"],
  [/\bhref\s*=\s*["']?(?!#)/i, "a link that isn't to the same file"],
  [/url\(\s*["']?(?!#)/i, "a url() that isn't to the same file"],
  [/@import\b/i, "a CSS import"],
  [/javascript:/i, "a javascript: URL"],
];

// Screenshots are PNG or JPEG only, checked by their first bytes, and kept small for the gallery.
const SCREENSHOT_MAX = 1024 * 1024;
const IMAGE_START = [
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from([0xff, 0xd8, 0xff]),
];

const RENDER_CHECK = path.join(import.meta.dirname, "lib/render-check.js");
const RENDER_TIMEOUT = 30_000;

// A plain host name such as api.example.com: no scheme, port, path, wildcard or IP address.
const HOST_NAME = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const PROMPT_MAX = 400;
const SUMMARY_MAX = 160;
const TAG = /^[a-z]+(-[a-z]+)*$/;
const CONSTANT = /^[A-Z][A-Z0-9_]*$/;
const SIZES = new Set([
  "small",
  "medium",
  "large",
  "extraLarge",
  "extraWide",
  "lockScreen",
  "controlCenter",
]);

// Hosts a maintainer has checked. A widget that reads a connector or your location could send
// that data to any host it lists, so it may only list these.
const REVIEWED_HOSTS = new Set(
  await readJson(path.join(import.meta.dirname, "reviewed-hosts.json")),
);

function checkHosts(manifest) {
  if (!Array.isArray(manifest.hosts)) return ["hosts should be a list"];
  const problems = [];
  const readsPrivateData = Boolean(manifest.connector) || manifest.location === true;
  for (const host of manifest.hosts) {
    if (typeof host !== "string" || !HOST_NAME.test(host)) {
      problems.push(
        `host ${JSON.stringify(host)} should be a plain host name like api.example.com`,
      );
    } else if (readsPrivateData && !REVIEWED_HOSTS.has(host)) {
      problems.push(
        `host ${host} needs review, since this widget reads a connector or your location; ` +
          "add it to scripts/reviewed-hosts.json once checked",
      );
    }
  }
  return problems;
}

function checkManifest(manifest) {
  const problems = [];
  const words = manifest.name?.split(" ").length ?? 0;
  if (words < 2 || words > 4) problems.push("name should be 2 to 4 words");
  if (typeof manifest.prompt !== "string") {
    problems.push("prompt should be a string");
  } else {
    if (manifest.prompt.length > PROMPT_MAX)
      problems.push(`prompt is over ${PROMPT_MAX} characters`);
    if (/[a-z]+:\/\/|www\./i.test(manifest.prompt)) problems.push("prompt should not hold links");
  }
  problems.push(...checkHosts(manifest));
  if (typeof manifest.location !== "boolean") problems.push("location should be true or false");
  if (!Array.isArray(manifest.settings) || manifest.settings.length > 0) {
    problems.push("settings should be an empty list");
  }
  if (!Array.isArray(manifest.updates)) problems.push("updates should be a list");
  return problems;
}

const isText = value => typeof value === "string" && value.trim().length > 0;

// The about block: what the widget shows at each size, the constants you can change and where
// its data goes. It feeds index.json and the README, so it is checked like code.
function checkAbout(about, source) {
  if (typeof about !== "object" || about === null) return ["about should be an object"];
  const problems = [];
  if (!isText(about.summary) || about.summary.length > SUMMARY_MAX) {
    problems.push(`about.summary should be 1 to ${SUMMARY_MAX} characters`);
  }
  const { tags } = about;
  if (!Array.isArray(tags) || tags.length < 1 || tags.length > 4 || !tags.every(t => TAG.test(t))) {
    problems.push("about.tags should be 1 to 4 lowercase words, like health or to-do");
  }
  const sizes = Object.entries(about.sizes ?? {});
  if (!sizes.some(([size]) => size === "small")) problems.push("about.sizes should have small");
  for (const [size, text] of sizes) {
    if (!SIZES.has(size)) problems.push(`about.sizes.${size} isn't a size`);
    else if (!isText(text)) problems.push(`about.sizes.${size} should say what it shows`);
  }
  if (!Array.isArray(about.setup)) {
    problems.push("about.setup should be a list, empty if nothing can be changed");
  } else {
    for (const item of about.setup) {
      if (!CONSTANT.test(item?.name ?? "") || !isText(item.default) || !isText(item.about)) {
        problems.push("each about.setup item needs a CONSTANT_NAME, a default and an about");
      } else if (!new RegExp(`^const ${item.name} = `, "m").test(source)) {
        problems.push(`about.setup names ${item.name}, which widget.js doesn't define`);
      }
    }
  }
  if (!isText(about.data)) problems.push("about.data should say where the widget's data goes");
  if (JSON.stringify(about).includes("\u2014")) problems.push("about should not use em dashes");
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

// Symlinks could point a check, sync or the gallery at files outside the repo.
async function findSymlinks(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) found.push(path.relative(ROOT, file));
    else if (entry.isDirectory()) found.push(...(await findSymlinks(file)));
  }
  return found;
}

async function checkSvgs(slug) {
  const problems = [];
  for (const file of await readdir(widgetPath(slug, "renders"))) {
    if (!file.endsWith(".svg")) {
      problems.push(`renders/${file} should be an SVG`);
      continue;
    }
    const svg = await readFile(widgetPath(slug, `renders/${file}`), "utf8");
    for (const [pattern, what] of UNSAFE_SVG) {
      if (pattern.test(svg)) problems.push(`renders/${file} has ${what}`);
    }
  }
  return problems;
}

async function checkScreenshots(slug, renders) {
  const files = await readdir(widgetPath(slug, "screenshots")).catch(() => []);
  const problems = [];
  for (const file of files) {
    if (file === ".gitkeep") continue;
    const name = file.match(SCREENSHOT)?.[1];
    if (!name || !renders.includes(name)) {
      problems.push(`screenshots/${file} should be <size>.png or .jpg, named like a render`);
      continue;
    }
    const image = await readFile(widgetPath(slug, `screenshots/${file}`));
    if (image.length > SCREENSHOT_MAX) problems.push(`screenshots/${file} is over 1 MB`);
    if (!IMAGE_START.some(start => image.subarray(0, start.length).equals(start))) {
      problems.push(`screenshots/${file} isn't a PNG or JPEG`);
    }
  }
  return problems;
}

async function checkWidget(slug, designSystem) {
  const missing = [];
  for (const file of REQUIRED_FILES) {
    await access(widgetPath(slug, file)).catch(() => missing.push(file));
  }
  if (missing.length > 0) return [`missing ${missing.join(", ")}`];
  const links = await findSymlinks(widgetPath(slug, ""));
  if (links.length > 0) return links.map(link => `${link} is a symlink`);

  const manifest = await readJson(widgetPath(slug, "widget.json"));
  const source = await readFile(widgetPath(slug, "widget.js"), "utf8");
  const problems = [...checkManifest(manifest), ...checkAbout(manifest.about, source)];
  const renders = await listRenders(slug);
  if (!previewOf(renders)) problems.push("renders should have medium or small");
  problems.push(...(await checkScreenshots(slug, renders)));
  if (!source.startsWith(designSystem)) {
    problems.push("design system copy is out of date; run pnpm sync");
  }
  problems.push(...(await checkSvgs(slug)));
  problems.push(...(await checkRenders(slug)));
  return problems;
}

// components.json describes ds.js for agents, so its parts and tokens must match the code.
function checkComponents(designSystem, { tokens, components }) {
  const block = name =>
    designSystem.match(new RegExp(`const ${name} = \\{([\\s\\S]*?)\\n\\};`))?.[1];
  const keys = (text = "") => [...text.matchAll(/^\s+(\w+)[:,]/gm)].map(match => match[1]);
  const same = (a, b) => [...a].sort().join() === [...b].sort().join();
  const returned = designSystem.match(/return \{([^}]*)\};\n\}\n\/\/ End of design system/)?.[1];
  const problems = [];
  if (
    !same(
      components.map(part => part.name),
      keys(returned),
    )
  ) {
    problems.push("components.json parts don't match what designSystem() returns");
  }
  if (!same(tokens.accents, keys(block("accents"))))
    problems.push("components.json accents differ");
  if (!same(tokens.colors, keys(block("palette")))) problems.push("components.json colors differ");
  const sizes = designSystem.match(/const fontSize = (\{[^}]*\});/)?.[1];
  const parsed = sizes ? JSON.parse(sizes.replace(/(\w+):/g, '"$1":')) : null;
  if (JSON.stringify(parsed) !== JSON.stringify(tokens.fontSize)) {
    problems.push("components.json fontSize differs");
  }
  if (!components.every(part => isText(part.call) && isText(part.use))) {
    problems.push("each component needs a call and a use");
  }
  return problems.map(problem => `design-system/${problem}`);
}

// index.json and the README table are built from the repo, so they must match it.
async function checkIndex() {
  const index = await buildIndex();
  const stale = [];
  if ((await readFile(INDEX, "utf8").catch(() => "")) !== index) stale.push("index.json");
  if ((await readFile(README, "utf8")) !== (await buildReadme(index))) stale.push("README.md");
  return stale.map(file => `${file} is out of date; run pnpm index`);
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
const strays = (await readdir(WIDGETS_DIR, { withFileTypes: true })).filter(entry =>
  entry.isSymbolicLink(),
);
const results = await mapPooled(slugs, slug =>
  checkWidget(slug, designSystem).catch(error => [error.message]),
);
const failures = results.flatMap((problems, index) =>
  problems.map(problem => `${slugs[index]}: ${problem}`),
);
failures.push(...strays.map(entry => `widgets/${entry.name} is a symlink`));
failures.push(...checkComponents(designSystem, await readJson(COMPONENTS)));
// The index reads every widget.json, so it is only built once they all pass.
if (failures.length === 0) failures.push(...(await checkIndex()));

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log("All widgets pass.");
}
