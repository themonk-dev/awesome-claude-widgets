// Builds index.json and the widget table in README.md from every widget's widget.json, so the
// list lives in one place. scripts/build-index.js writes them and scripts/check.js compares.
import { readFile } from "node:fs/promises";
import path from "node:path";
import prettier from "prettier";
import packageJson from "../../package.json" with { type: "json" };
import {
  ROOT,
  listRenders,
  listScreenshots,
  listWidgets,
  readJson,
  widgetPath,
} from "./widgets.js";

export const INDEX = path.join(ROOT, "index.json");
export const README = path.join(ROOT, "README.md");
export const COMPONENTS = path.join(ROOT, "design-system/components.json");
export const SKILL = path.join(ROOT, "skills/awesome-widgets/SKILL.md");

const REPO = "themonk-dev/awesome-claude-widgets";
const RAW = `https://raw.githubusercontent.com/${REPO}/main`;
const WEB = `https://github.com/${REPO}/blob/main`;

const TABLE_START = "<!-- widgets:start -->";
const TABLE_END = "<!-- widgets:end -->";

// The image to show first: medium fits a chat best, small is the fallback. A real screenshot
// wins over a render of the same size.
const PREVIEW_ORDER = ["medium", "small"];

export const previewOf = renders => PREVIEW_ORDER.find(name => renders.includes(name));

function previewPath(renders, screenshots) {
  for (const name of PREVIEW_ORDER) {
    const shot = screenshots.find(file => file.split(".")[0] === name);
    if (shot) return `screenshots/${shot}`;
    if (renders.includes(name)) return `renders/${name}.svg`;
  }
}

async function widgetEntry(slug) {
  const manifest = await readJson(widgetPath(slug, "widget.json"));
  const renders = await listRenders(slug);
  const screenshots = await listScreenshots(slug);
  const folder = `widgets/${slug}`;
  return {
    slug,
    name: manifest.name,
    summary: manifest.about.summary,
    tags: manifest.about.tags,
    sizes: Object.keys(manifest.about.sizes),
    connector: manifest.connector,
    location: manifest.location,
    hosts: manifest.hosts,
    code: `${RAW}/${folder}/widget.js`,
    manifest: `${RAW}/${folder}/widget.json`,
    preview: `${WEB}/${folder}/${previewPath(renders, screenshots)}`,
    renders,
    screenshots,
  };
}

const format = async (text, file) =>
  prettier.format(text, { ...(await prettier.resolveConfig(file)), filepath: file });

// The skill states its version twice: in its metadata, and in its text in case the app drops
// metadata. Returns both, so the check can compare them.
export async function skillVersions() {
  const text = await readFile(SKILL, "utf8");
  return {
    metadata: text.match(/^ {2}version: "(\d+)"$/m)?.[1],
    body: text.match(/^This is version (\d+) of the skill\./m)?.[1],
  };
}

// The design system's parts and tokens come first: widgets are examples built from them.
export async function buildIndex() {
  const widgets = await Promise.all((await listWidgets()).map(widgetEntry));
  const index = {
    about: packageJson.description,
    skill: {
      version: Number((await skillVersions()).metadata),
      add: `Add this skill: ${RAW}/skills/awesome-widgets/SKILL.md`,
    },
    designSystem: `${RAW}/design-system/ds.js`,
    ...(await readJson(COMPONENTS)),
    widgets,
  };
  return format(JSON.stringify(index), INDEX);
}

// With the skill added, asking by name is enough: the skill holds the install rules.
const tableRow = ({ slug, name, summary }) =>
  `| [${name}](widgets/${slug}/) | ${summary} | \`Add the ${name} widget\` |`;

// README.md with the table between the widgets markers rebuilt from index.json.
export async function buildReadme(indexText) {
  const readme = await readFile(README, "utf8");
  const start = readme.indexOf(TABLE_START);
  const end = readme.indexOf(TABLE_END);
  if (start === -1 || end < start)
    throw new Error(`README.md needs ${TABLE_START} and ${TABLE_END}`);
  const rows = JSON.parse(indexText).widgets.map(tableRow);
  const table = ["| Widget | What it shows | Ask Claude |", "| --- | --- | --- |", ...rows];
  const updated = [
    readme.slice(0, start + TABLE_START.length),
    "",
    ...table,
    "",
    readme.slice(end),
  ].join("\n");
  return format(updated, README);
}
