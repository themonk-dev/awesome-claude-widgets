// Runs one widget's code and checks that it renders every size and Lock Screen accessory in
// every sample state. scripts/check.js starts this in its own Node process with the permission
// model on, so widget code can only read the repo: no file writes, child processes, workers or
// environment variables. Prints the problems as a JSON list on the last line.
import { readFile } from "node:fs/promises";
import { isNode, loadWidget } from "./runtime.js";
import { REVIEWED_FETCH, readsPrivateData } from "./hosts.js";
import { makeHost } from "./sample-host.js";
import { readJson, widgetPath } from "./widgets.js";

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

// A tap is an action name, or [name, params] for an action that takes params (a row's id).
async function tap(widget, ctx, step) {
  const [action, params] = Array.isArray(step) ? step : [step];
  if (!widget.actions?.[action]) throw new Error(`sample taps unknown action "${action}"`);
  await widget.actions[action](ctx, params);
}

// Like the iPhone: load first, then the taps. A load that throws leaves ctx.loadError set.
async function prepare(widget, ctx) {
  if (typeof widget.load !== "function") return;
  try {
    const patch = await widget.load(ctx);
    if (patch && typeof patch === "object") Object.assign(ctx.state, patch);
  } catch (error) {
    ctx.loadError = String(error?.message ?? error);
  }
}

async function checkState(source, file, manifest, sample, state, device) {
  const fetchHosts = readsPrivateData(manifest) ? REVIEWED_FETCH : null;
  const host = makeHost(sample, manifest, state, fetchHosts);
  const widget = loadWidget(source, file, host.services);
  const now = Date.parse(state.now ?? sample.now);
  const ctx = {
    ...device,
    state: structuredClone(widget.initialState ?? {}),
    now,
    timeZone: sample.timeZone,
    process: "widget",
    isPreview: false,
  };
  await prepare(widget, ctx);
  for (const step of state.taps) await tap(widget, ctx, step);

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
  problems.push(...[...host.violations].map(violation => `${label}: ${violation}`));
  return problems;
}

async function checkRenders(slug) {
  const file = widgetPath(slug, "widget.js");
  const source = await readFile(file, "utf8");
  const manifest = await readJson(widgetPath(slug, "widget.json"));
  const sample = await readJson(widgetPath(slug, "sample.json"));
  const widget = loadWidget(source, file, makeHost(sample, manifest).services);
  const problems = [];
  if (widget?.layout !== 2) problems.push("widget.layout should be 2");
  if (typeof widget?.render !== "function") return [...problems, "widget.render is missing"];

  for (const state of sample.states) {
    for (const device of DEVICES) {
      problems.push(...(await checkState(source, file, manifest, sample, state, device)));
    }
  }
  return problems;
}

// check.js passes a random token and only reads the line that starts with it.
const [slug, token] = process.argv.slice(2);
const problems = await checkRenders(slug).catch(error => [error.message]);
process.stdout.write(`\n${token}${JSON.stringify(problems)}\n`);
