// Checks every widget: its files, its widget.json, its copy of the design system, and that it
// renders every size and Lock Screen accessory in every sample state without errors.
import { access, readFile } from "node:fs/promises";
import { isNode, loadWidget } from "./lib/runtime.js";
import {
  DESIGN_SYSTEM,
  GALLERY_INDEX,
  buildGalleryIndex,
  formatIndex,
  listWidgets,
  readJson,
  widgetPath,
} from "./lib/widgets.js";

const REQUIRED_FILES = ["widget.js", "widget.json", "sample.json", "README.md", "renders"];

const FAMILIES = {
  small: [162, 162],
  medium: [342, 162],
  large: [342, 358],
  extraLarge: [342, 554],
};

const DEVICES = [
  { locale: "en-US", units: { temperature: "fahrenheit", system: "us", hours: 12 } },
  { locale: "en-GB", units: { temperature: "celsius", system: "metric", hours: 24 } },
];

const BROKEN_TEXT = /undefined|NaN|\[object Object\]/;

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

function checkTree(node, widget, where) {
  if (!isNode(node)) return [`${where}: did not return a node`];
  const problems = [];
  const visit = current => {
    if (current.text !== undefined && BROKEN_TEXT.test(current.text)) {
      problems.push(`${where}: text "${current.text}"`);
    }
    for (const [key, value] of Object.entries(current.props)) {
      if (typeof value === "number" && !Number.isFinite(value)) {
        problems.push(`${where}: ${current.type} ${key} is ${value}`);
      }
    }
    const action = current.props.action;
    if (current.type === "Button" && !widget.actions?.[action]) {
      problems.push(`${where}: button calls unknown action "${action}"`);
    }
    current.children.forEach(visit);
  };
  visit(node);
  return problems;
}

async function tap(widget, ctx, action) {
  if (!widget.actions?.[action]) throw new Error(`sample taps unknown action "${action}"`);
  await widget.actions[action](ctx);
}

async function checkState(widget, sample, state, device) {
  const now = Date.parse(sample.now);
  const ctx = {
    ...device,
    state: structuredClone(widget.initialState ?? {}),
    now,
    timeZone: sample.timeZone,
    process: "widget",
    isPreview: false,
  };
  for (const action of state.taps) await tap(widget, ctx, action);

  const problems = [];
  const label = `${state.name}, ${device.locale}`;
  for (const [family, [width, height]] of Object.entries(FAMILIES)) {
    const node = widget.render({ ...ctx, family, width, height });
    problems.push(...checkTree(node, widget, `${label}, ${family}`));
  }
  for (const [accessory, render] of Object.entries(widget.lockScreen ?? {})) {
    problems.push(...checkTree(render(ctx), widget, `${label}, Lock Screen ${accessory}`));
  }
  if (widget.control && !widget.actions?.[widget.control(ctx).action]) {
    problems.push(`${label}: control calls an unknown action`);
  }
  const entries = widget.timeline?.(ctx) ?? [];
  if (entries.length > 60) problems.push(`${label}: timeline has over 60 entries`);
  if (entries.some(entry => !(entry.at > now))) problems.push(`${label}: timeline entry not ahead`);
  return problems;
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

  const widget = loadWidget(source, widgetPath(slug, "widget.js"));
  if (widget?.layout !== 2) problems.push("widget.layout should be 2");
  if (typeof widget?.render !== "function") return [...problems, "widget.render is missing"];

  const sample = await readJson(widgetPath(slug, "sample.json"));
  for (const state of sample.states) {
    for (const device of DEVICES) {
      problems.push(...(await checkState(widget, sample, state, device)));
    }
  }
  return problems;
}

async function checkGalleryIndex() {
  const current = await readFile(GALLERY_INDEX, "utf8").catch(() => "");
  return current === formatIndex(await buildGalleryIndex())
    ? []
    : ["gallery/widgets.json is out of date; run pnpm gallery"];
}

const designSystem = await readFile(DESIGN_SYSTEM, "utf8");
const failures = [];
for (const slug of await listWidgets()) {
  const problems = await checkWidget(slug, designSystem).catch(error => [error.message]);
  failures.push(...problems.map(problem => `${slug}: ${problem}`));
}
failures.push(...(await checkGalleryIndex()));

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log("All widgets pass.");
}
