// Design system for Claude widgets on iPhone and iPad.
// A widget runs as one file with no imports, so every widget.js starts with an exact copy
// of this file. Edit it here, then run `pnpm sync`.
/* exported designSystem */

const both = (light, dark) => ({ light, dark });

const palette = {
  background: both("#FFFFFF", "#000000"),
  label: both("#000000", "#FFFFFF"),
  secondaryLabel: both("#000000B3", "#FFFFFFB3"),
  tertiaryLabel: both("#0000009E", "#FFFFFF8C"),
};

// One accent per widget. `fill` is the iOS system colour, for shapes. `text` is the same hue,
// deepened in light mode so words and icons keep 4.5:1 contrast on white.
const accents = {
  blue: { fill: "blue", text: both("#0062CC", "#0A84FF") },
  green: { fill: "green", text: both("#1A7F37", "#30D158") },
  orange: { fill: "orange", text: both("#A84E00", "#FF9F0A") },
  pink: { fill: "pink", text: both("#C2185B", "#FF375F") },
  purple: { fill: "purple", text: both("#8E3FB8", "#BF5AF2") },
  red: { fill: "red", text: both("#C8102E", "#FF453A") },
  teal: { fill: "teal", text: both("#00727F", "#40C8E0") },
  yellow: { fill: "yellow", text: both("#7D6200", "#FFD60A") },
};

// The order in which `accentSeries` hands out accents after the widget's own.
const SERIES_ORDER = ["blue", "orange", "green", "purple", "pink", "teal", "yellow", "red"];

const fontSize = { caption: 13, body: 15, title: 17, number: 28, hero: 34 };

const stretch = { maxWidth: "infinity", maxHeight: "infinity" };
const fullWidth = { maxWidth: "infinity", frameAlign: "leading" };
const toShare = value => Math.min(1, Math.max(0, Number(value) || 0));
const plain = { monospacedDigit: true, fixedSize: true };

function designSystem(accentName) {
  const accent = accents[accentName];
  // Empty parts of rings, bars and columns: the accent at 20%, as in Apple's Fitness rings.
  const track = { color: accent.fill, opacity: 0.2 };
  const outline = { color: { color: palette.label, opacity: 0.25 }, width: 1 };
  // Colours for parts that sit side by side (coins, stages, rings): the accent first, then the
  // other accents in a fixed order, so neighbours never share a colour.
  const accentSeries = [accentName, ...SERIES_ORDER.filter(name => name !== accentName)];
  const tone = name => accents[name] ?? accent;
  const trackOf = name => ({ color: tone(name).fill, opacity: 0.2 });

  const text = (value, size = fontSize.body, weight = "regular", props = {}) =>
    Text(String(value), { font: size, weight, color: palette.label, lineLimit: 1, ...props });
  const secondary = (value, size = fontSize.body, props = {}) =>
    text(value, size, "regular", { color: palette.secondaryLabel, ...props });
  const tertiary = (value, size = fontSize.caption, props = {}) =>
    text(value, size, "regular", { color: palette.tertiaryLabel, ...props });

  // The host pads the root by 16 pt. 4 more gives the 20 pt margin of Apple's widgets.
  const root = {
    containerBackground: palette.background,
    tint: accent.text,
    color: palette.label,
    padding: 4,
    ...stretch,
  };

  // A big number under its label, with an optional status line.
  const hero = (label, value, status) =>
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      secondary(label),
      text(value, fontSize.number, "bold", {
        contentTransition: "numericText",
        minScale: 0.8,
        accentable: true,
      }),
      status ? secondary(status, fontSize.body, { padding: { top: 2 } }) : null,
    );

  // A thick ring with round ends. The line is 13% of the diameter.
  const ring = (
    diameter,
    share,
    center,
    { lineWidth = Math.round(diameter * 0.13), color } = {},
  ) => {
    const size = diameter - lineWidth;
    return ZStack(
      { width: diameter, height: diameter },
      Circle({ stroke: trackOf(color), lineWidth, width: size, height: size }),
      Circle({
        stroke: tone(color).fill,
        lineWidth,
        lineCap: "round",
        trim: [0, toShare(share)],
        rotation: -90,
        width: size,
        height: size,
        accentable: true,
      }),
      center ?? null,
    );
  };

  // A capsule per value, bottom aligned. `current` marks one in full colour; the rest are dimmed.
  // `labels` go under the capsules and `names` are what VoiceOver reads for each one.
  const columns = (values, { max, height, width = 12, current, labels, names }) =>
    HStack(
      { spacing: 0, align: "bottom", maxWidth: "infinity" },
      values.map((value, index) => [
        index > 0 ? Spacer({ minLength: 2 }) : null,
        VStack(
          { spacing: 6 },
          ZStack(
            { align: "bottom", width, height },
            Capsule({
              fill: value > 0 ? accent.fill : track,
              opacity: value > 0 && index !== current ? 0.45 : 1,
              width,
              height: Math.max(width, height * toShare(value / max)),
              accentable: value > 0,
            }),
          ),
          text(labels[index], fontSize.caption, index === current ? "semibold" : "regular", {
            color: index === current ? palette.label : palette.tertiaryLabel,
            label: `${names[index]}, ${value}`,
          }),
        ),
      ]),
    );

  // The main action: filled with the label colour, 40 pt tall, as wide as it is given.
  const primaryButton = (action, { icon, title, label }) =>
    Button(
      { action },
      HStack(
        {
          spacing: 6,
          height: 40,
          maxWidth: "infinity",
          padding: { horizontal: 16 },
          background: palette.label,
          clip: "capsule",
        },
        Icon(icon, { font: fontSize.title, weight: "semibold", color: palette.background, label }),
        title ? text(title, fontSize.body, "semibold", { color: palette.background }) : null,
      ),
    );

  // A round outlined button with an icon only. `enabled: false` keeps its place but dims it.
  const iconButton = (action, { icon, label, enabled = true }) =>
    Button(
      { action, hidden: !enabled },
      Icon(icon, {
        label,
        font: fontSize.title,
        weight: "semibold",
        color: palette.label,
        width: 40,
        height: 40,
        border: outline,
        clip: "circle",
      }),
    );

  const icon = (name, size, label) =>
    Icon(name, { font: size, style: "fill", color: accent.text, label });

  // Layout. A fixed gap, a gap that grows, and how many rows of a height fit in a room.
  const gap = size => Spacer({ minLength: size, maxHeight: size });
  const space = (size = 0) => Spacer({ minLength: size });
  const rowsThatFit = (room, rowHeight, count = Infinity) =>
    Math.max(0, Math.min(count, Math.floor(room / rowHeight)));

  // A small title row: icon and title in the accent, with something at the trailing end.
  const header = (title, { icon: name, trailing } = {}) =>
    HStack(
      { spacing: 6, ...fullWidth },
      name ? Icon(name, { font: fontSize.caption, style: "fill", color: accent.text }) : null,
      text(title, fontSize.caption, "semibold", { color: accent.text, textCase: "uppercase" }),
      Spacer({ minLength: 4 }),
      typeof trailing === "string" ? tertiary(trailing) : (trailing ?? null),
    );

  // A round mark at the start of a row: an icon or one or two letters on a tinted circle.
  // `done` greys it out for rows that are finished or past.
  const mark = (content, { size = 30, done = false } = {}) =>
    ZStack(
      { width: size, height: size },
      Circle({ fill: done ? palette.label : accent.fill, opacity: done ? 0.08 : 0.18 }),
      content,
    );
  const badge = (name, label, { size = 30, done = false } = {}) =>
    mark(
      Icon(name, {
        font: Math.round(size * 0.5),
        style: "fill",
        color: done ? palette.tertiaryLabel : accent.text,
        label,
      }),
      { size, done },
    );
  const letter = (value, { size = 30, done = false, label } = {}) =>
    mark(
      text(String(value).slice(0, 2), Math.round(size * 0.45), "bold", {
        color: done ? palette.tertiaryLabel : accent.text,
        label: label ?? String(value),
      }),
      { size, done },
    );

  // A list row: a lead mark, a title with an optional detail line, and a value at the end.
  const row = (title, { lead, detail, value, height = 44 } = {}) =>
    HStack(
      { spacing: 10, height, ...fullWidth },
      lead ?? null,
      VStack(
        { align: "leading", spacing: 1, ...fullWidth },
        text(title, fontSize.body, "semibold"),
        detail ? secondary(detail, fontSize.caption) : null,
      ),
      value === undefined || value === null ? null : text(value, fontSize.body, "semibold", plain),
    );

  // A short tag in a tinted capsule.
  const chip = (value, props = {}) =>
    text(value, fontSize.caption, "semibold", {
      color: accent.text,
      background: { color: accent.fill, opacity: 0.18 },
      padding: { horizontal: 8, vertical: 3 },
      clip: "capsule",
      fixedSize: true,
      ...props,
    });

  // A horizontal bar filled to `share` (0 to 1), with the rest as the track.
  const bar = (share, { height = 8, color } = {}) =>
    ZStack(
      { align: "leading", height, maxWidth: "infinity", clip: "capsule" },
      Rectangle({ fill: trackOf(color) }),
      Path({
        d: [["M", 0, 0], ["L", toShare(share), 0], ["L", toShare(share), 1], ["L", 0, 1], ["Z"]],
        fill: tone(color).fill,
        accentable: true,
        maxWidth: "infinity",
        maxHeight: "infinity",
      }),
    );

  // A labelled bar: name and value on one line, the bar under them.
  const barRow = (name, value, share, { color } = {}) =>
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      HStack(
        { spacing: 8, ...fullWidth },
        text(name, fontSize.body, "semibold", { minScale: 0.8 }),
        Spacer({ minLength: 4 }),
        secondary(value, fontSize.body, plain),
      ),
      bar(share, { color }),
    );

  // Rings inside each other, one per share, from the outside in.
  // Every ring has the same width and its own colour from `accentSeries`, unless `colors` names them.
  const rings = (diameter, shares, center, colors = accentSeries) => {
    const lineWidth = Math.round(diameter * 0.11);
    return ZStack(
      { width: diameter, height: diameter },
      shares.map((share, index) =>
        ring(diameter - index * 2 * (lineWidth + 2), share, null, {
          lineWidth,
          color: colors[index % colors.length],
        }),
      ),
      center ?? null,
    );
  };

  // A smooth line over values, with a soft fill under it.
  const curve = (values, { height } = {}) =>
    Chart({
      type: "line",
      data: values,
      color: accent.fill,
      smooth: true,
      lineWidth: 3,
      fill: { from: 0.3, to: 0 },
      // No axis labels: a widget is too small for them, and the words beside say the values.
      xAxis: false,
      yAxis: false,
      ...(height ? { height } : {}),
      maxWidth: "infinity",
    });

  // A live clock that the iPhone moves on its own. With `start`, a count from start to end.
  const timer = (end, { start, size = fontSize.hero } = {}) =>
    Text(start === undefined ? { date: end, style: "timer" } : { timerInterval: [start, end] }, {
      font: size,
      weight: "bold",
      color: accent.text,
      accentable: true,
      ...plain,
    });

  // A quiet panel for grouped content.
  const panel = (props, ...children) =>
    VStack(
      {
        align: "leading",
        spacing: 4,
        padding: 10,
        background: { color: palette.label, opacity: 0.06 },
        cornerRadius: 12,
        ...fullWidth,
        ...props,
      },
      children,
    );

  // What to show when there is nothing to show: an icon, a line and an optional note.
  const empty = (name, title, note) =>
    VStack(
      { spacing: 6, ...stretch },
      Icon(name, { font: fontSize.number, style: "fill", color: palette.tertiaryLabel }),
      text(title, fontSize.body, "semibold", { textAlign: "center", lineLimit: 2 }),
      note ? secondary(note, fontSize.caption, { textAlign: "center", lineLimit: 2 }) : null,
    );

  // A second action: an outlined capsule with a title and an optional icon.
  const quietButton = (action, { icon: name, title, label, args } = {}) =>
    Button(
      { action, ...(args ? { args } : {}) },
      HStack(
        { spacing: 6, height: 32, padding: { horizontal: 12 }, border: outline, clip: "capsule" },
        name ? Icon(name, { font: fontSize.caption, weight: "semibold", label }) : null,
        title ? text(title, fontSize.caption, "semibold") : null,
      ),
    );

  // The same capsule as a link that opens a web address.
  const linkButton = (url, title, { icon: name } = {}) =>
    Link(
      url,
      HStack(
        { spacing: 6, height: 32, padding: { horizontal: 12 }, border: outline, clip: "capsule" },
        name ? Icon(name, { font: fontSize.caption, weight: "semibold" }) : null,
        text(title, fontSize.caption, "semibold"),
      ),
    );

  // Tabs: one capsule per option; the selected one is filled. Each tap calls
  // `action` with { value }.
  const tabs = (options, selected, action) =>
    HStack(
      { spacing: 4, ...fullWidth },
      options.map(([value, title]) =>
        Button(
          { action, args: { value } },
          text(title, fontSize.caption, "semibold", {
            color: value === selected ? palette.background : palette.secondaryLabel,
            background:
              value === selected ? palette.label : { color: palette.label, opacity: 0.06 },
            height: 28,
            padding: { horizontal: 10 },
            clip: "capsule",
          }),
        ),
      ),
    );

  return {
    accent,
    track,
    accentSeries,
    tone,
    root,
    text,
    secondary,
    tertiary,
    hero,
    ring,
    columns,
    primaryButton,
    iconButton,
    icon,
    gap,
    space,
    rowsThatFit,
    header,
    badge,
    letter,
    row,
    chip,
    bar,
    barRow,
    rings,
    curve,
    timer,
    panel,
    empty,
    quietButton,
    linkButton,
    tabs,
  };
}
// End of design system.

// Jira Sprint Board: the issues of one project's open sprint by status, as bars, and how many
// open ones are yours. A tap on a bar opens that status of the sprint in Jira.

const SITE = "example.atlassian.net"; // your Jira site; put it in hosts in widget.json too
const PROJECT = "WEB"; // the project key
const KEEP = 100; // issues read from each load
const REFRESH_MINUTES = 30;

const ui = designSystem("blue");
const SPRINT = `project = "${PROJECT}" AND sprint in openSprints()`;

// Jira's three status groups, in the order work flows.
const GROUPS = [
  { key: "new", name: "To do", jql: "To Do", short: "To do" },
  { key: "indeterminate", name: "In progress", jql: "In Progress", short: "Doing" },
  { key: "done", name: "Done", jql: "Done", short: "Done" },
];
const groupRank = key =>
  Math.max(
    0,
    GROUPS.findIndex(group => group.key === key),
  );

const clean = value => (typeof value === "string" ? value.trim() : "");
const search = jql => `https://${SITE}/issues/?jql=${encodeURIComponent(jql)}`;

// A connector reply carries its body in data, or as JSON text.
function bodyOf(reply, tool) {
  if (reply?.data !== undefined && reply.data !== null) return reply.data;
  try {
    return JSON.parse(reply?.text);
  } catch {
    throw new Error(`${tool} sent an unexpected reply`);
  }
}

async function findCloudId() {
  const sites = bodyOf(await connector.call("getAccessibleAtlassianResources", {}), "Atlassian");
  const site = (Array.isArray(sites) ? sites : []).find(
    item => clean(item?.url).replace(/\/$/, "") === `https://${SITE}`,
  );
  if (!site?.id) throw new Error(`No access to ${SITE}`);
  return String(site.id);
}

async function findMe() {
  const me = bodyOf(await connector.call("atlassianUserInfo", {}), "Atlassian");
  return clean(me?.account_id ?? me?.accountId);
}

// Count issues by status name, keeping each status's group, and count your open ones.
function tally(issues, me) {
  const byStatus = new Map();
  let mine = 0;
  for (const issue of issues) {
    const status = issue?.fields?.status;
    if (!status) continue;
    const name = (clean(status.name) || "No status").slice(0, 30);
    const group = clean(status.statusCategory?.key) || "new";
    const entry = byStatus.get(name) ?? { name, count: 0, group };
    entry.count += 1;
    byStatus.set(name, entry);
    if (me && group !== "done" && issue.fields.assignee?.accountId === me) mine += 1;
  }
  const statuses = [...byStatus.values()].sort(
    (a, b) => groupRank(a.group) - groupRank(b.group) || b.count - a.count,
  );
  return { statuses, mine };
}

const groupTotals = state =>
  GROUPS.map(group => ({
    ...group,
    count: state.statuses
      .filter(status => status.group === group.key)
      .reduce((sum, status) => sum + status.count, 0),
    url: search(`${SPRINT} AND statusCategory = "${group.jql}"`),
  }));

const totalText = state => `${state.total}${state.more ? "+" : ""}`;
const doneCount = state => groupTotals(state)[2].count;
const sprintTitle = `${PROJECT} sprint`;

// Over `limit` statuses, the biggest stay in flow order and the rest go into Other.
function statusRows(state, limit) {
  let rows = state.statuses.map(status => ({
    ...status,
    url: search(`${SPRINT} AND status = "${status.name.replace(/"/g, "")}"`),
  }));
  if (rows.length > limit) {
    const keep = new Set(
      [...rows]
        .sort((a, b) => b.count - a.count)
        .slice(0, limit - 1)
        .map(row => row.name),
    );
    const rest = rows.filter(row => !keep.has(row.name));
    rows = [
      ...rows.filter(row => keep.has(row.name)),
      { name: "Other", count: rest.reduce((sum, row) => sum + row.count, 0), url: search(SPRINT) },
    ];
  }
  return rows;
}

const bars = (rows, total, spacing = 8) =>
  VStack(
    { spacing, ...fullWidth },
    rows.map(row => Link(row.url, ui.barRow(row.name, String(row.count), row.count / total))),
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const mineHero = state =>
  ui.hero(
    "Your open issues",
    String(state.mine),
    `${totalText(state)} in ${sprintTitle}, ${doneCount(state)} done`,
  );

const groupTiles = state =>
  HStack(
    { spacing: 8, ...fullWidth },
    groupTotals(state).map(group =>
      Link(
        group.url,
        ui.panel(
          { spacing: 2 },
          ui.secondary(group.short),
          ui.text(group.count, fontSize.number, "bold", { contentTransition: "numericText" }),
        ),
      ),
    ),
  );

function renderEmpty(ctx) {
  const state = ctx.state;
  let view = ["kanban", "Sprint board", "One moment"];
  if (ctx.loadError) view = ["cloud-slash", "No sprint now", "Jira did not answer"];
  else if (state.loadedAt) view = ["kanban", "No open sprint", `Project ${PROJECT}`];
  return VStack({ ...ui.root, spacing: 0 }, ui.empty(...view));
}

function renderSmall(state) {
  const done = doneCount(state);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(sprintTitle, { icon: "kanban" }),
    ui.space(4),
    ui.hero("Yours open", String(state.mine)),
    ui.space(4),
    Link(
      search(SPRINT),
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.bar(done / state.total),
        ui.secondary(`${done} of ${totalText(state)} done`, fontSize.caption, fullWidth),
      ),
    ),
  );
}

function renderMedium(state) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 96, maxHeight: "infinity" },
      ui.hero("Yours open", String(state.mine), sprintTitle),
      ui.space(4),
      refreshButton(),
    ),
    bars(groupTotals(state), state.total, 10),
  );
}

function renderLarge(ctx, state) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 8, align: "top", ...fullWidth }, mineHero(state), refreshButton()),
    extraLarge ? [ui.space(16), groupTiles(state)] : null,
    ui.space(16),
    bars(statusRows(state, extraLarge ? 7 : 5), state.total),
  );
}

widget = {
  layout: 2,
  initialState: { cloudId: "", me: "", statuses: [], total: 0, mine: 0, more: false, loadedAt: 0 },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const state = ctx.state;
    if (!state.cloudId) state.cloudId = await findCloudId();
    if (!state.me) state.me = await findMe();
    const body = bodyOf(
      await connector.call("searchJiraIssuesUsingJql", {
        cloudId: state.cloudId,
        jql: `${SPRINT} ORDER BY Rank ASC`,
        fields: ["status", "assignee"],
        maxResults: KEEP,
      }),
      "Jira",
    );
    if (!Array.isArray(body?.issues)) throw new Error("Jira sent an unexpected reply");
    const { statuses, mine } = tally(body.issues, state.me);
    Object.assign(state, {
      statuses,
      mine,
      total: statuses.reduce((sum, status) => sum + status.count, 0),
      more:
        Boolean(body.nextPageToken) ||
        body.isLast === false ||
        Number(body.total) > body.issues.length,
      loadedAt: ctx.now,
    });
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const state = ctx.state;
    if (!state.total) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(state);
    if (ctx.family === "medium") return renderMedium(state);
    return renderLarge(ctx, state);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("kanban", { font: 17, label: "Yours open" }),
        Text(ctx.state.loadedAt ? String(ctx.state.mine) : "-", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
        }),
      ),
    rectangular(ctx) {
      const state = ctx.state;
      let line = "Not loaded yet";
      if (state.loadedAt) line = state.total ? `${state.mine} yours open` : "No open sprint";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(sprintTitle, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1, minScale: 0.6 }),
        state.total
          ? Text(`${doneCount(state)} of ${totalText(state)} done`, { font: 15, lineLimit: 1 })
          : null,
      );
    },
    inline: ctx =>
      Text(ctx.state.total ? `${ctx.state.mine} open, ${sprintTitle}` : sprintTitle, {
        lineLimit: 1,
        minScale: 0.6,
      }),
  },
};
