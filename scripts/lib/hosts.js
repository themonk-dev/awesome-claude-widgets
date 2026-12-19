import path from "node:path";
import { ROOT, readJson } from "./widgets.js";

// Hosts a maintainer has checked, for widgets that read private data: `fetch` hosts may be
// called, `link` hosts only opened from a tap.
const reviewed = await readJson(path.join(ROOT, "scripts/reviewed-hosts.json"));
export const REVIEWED_FETCH = new Set(reviewed.fetch);
export const REVIEWED_LINK = new Set(reviewed.link);

// A widget reads private data when it uses a connector or your location, or when a scheduled task
// fills it (the task can read mail, chat and the rest).
export const readsPrivateData = manifest =>
  Boolean(manifest.connector) ||
  manifest.location === true ||
  (Array.isArray(manifest.updates) && manifest.updates.some(update => update?.kind === "routine"));
