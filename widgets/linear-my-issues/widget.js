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

// Linear My Issues: your Linear issues in progress, most urgent first, with Done on each one.

const STATE = "In Progress"; // the status your team uses for work in progress
const KEEP = 20; // issues kept from each load
const REFRESH_MINUTES = 30;
const CONFIRM_MS = 20000; // how long "Tap again" waits when Linear asks to confirm

const ui = designSystem("orange");

// Linear priorities: 1 urgent, 2 high, 3 medium, 4 low, 0 none.
const PRIORITIES = {
  1: { name: "Urgent", icon: "warning-diamond" },
  2: { name: "High", icon: "cell-signal-high" },
  3: { name: "Medium", icon: "cell-signal-medium" },
  4: { name: "Low", icon: "cell-signal-low" },
  0: { name: "No priority", icon: "cell-signal-none" },
};

const clean = value => (typeof value === "string" ? value.trim() : "");
const linearLink = value =>
  /^https:\/\/linear\.app\/\S*$/.test(clean(value)) && !clean(value).includes("\\")
    ? clean(value)
    : "";

function priorityOf(value) {
  const number = Number(typeof value === "object" && value !== null ? value.value : value);
  return Number.isInteger(number) && number >= 0 && number <= 4 ? number : 0;
}
const isHot = issue => issue.priority === 1 || issue.priority === 2;
const order = priority => (priority === 0 ? 5 : priority);

// The reply may come wrapped in data. Any other shape throws, so a failed load never reads as
// "All done".
function readIssues(reply) {
  const body = reply && typeof reply === "object" && "data" in reply ? reply.data : reply;
  const list = Array.isArray(body) ? body : body?.issues;
  if (!Array.isArray(list)) throw new Error("Linear sent an unexpected reply");
  const issues = list
    .filter(issue => issue?.id)
    .map(issue => ({
      id: String(issue.id),
      key: clean(issue.identifier).slice(0, 16),
      title: (clean(issue.title) || "Untitled").slice(0, 200),
      priority: priorityOf(issue.priority),
      url: linearLink(issue.url),
      updated: Date.parse(issue.updatedAt) || 0,
    }))
    .sort((a, b) => order(a.priority) - order(b.priority) || b.updated - a.updated);
  return {
    issues: issues.slice(0, KEEP),
    more: Boolean(body?.hasNextPage) || issues.length > KEEP,
  };
}

const issues = ctx => ctx.state.issues;
const countText = (ctx, count) => `${count}${ctx.state.more ? "+" : ""}`;
const issueCount = (ctx, count) =>
  `${countText(ctx, count)} ${count === 1 && !ctx.state.more ? "issue" : "issues"}`;
const isArmed = (ctx, issue) => ctx.state.armed?.id === issue.id && ctx.state.armed.until > ctx.now;

// A 32 pt round target, so the small glyph is easy to tap.
const refreshButton = Button(
  { action: "refresh" },
  ZStack(
    { width: 32, height: 32 },
    Circle({ fill: palette.label, opacity: 0.06 }),
    Icon("arrow-clockwise", {
      font: fontSize.caption,
      weight: "semibold",
      color: palette.secondaryLabel,
      label: "Refresh",
    }),
  ),
);

const openIssue = (issue, child) => (issue.url ? Link(issue.url, child) : child);

const title = (issue, lines) =>
  ui.text(issue.title, fontSize.caption, "semibold", {
    lineLimit: lines,
    privacy: true,
    ...fullWidth,
  });

const detail = issue =>
  HStack(
    { spacing: 6, ...fullWidth },
    issue.key ? ui.secondary(issue.key, fontSize.caption, { privacy: true, ...plain }) : null,
    ui.text(
      PRIORITIES[issue.priority].name,
      fontSize.caption,
      isHot(issue) ? "semibold" : "regular",
      {
        color: isHot(issue) ? ui.accent.text : palette.secondaryLabel,
      },
    ),
    ui.space(0),
  );

const priorityBadge = issue =>
  ui.badge(PRIORITIES[issue.priority].icon, `${PRIORITIES[issue.priority].name} priority`, {
    done: !isHot(issue),
  });

// Done is a button in small and medium. Large and up use a check toggle on each row,
// since a button on every row uses more memory than a widget gets.
const doneButton = (ctx, issue) =>
  ui.quietButton("done", {
    title: isArmed(ctx, issue) ? "Tap again" : "Done",
    args: { id: issue.id },
  });

const doneToggle = (ctx, issue) =>
  Toggle(
    { isOn: false, style: "check", action: "done", args: { id: issue.id } },
    ui.text(isArmed(ctx, issue) ? "Tap again" : "Done", fontSize.caption, "semibold"),
  );

function emptyState(ctx) {
  if (ctx.loadError && !ctx.state.loadedAt) {
    return ui.empty("cloud-slash", "No issues now", "Linear didn't answer");
  }
  if (!ctx.state.loadedAt) return ui.empty("list-checks", "In progress", "One moment");
  if (ctx.state.more) return ui.empty("list-checks", "Nothing loaded", "Refresh to try again");
  return ui.empty("check-circle", "All done", "Nothing in progress");
}

const tile = (name, value, accent) =>
  ui.panel(
    { spacing: 2 },
    ui.secondary(name, fontSize.caption),
    ui.text(value, fontSize.number, "bold", {
      color: accent ? ui.accent.text : palette.label,
      contentTransition: "numericText",
    }),
  );

function renderSmall(ctx, list) {
  const issue = list[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(`${countText(ctx, list.length)} in progress`, { icon: "list-checks" }),
    ui.gap(8),
    openIssue(issue, title(issue, 2)),
    ui.gap(4),
    detail(issue),
    ui.space(8),
    doneButton(ctx, issue),
  );
}

function renderList(ctx, list) {
  const medium = ctx.family === "medium";
  const extraLarge = ctx.family === "extraLarge";
  const rowHeight = medium ? 38 : 52;
  // The header is as tall as its 32 pt refresh button; medium keeps a tighter gap under it.
  const headerGap = medium ? 4 : 8;
  const room = ctx.height - 40 - 32 - headerGap - (extraLarge ? 92 : 0);
  // Medium has no room for a "more" line; the header count covers it.
  let count = ui.rowsThatFit(room, rowHeight, list.length);
  if (!medium && count < list.length) count = ui.rowsThatFit(room - 18, rowHeight, list.length);
  const shown = list.slice(0, count);
  const urgent = list.filter(issue => issue.priority === 1).length;
  const high = list.filter(issue => issue.priority === 2).length;

  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(`${issueCount(ctx, list.length)} in progress`, {
      icon: "list-checks",
      trailing: refreshButton,
    }),
    ui.gap(headerGap),
    extraLarge
      ? [
          HStack(
            { spacing: 8, ...fullWidth },
            tile("Urgent", urgent, urgent > 0),
            tile("High", high, high > 0),
            tile("Other", countText(ctx, list.length - urgent - high), false),
          ),
          ui.gap(12),
        ]
      : null,
    shown.map(issue =>
      HStack(
        { spacing: 12, height: rowHeight, ...fullWidth },
        openIssue(
          issue,
          HStack(
            { spacing: 10, ...fullWidth },
            medium ? null : priorityBadge(issue),
            VStack(
              { align: "leading", spacing: 2, ...fullWidth },
              title(issue, medium ? 1 : 2),
              detail(issue),
            ),
          ),
        ),
        medium ? doneButton(ctx, issue) : doneToggle(ctx, issue),
      ),
    ),
    ui.space(0),
    !medium && list.length > shown.length
      ? ui.tertiary(`${list.length - shown.length} more in Linear`, fontSize.caption, fullWidth)
      : null,
  );
}

widget = {
  layout: 2,
  initialState: { issues: [], more: false, loadedAt: 0, armed: null },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const reply = await connector.call("list_issues", {
      assignee: "me",
      state: STATE,
      limit: KEEP + 1,
      orderBy: "updatedAt",
    });
    Object.assign(ctx.state, readIssues(reply), { loadedAt: ctx.now });
  },

  // Redraw when "Tap again" runs out.
  timeline(ctx) {
    const until = ctx.state.armed?.until;
    return until > ctx.now ? [{ at: until, state: { armed: null } }] : [];
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    // Moves the issue to Done in Linear. Linear may ask to confirm first: then the row reads
    // "Tap again" and the next tap sends it.
    async done(ctx, args) {
      const id = args?.id;
      if (!ctx.state.issues.some(issue => issue.id === id)) return;
      try {
        await connector.call("save_issue", { id, state: "Done" });
      } catch (error) {
        if (!error?.confirm) throw error;
        ctx.state.armed = { id, until: ctx.now + CONFIRM_MS };
        return;
      }
      ctx.state.issues = ctx.state.issues.filter(issue => issue.id !== id);
      ctx.state.armed = null;
      // More issues wait in Linear: load them. The issue is already done, so a failed load is fine.
      if (ctx.state.more) await widget.load(ctx).catch(() => {});
    },
  },

  render(ctx) {
    const list = issues(ctx);
    if (list.length === 0) return VStack({ ...ui.root, spacing: 0 }, emptyState(ctx));
    if (ctx.family === "small") return renderSmall(ctx, list);
    return renderList(ctx, list);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("list-checks", { font: 17, label: "Issues in progress" }),
        Text(ctx.state.loadedAt ? countText(ctx, issues(ctx).length) : "-", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      ),
    rectangular: ctx => {
      const list = issues(ctx);
      let line = "Not loaded yet";
      if (ctx.state.loadedAt) {
        line = list.length ? issueCount(ctx, list.length) : "All done";
      }
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("In progress", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1 }),
        list[0] ? Text(list[0].title, { font: 15, lineLimit: 1, privacy: true }) : null,
      );
    },
    inline: ctx => {
      const count = issues(ctx).length;
      if (!ctx.state.loadedAt) return Text("Issues in progress");
      return Text(count ? `${issueCount(ctx, count)} in progress` : "No issues in progress");
    },
  },
};
