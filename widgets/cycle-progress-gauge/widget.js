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

// Cycle Progress Gauge: done against total issues in your Linear team's current cycle, with the
// days left. A tap on the ring or the numbers opens the cycle in Linear.

const TEAM = "WEB"; // your team key, the letters before an issue number, like WEB in WEB-142
// Used only when Linear sends no status type: names that count as done, and names left out.
const DONE_NAMES = ["Done", "Completed"];
const DROP_NAMES = ["Canceled", "Cancelled", "Duplicate"];
const REFRESH_MINUTES = 30;
const MOST_ISSUES = 250;
const DAY = 86400000;

const ui = designSystem("green");
// Flow order of status types: done first, then work, then to do and backlog.
const TYPE_ORDER = { completed: 4, started: 3, unstarted: 2, triage: 1, backlog: 0 };

const trimmed = value => (typeof value === "string" ? value.trim() : "");
const linearLink = value =>
  /^https:\/\/linear\.app\/[^\s\\]*$/.test(trimmed(value)) ? trimmed(value) : "";
const workspaceOf = url =>
  /^https:\/\/linear\.app\/([\w-]+)\/issue\//.exec(trimmed(url))?.[1] ?? "";

// A Linear tool may answer with a bare list or with { [key]: list }.
function listFrom(reply, key) {
  const body = reply?.data ?? reply;
  const list = Array.isArray(body) ? body : body?.[key];
  if (!Array.isArray(list)) throw new Error("Linear gave an unexpected reply");
  return { list, more: Boolean(body?.hasNextPage) };
}

function statusOf(issue) {
  const status = issue.status;
  const isObject = status && typeof status === "object";
  return {
    name: (trimmed(isObject ? status.name : status) || "No status").slice(0, 30),
    type: trimmed(issue.statusType || (isObject ? status.type : "")).toLowerCase(),
  };
}

// Counts the cycle's issues by status, leaving canceled and duplicate ones out.
function tally(issues) {
  const byName = new Map();
  let done = 0;
  let total = 0;
  for (const issue of issues) {
    if (!issue?.id) continue;
    const status = statusOf(issue);
    if (status.type === "canceled" || DROP_NAMES.includes(status.name)) continue;
    const isDone = status.type === "completed" || DONE_NAMES.includes(status.name);
    const entry = byName.get(status.name) ?? {
      name: status.name,
      count: 0,
      order: isDone ? 4 : (TYPE_ORDER[status.type] ?? 2),
    };
    entry.count += 1;
    byName.set(status.name, entry);
    total += 1;
    if (isDone) done += 1;
  }
  const split = [...byName.values()].sort((a, b) => b.order - a.order || b.count - a.count);
  return { done, total, split: split.map(({ name, count }) => ({ name, count })) };
}

function daysLeftText(ctx, end) {
  if (!end) return "No end date";
  if (end <= ctx.now) return "Cycle ended";
  const days = Math.ceil((end - ctx.now) / DAY);
  return days <= 1 ? "Last day" : `${days} days left`;
}

const dateText = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: ctx.timeZone,
  }).format(ms);

const cycleName = cycle => cycle.name || `Cycle ${cycle.number}`;
const countText = state => `${state.done} of ${state.total}${state.more ? "+" : ""}`;
const shareDone = state => (state.total ? state.done / state.total : 0);
const openCycle = (cycle, child) => (cycle.url ? Link(cycle.url, child) : child);

const refreshButton = Button(
  { action: "refresh" },
  Icon("arrow-clockwise", {
    font: fontSize.caption,
    weight: "semibold",
    color: palette.secondaryLabel,
    label: "Refresh",
    width: 32,
    height: 32,
  }),
);

function nothing(ctx) {
  if (ctx.loadError) return ui.empty("cloud-slash", "No cycle now", "Linear didn't answer");
  if (!ctx.state.loadedAt) return ui.empty("chart-pie-slice", "Cycle", "One moment");
  return ui.empty("calendar-blank", "No active cycle", `Team ${TEAM}`);
}

// The ring with the percent, the cycle name over done of total, and the days left.
function head(ctx, diameter) {
  const { cycle } = ctx.state;
  const share = shareDone(ctx.state);
  return openCycle(
    cycle,
    HStack(
      { spacing: 16, ...fullWidth },
      ui.ring(
        diameter,
        share,
        ui.text(`${Math.round(share * 100)}%`, diameter > 100 ? 20 : fontSize.title, "bold", {
          contentTransition: "numericText",
        }),
      ),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(cycleName(cycle)),
        ui.text(countText(ctx.state), fontSize.hero, "bold", {
          contentTransition: "numericText",
          accentable: true,
          minScale: 0.7,
        }),
        ui.secondary(daysLeftText(ctx, cycle.end)),
      ),
    ),
  );
}

// The status split as bars; past `most`, the rest go into Other.
function statusBars(ctx, most) {
  const { split, total } = ctx.state;
  const rest = split.slice(most - 1).reduce((sum, entry) => sum + entry.count, 0);
  const shown =
    split.length > most ? [...split.slice(0, most - 1), { name: "Other", count: rest }] : split;
  return VStack(
    { spacing: 10, ...fullWidth },
    ui.header("By status", { icon: "chart-bar-horizontal" }),
    shown.length
      ? shown.map(entry => ui.barRow(entry.name, String(entry.count), entry.count / total))
      : ui.secondary("No issues in this cycle", fontSize.body, fullWidth),
  );
}

// The cycle from start to end, filled up to today.
function timeLine(ctx) {
  const { start, end } = ctx.state.cycle;
  if (!start || end <= start) return null;
  return VStack(
    { spacing: 6, ...fullWidth },
    ui.bar((ctx.now - start) / (end - start), { height: 6 }),
    HStack(
      { ...fullWidth },
      ui.tertiary(`Started ${dateText(ctx, start)}`),
      ui.space(8),
      ui.tertiary(`Ends ${dateText(ctx, end)}`),
    ),
  );
}

function renderSmall(ctx) {
  const { cycle } = ctx.state;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 10, ...fullWidth },
      openCycle(cycle, ui.ring(44, shareDone(ctx.state))),
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.text(cycleName(cycle), fontSize.body, "semibold"),
        ui.secondary(daysLeftText(ctx, cycle.end), fontSize.caption),
      ),
    ),
    ui.space(4),
    ui.hero("Done", countText(ctx.state)),
  );
}

function renderTall(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 8, align: "top", ...fullWidth }, head(ctx, 120), refreshButton),
    extraLarge ? [ui.gap(16), timeLine(ctx)] : null,
    ui.space(12),
    statusBars(ctx, extraLarge ? 6 : 4),
  );
}

widget = {
  layout: 2,
  initialState: { cycle: null, done: 0, total: 0, more: false, split: [], loadedAt: 0 },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const cycles = listFrom(
      await connector.call("list_cycles", { teamId: TEAM, type: "current" }),
      "cycles",
    ).list;
    const cycle = cycles.find(item => item?.id);
    if (!cycle) {
      Object.assign(ctx.state, { cycle: null, done: 0, total: 0, more: false, split: [] });
      ctx.state.loadedAt = ctx.now;
      return;
    }
    const issues = listFrom(
      await connector.call("list_issues", {
        team: TEAM,
        cycle: String(cycle.id),
        limit: MOST_ISSUES,
      }),
      "issues",
    );
    const number = Math.round(Number(cycle.number)) || 0;
    const workspace = issues.list.map(issue => workspaceOf(issue?.url)).find(Boolean);
    const built =
      workspace && number
        ? `https://linear.app/${workspace}/team/${encodeURIComponent(TEAM)}/cycle/${number}`
        : "";
    Object.assign(ctx.state, tally(issues.list), {
      cycle: {
        number,
        name: trimmed(cycle.name).slice(0, 40),
        start: Date.parse(cycle.startsAt) || 0,
        end: Date.parse(cycle.endsAt) || 0,
        url: linearLink(cycle.url) || built,
      },
      more: issues.more,
      loadedAt: ctx.now,
    });
  },

  // Redraw as each day passes, so the days left move on, and when the cycle ends.
  timeline(ctx) {
    const end = ctx.state.cycle?.end;
    if (!(end > ctx.now)) return [];
    const times = [];
    for (let at = end; at > ctx.now && times.length < 30; at -= DAY) times.push(at + 1000);
    return times.reverse().map(at => ({ at, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    if (!ctx.state.cycle) return VStack({ ...ui.root }, nothing(ctx));
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") {
      return HStack({ ...ui.root, spacing: 8, align: "top" }, head(ctx, 106), refreshButton);
    }
    return renderTall(ctx);
  },

  lockScreen: {
    circular(ctx) {
      const { cycle, total, done } = ctx.state;
      const on = Boolean(cycle) && total > 0;
      return Gauge({
        value: on ? done : 0,
        max: on ? total : 1,
        valueLabel: on ? `${Math.round((done / total) * 100)}%` : "-",
        label: "Cycle",
        style: "circularCapacity",
      });
    },
    rectangular(ctx) {
      const { cycle, loadedAt } = ctx.state;
      let line = "No active cycle";
      if (!loadedAt) line = "Not loaded yet";
      else if (cycle) line = `${countText(ctx.state)} done`;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(cycle ? cycleName(cycle) : "Linear cycle", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        Text(line, { font: 15, lineLimit: 1 }),
        cycle
          ? Text(daysLeftText(ctx, cycle.end), {
              font: 15,
              color: palette.secondaryLabel,
              lineLimit: 1,
            })
          : null,
      );
    },
    inline: ctx =>
      Text(ctx.state.cycle ? `Cycle: ${countText(ctx.state)} done` : "Linear cycle", {
        lineLimit: 1,
      }),
  },
};
