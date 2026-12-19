// Runs one widget's code and checks that it renders every size and Lock Screen accessory in
// every sample state. scripts/check.js starts this in its own Node process with the permission
// model on, so widget code can only read the repo: no file writes, child processes, workers or
// environment variables. Prints the problems as a JSON list on the last line.
import { readFile } from "node:fs/promises";
import { isNode, loadWidget } from "./runtime.js";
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

async function checkRenders(slug) {
  const file = widgetPath(slug, "widget.js");
  const widget = loadWidget(await readFile(file, "utf8"), file);
  const problems = [];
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

const problems = await checkRenders(process.argv[2]).catch(error => [error.message]);
process.stdout.write(`\n${JSON.stringify(problems)}\n`);
