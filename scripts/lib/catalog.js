// Builds index.json and the widget table in README.md from every widget's widget.json, so the
// list lives in one place. scripts/build-index.js writes them and scripts/check.js compares.
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import prettier from "prettier";
import packageJson from "../../package.json" with { type: "json" };
import { ROOT, listScreenshots, listWidgets, readJson, widgetPath } from "./widgets.js";

export const INDEX = path.join(ROOT, "index.json");
export const README = path.join(ROOT, "README.md");
export const COMPONENTS = path.join(ROOT, "design-system/components.json");
export const SKILL = path.join(ROOT, "skills/awesome-widgets/SKILL.md");

const REPO = "themonk-dev/awesome-claude-widgets";
const RAW = `https://raw.githubusercontent.com/${REPO}/main`;
const WEB = `https://github.com/${REPO}/blob/main`;
// The site serves the skill too, so the line people send names our own domain.
const SITE = "https://widgets.themonk.dev";

const TABLE_START = "<!-- widgets:start -->";
const TABLE_END = "<!-- widgets:end -->";

// The screenshot to show first: medium fits a chat best, small is the fallback.
const PREVIEW_ORDER = ["medium", "small"];

const previewOf = screenshots =>
  PREVIEW_ORDER.map(name => screenshots.find(file => file.split(".")[0] === name)).find(Boolean) ??
  screenshots[0];

const exists = file =>
  access(file).then(
    () => true,
    () => false,
  );

async function widgetEntry(slug) {
  const manifest = await readJson(widgetPath(slug, "widget.json"));
  const screenshots = await listScreenshots(slug);
  const preview = previewOf(screenshots);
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
    // A feed widget: a scheduled task (task.txt) writes its data, starting from data.json.
    task: (await exists(widgetPath(slug, "task.txt"))) ? `${RAW}/${folder}/task.txt` : null,
    data: (await exists(widgetPath(slug, "data.json"))) ? `${RAW}/${folder}/data.json` : null,
    preview: preview ? `${WEB}/${folder}/screenshots/${preview}` : null,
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
      add: `Add this skill: ${SITE}/skills/awesome-widgets/SKILL.md`,
    },
    designSystem: `${RAW}/design-system/ds.js`,
    ...(await readJson(COMPONENTS)),
    widgets,
  };
  return format(JSON.stringify(index), INDEX);
}

// With the skill added, asking by name is enough: the skill holds the install rules.
// Names link to the widget's page on the site, which has its previews; the code link sits beside it.
const tableRow = ({ slug, name, summary }) =>
  `| [${name}](https://widgets.themonk.dev/w/${slug}) ([code](widgets/${slug}/)) | ${summary} | \`Add the ${name} widget\` |`;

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
