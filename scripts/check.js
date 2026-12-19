// Checks every widget: its files, widget.json, screenshots, copy of the design system, and that
// it renders every size and Lock Screen accessory in every sample state without errors. Then
// checks components.json against ds.js, and that index.json and the README table are current.
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { access, lstat, readFile, readdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import {
  COMPONENTS,
  INDEX,
  README,
  buildIndex,
  buildReadme,
  skillVersions,
} from "./lib/catalog.js";
import { REVIEWED_FETCH, REVIEWED_LINK, readsPrivateData } from "./lib/hosts.js";
import {
  DESIGN_SYSTEM,
  ROOT,
  WIDGETS_DIR,
  SCREENSHOT,
  SHOT_NAMES,
  listWidgets,
  readJson,
  widgetPath,
} from "./lib/widgets.js";

const REQUIRED_FILES = ["widget.js", "widget.json", "sample.json"];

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

function checkHosts(manifest) {
  if (!Array.isArray(manifest.hosts)) return ["hosts should be a list"];
  const problems = [];
  // A widget that reads private data could send it to any host it lists, so it may only list
  // reviewed hosts. The sample host also stops it fetching from hosts reviewed for links only.
  const reviewedOnly = readsPrivateData(manifest);
  for (const host of manifest.hosts) {
    if (typeof host !== "string" || !HOST_NAME.test(host)) {
      problems.push(
        `host ${JSON.stringify(host)} should be a plain host name like api.example.com`,
      );
    } else if (reviewedOnly && !REVIEWED_FETCH.has(host) && !REVIEWED_LINK.has(host)) {
      problems.push(
        `host ${host} needs review, since this widget reads private data; ` +
          "add it to scripts/reviewed-hosts.json once checked",
      );
    }
  }
  return problems;
}

const MANIFEST_KEYS = new Set([
  "name",
  "prompt",
  "hosts",
  "location",
  "settings",
  "connector",
  "updates",
  "about",
]);
const UPDATE_KINDS = new Set(["clock", "poll", "routine"]);
const TOOL = /^[\w-]{1,64}$/;

// The installing agent reads updates too, so their words stay plain text.
function checkUpdates(updates) {
  if (!Array.isArray(updates) || !updates.every(update => UPDATE_KINDS.has(update?.kind))) {
    return ["updates should be a list of clock, poll or routine entries"];
  }
  const problems = [];
  for (const update of updates) {
    for (const [key, value] of Object.entries(update)) {
      if (typeof value === "string") problems.push(...checkText(`updates ${key}`, value));
    }
    if (
      update.reads !== undefined &&
      !(Array.isArray(update.reads) && update.reads.every(isText))
    ) {
      problems.push("updates reads should be a list of app names");
    }
  }
  return problems;
}

function checkConnector(connector) {
  if (connector === null) return [];
  const { name, tools } = connector ?? {};
  const toolsOk = Array.isArray(tools) && tools.length > 0 && tools.every(tool => TOOL.test(tool));
  if (!toolsOk) return ["connector should be null or { name, tools } with plain tool names"];
  return checkText("connector.name", name);
}

function checkManifest(manifest) {
  const problems = [];
  for (const key of Object.keys(manifest)) {
    if (!MANIFEST_KEYS.has(key)) problems.push(`widget.json has an unknown field: ${key}`);
  }
  const words = manifest.name?.split(" ").length ?? 0;
  if (words < 2 || words > 4) problems.push("name should be 2 to 4 words");
  problems.push(...checkText("name", manifest.name));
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
  problems.push(...checkConnector(manifest.connector));
  problems.push(...checkUpdates(manifest.updates));
  return problems;
}

const isText = value => typeof value === "string" && value.trim().length > 0;

// Catalog text lands in the README table and in what agents read, so it stays plain: no
// Markdown or HTML, no links and no line breaks.
const UNSAFE_TEXT = /[|`[\]<>\n]|[a-z]+:\/\/|www\./i;

function checkText(where, value) {
  if (!isText(value)) return [`${where} should be text`];
  if (UNSAFE_TEXT.test(value)) return [`${where} should be plain text, with no links or markup`];
  if (value.includes("\u2014")) return [`${where} should not use em dashes`];
  return [];
}

// The about block: what the widget shows at each size, the constants you can change and where
// its data goes. It feeds index.json and the README, so it is checked like code.
function checkAbout(about, source) {
  if (typeof about !== "object" || about === null) return ["about should be an object"];
  const problems = [];
  problems.push(...checkText("about.summary", about.summary));
  if (about.summary?.length > SUMMARY_MAX) {
    problems.push(`about.summary is over ${SUMMARY_MAX} characters`);
  }
  const { tags } = about;
  const goodTag = tag => typeof tag === "string" && TAG.test(tag);
  if (
    !Array.isArray(tags) ||
    tags.length < 1 ||
    tags.length > 4 ||
    !tags.every(goodTag) ||
    new Set(tags).size !== tags.length
  ) {
    problems.push("about.tags should be 1 to 4 different lowercase words, like health or to-do");
  }
  const sizes = Object.entries(about.sizes ?? {});
  if (!sizes.some(([size]) => size === "small")) problems.push("about.sizes should have small");
  for (const [size, text] of sizes) {
    if (!SIZES.has(size)) problems.push(`about.sizes.${size} isn't a size`);
    else problems.push(...checkText(`about.sizes.${size}`, text));
  }
  if (!Array.isArray(about.setup)) {
    problems.push("about.setup should be a list, empty if nothing can be changed");
  } else {
    for (const item of about.setup) {
      if (!CONSTANT.test(item?.name ?? "")) {
        problems.push("each about.setup item needs a CONSTANT_NAME");
        continue;
      }
      problems.push(...checkText(`about.setup ${item.name} default`, item.default));
      problems.push(...checkText(`about.setup ${item.name} about`, item.about));
      if (!new RegExp(`^const ${item.name} = `, "m").test(source)) {
        problems.push(`about.setup names ${item.name}, which widget.js doesn't define`);
      }
    }
  }
  problems.push(...checkText("about.data", about.data));
  return problems;
}

// Widget code is untrusted: run it in its own Node process that can read the repo and nothing
// more. It can't write files, start processes or workers, or see environment variables.
async function checkRenders(slug) {
  const token = randomUUID();
  const args = [
    "--permission",
    `--allow-fs-read=${ROOT}`,
    "--disallow-code-generation-from-strings",
    RENDER_CHECK,
    slug,
    token,
  ];
  try {
    const { stdout } = await promisify(execFile)(process.execPath, args, {
      cwd: ROOT,
      env: {},
      timeout: RENDER_TIMEOUT,
      maxBuffer: 1024 * 1024,
    });
    const line = stdout.split("\n").find(output => output.startsWith(token));
    const problems = line ? JSON.parse(line.slice(token.length)) : null;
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

async function checkScreenshots(slug) {
  const folder = await lstat(widgetPath(slug, "screenshots")).catch(() => null);
  if (!folder) return [];
  if (!folder.isDirectory()) return ["screenshots should be a folder"];
  const problems = [];
  const seen = new Set();
  for (const file of await readdir(widgetPath(slug, "screenshots"))) {
    const where = `screenshots/${file}`;
    const name = file.match(SCREENSHOT)?.[1];
    if (!SHOT_NAMES.has(name)) {
      problems.push(`${where} should be named for a size, like medium.png or small-dark.jpg`);
      continue;
    }
    if (seen.has(name)) problems.push(`${where} is a second screenshot of ${name}`);
    seen.add(name);
    const info = await lstat(widgetPath(slug, where));
    if (!info.isFile()) {
      problems.push(`${where} should be a file`);
    } else if (info.size > SCREENSHOT_MAX) {
      problems.push(`${where} is over 1 MB`);
    } else {
      const image = await readFile(widgetPath(slug, where));
      if (!IMAGE_START.some(start => image.subarray(0, start.length).equals(start))) {
        problems.push(`${where} isn't a PNG or JPEG`);
      }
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
  const sample = await readJson(widgetPath(slug, "sample.json"));
  problems.push(...checkSample(sample, manifest));
  problems.push(...(await checkFeed(slug, manifest, sample)));
  problems.push(...(await checkScreenshots(slug)));
  if (!source.startsWith(designSystem)) {
    problems.push("design system copy is out of date; run pnpm sync");
  }
  problems.push(...(await checkRenders(slug)));
  return problems;
}

// components.json describes ds.js for agents, so its parts and tokens must match the code.
// ds.js keeps one entry per line in these blocks, which is what the patterns below rely on.
function checkComponents(designSystem, { tokens, components } = {}) {
  if (!Array.isArray(components) || !Array.isArray(tokens?.accents)) {
    return ["design-system/components.json needs tokens and components lists"];
  }
  const lines = (pattern, block) =>
    [...(designSystem.match(block)?.[1] ?? "").matchAll(pattern)].map(match => match[1]);
  const same = (a, b) => [...a].sort().join() === [...b].sort().join();
  const parts = components.map(part => part.name);
  // The parts are the last return block before the end marker.
  const end = designSystem.indexOf("// End of design system");
  const start = designSystem.lastIndexOf("return {\n", end);
  const returned = [...designSystem.slice(start, end).matchAll(/^\s+(\w+),$/gm)].map(m => m[1]);
  const accents = lines(/^\s+(\w+): \{ fill:/gm, /const accents = \{\n([\s\S]*?)\n\};/);
  const colors = lines(/^\s+(\w+): both\(/gm, /const palette = \{\n([\s\S]*?)\n\};/);
  const sizes = Object.fromEntries(
    lines(/(\w+: \d+)/g, /const fontSize = \{([^}]*)\};/).map(pair => {
      const [key, value] = pair.split(": ");
      return [key, Number(value)];
    }),
  );
  const problems = [];
  if (!same(parts, returned)) problems.push("parts don't match what designSystem() returns");
  if (!same(tokens.accents, accents)) problems.push("accents don't match ds.js");
  if (!same(tokens.colors ?? [], colors)) problems.push("colors don't match ds.js");
  if (JSON.stringify(sizes) !== JSON.stringify(tokens.fontSize)) {
    problems.push("fontSize doesn't match ds.js");
  }
  if (!components.every(part => isText(part.call) && isText(part.use))) {
    problems.push("each component needs a call and a use");
  }
  return problems.map(problem => `design-system/components.json: ${problem}`);
}

// The states the check renders, and the made-up replies it answers fetch with. Replies may only
// come from hosts the widget lists, so the sample can't hide a call the widget makes elsewhere.
const STATE_KEYS = new Set([
  "name",
  "taps",
  "offline",
  "now",
  "replies",
  "connector",
  "ask",
  "location",
  "data",
]);

function checkSample(sample, manifest) {
  const problems = [];
  if (!Array.isArray(sample.states) || sample.states.length === 0) {
    problems.push("sample.json needs at least one state");
  } else if (!sample.states.every(state => isText(state?.name) && Array.isArray(state.taps))) {
    problems.push("each sample.json state needs a name and a taps list");
  }
  if (Number.isNaN(Date.parse(sample.now))) problems.push("sample.json needs a now date");
  const states = Array.isArray(sample.states) ? sample.states : [];
  for (const state of states) {
    const unknown = Object.keys(state ?? {}).filter(key => !STATE_KEYS.has(key));
    if (unknown.length > 0) problems.push(`sample state ${state.name} has unknown ${unknown}`);
    if (state?.offline !== undefined && typeof state.offline !== "boolean") {
      problems.push(`sample state ${state.name}: offline should be true or false`);
    }
  }
  if (states.some(state => state.now !== undefined && Number.isNaN(Date.parse(state.now)))) {
    problems.push("a sample.json state has a now that isn't a date");
  }
  const replies = [sample, ...states].flatMap(part => Object.keys(part?.replies ?? {}));
  for (const url of new Set(replies)) {
    const host = URL.canParse(url) ? new URL(url).hostname : null;
    if (!manifest.hosts?.includes(host)) {
      problems.push(`sample.json reply ${url} isn't on a host in widget.json`);
    }
  }
  return problems;
}

// A feed widget ships the scheduled task that writes its data (task.txt) and its starting data
// (data.json). Both or neither, and only for a widget whose updates include a routine.
const TASK_MAX = 4000;

const DATA_MAX = 64 * 1024;

async function checkFeed(slug, manifest, sample) {
  const task = await readFile(widgetPath(slug, "task.txt"), "utf8").catch(() => null);
  const data = await readFile(widgetPath(slug, "data.json"), "utf8").catch(() => null);
  const routine = manifest.updates?.some(update => update?.kind === "routine");
  if (task === null && data === null) {
    return routine ? ["a routine widget needs task.txt and data.json"] : [];
  }
  const problems = [];
  if (!routine) problems.push("task.txt and data.json are only for a widget with a routine update");
  if (task === null || data === null)
    problems.push("a feed widget needs both task.txt and data.json");
  if (task !== null && (!isText(task) || task.length > TASK_MAX || task.includes("\u2014"))) {
    problems.push(`task.txt should be plain text under ${TASK_MAX} characters, with no em dashes`);
  }
  if (data !== null) {
    if (data.length > DATA_MAX) problems.push("data.json is over 64 KB");
    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      problems.push("data.json isn't valid JSON");
    }
    // The check draws sample.data, so it must be what a new install starts with.
    if (parsed !== undefined && JSON.stringify(parsed) !== JSON.stringify(sample.data)) {
      problems.push("data.json should match the data in sample.json");
    }
  }
  return problems;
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
// `node scripts/check.js <slug> ...` checks only those widgets and skips the index.
const only = process.argv.slice(2);
const badNames = only.filter(slug => !/^[a-z0-9-]+$/.test(slug));
if (badNames.length > 0) throw new Error(`not widget names: ${badNames.join(", ")}`);
const slugs = only.length > 0 ? only : await listWidgets();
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
const versions = await skillVersions();
if (!versions.metadata || versions.metadata !== versions.body) {
  failures.push("skills/awesome-widgets/SKILL.md: metadata version and text version should match");
}
// The index reads every widget.json, so it is only built once they all pass.
if (failures.length === 0 && only.length === 0) failures.push(...(await checkIndex()));

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log("All widgets pass.");
}
