import vm from "node:vm";

// The node types the Claude widget host draws. A widget that calls anything else fails the check.
export const NODE_TYPES = [
  "Button",
  "Capsule",
  "Chart",
  "Circle",
  "Divider",
  "Dots",
  "Ellipse",
  "Gauge",
  "Grid",
  "GridRow",
  "Group",
  "HStack",
  "Header",
  "Icon",
  "Image",
  "Link",
  "List",
  "Path",
  "Progress",
  "Rectangle",
  "RoundedRectangle",
  "Spacer",
  "Text",
  "Toggle",
  "VStack",
  "ZStack",
];

const NODE = Symbol("node");

export const isNode = value => Boolean(value?.[NODE]);

function addArgument(node, arg) {
  if (Array.isArray(arg)) {
    arg.forEach(item => addArgument(node, item));
  } else if (arg === undefined) {
    throw new TypeError(`${node.type} was given undefined`);
  } else if (arg === null || arg === false) {
    return;
  } else if (typeof arg === "string" || typeof arg === "number") {
    node.children.push(makeNode("Text", [String(arg)]));
  } else if (isNode(arg)) {
    node.children.push(arg);
  } else if (typeof arg === "object") {
    Object.assign(node.props, arg);
  } else {
    throw new TypeError(`${node.type} was given a ${typeof arg}`);
  }
}

function makeNode(type, args) {
  const node = { [NODE]: true, type, props: {}, children: [] };
  if (type === "Text" && typeof args[0] !== "object") node.text = String(args.shift());
  if (["Icon", "Image", "Link"].includes(type)) node.source = String(args.shift());
  args.forEach(arg => addArgument(node, arg));
  return node;
}

// What the widget host gives widget code besides nodes. The check fills these from sample.json.
export const HOST_GLOBALS = ["fetch", "location", "connector", "claude", "storage"];

// Runs a widget.js file and returns the `widget` object it defines. `host` holds the services in
// HOST_GLOBALS. The widget gets a console that prints nothing, so it can't write to the check's
// output, and its own realm can't build code from strings.
export function loadWidget(source, filename, host) {
  const sandbox = { ...host };
  for (const type of NODE_TYPES) sandbox[type] = (...args) => makeNode(type, args);
  vm.createContext(sandbox, { codeGeneration: { strings: false, wasm: false } });
  vm.runInContext("globalThis.console = { log() {}, info() {}, warn() {}, error() {} };", sandbox);
  vm.runInContext(source, sandbox, { filename, timeout: 1000 });
  return sandbox.widget;
}
