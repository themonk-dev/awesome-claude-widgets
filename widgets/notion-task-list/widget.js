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

// Notion Task List: today's open tasks from one saved Notion view, with Done on each row.

// The saved view of your task database (it starts with view://), and its property names.
const VIEW = "view://5c8e0000-0000-4000-8000-0000000000a1";
const TITLE_PROPERTY = "Name";
const DONE_PROPERTY = "Done";
const DUE_PROPERTY = "Due";
const KEEP = 20; // tasks one load keeps

const ui = designSystem("orange");

const DAY = 86400000;

const asText = value => (typeof value === "string" ? value.trim() : "");
// Notion sends rich text as Markdown: keep the words of links, drop the marks.
const plainText = value =>
  asText(value)
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const isTicked = value => value === true || value === "__YES__" || value === "Yes";
const pageId = row => {
  const found = /([0-9a-f]{32})/i.exec((asText(row.id) || asText(row.url)).replaceAll("-", ""));
  return found ? found[1].toLowerCase() : "";
};

const count = (n, word) => `${n} ${String(n) === "1" ? word : `${word}s`}`;

const todayNumber = ctx =>
  Date.parse(
    `${new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone })}T00:00:00Z`,
  ) / DAY;
const dueNumber = due =>
  /^\d{4}-\d{2}-\d{2}$/.test(due) ? Date.parse(`${due}T00:00:00Z`) / DAY : NaN;

// A connector answers { text, data }. Some wrap their JSON as { result: "..." }.
function resultData(reply) {
  const parse = value => {
    try {
      return typeof value === "string" ? JSON.parse(value) : value;
    } catch {
      return null;
    }
  };
  let data = reply?.data ?? parse(reply?.text);
  if (data && Object.keys(data).length === 1 && typeof data.result === "string") {
    data = parse(data.result);
  }
  return data ?? null;
}

// Open tasks from the view. Any other shape fails the load, so it never reads as all done.
function tasksFrom(data) {
  const list = Array.isArray(data) ? data : data?.results;
  if (!Array.isArray(list)) throw new Error("notion-query-data-sources gave another shape");
  const open = list
    .filter(row => row && typeof row === "object" && pageId(row) && !isTicked(row[DONE_PROPERTY]))
    .map(row => ({
      id: pageId(row),
      title: (plainText(row[TITLE_PROPERTY]) || "Untitled").slice(0, 200),
      due: asText(row[`date:${DUE_PROPERTY}:start`] || row[DUE_PROPERTY]).slice(0, 10),
    }))
    .sort((a, b) => (a.due || "9").localeCompare(b.due || "9"));
  return { tasks: open.slice(0, KEEP), more: Boolean(data?.has_more) || open.length > KEEP };
}

// Tasks due today, late or with no date; a later one waits for its day.
function view(ctx) {
  const today = todayNumber(ctx);
  const daysLeft = task => dueNumber(task.due) - today;
  const tasks = (ctx.state.tasks ?? []).filter(task => !(daysLeft(task) > 0));
  const isLate = task => daysLeft(task) < 0;
  const when = task => {
    const days = daysLeft(task);
    if (Number.isNaN(days)) return "No date";
    return days < 0 ? `${count(-days, "day")} late` : "Today";
  };
  const total = `${tasks.length}${ctx.state.more ? "+" : ""}`;
  return { tasks, isLate, when, daysLeft, total };
}

const pageUrl = task => `https://www.notion.so/${task.id}`;

const doneLabel = (ctx, task) =>
  ctx.state.confirm?.id === task.id && ctx.state.confirm.until > ctx.now ? "Tap again" : "Done";

const whenText = (v, task, size) =>
  ui.text(v.when(task), size, v.isLate(task) ? "semibold" : "regular", {
    color: v.isLate(task) ? ui.accent.text : palette.secondaryLabel,
    privacy: true,
  });

// A row: title over when it's due, Done at the end. A check toggle from large up.
function taskRow(ctx, v, task, height, roomy) {
  const done = roomy
    ? Toggle(
        { isOn: false, style: "check", action: "done", args: { id: task.id }, font: 17 },
        ui.text(doneLabel(ctx, task), fontSize.caption, "semibold"),
      )
    : ui.quietButton("done", { title: doneLabel(ctx, task), args: { id: task.id } });
  return HStack(
    { spacing: 10, height, ...fullWidth },
    Link(
      pageUrl(task),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(task.title, fontSize.body, "semibold", {
          lineLimit: roomy ? 2 : 1,
          privacy: true,
          ...fullWidth,
        }),
        whenText(v, task, fontSize.caption),
      ),
    ),
    done,
  );
}

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function emptyState(ctx, small) {
  const [icon, title, note] = ctx.loadError
    ? ["cloud-slash", "Not loaded", "Try again soon"]
    : !ctx.state.at
      ? ["list-checks", "Today", "One moment"]
      : ["check-circle", "All done", "Nothing left today"];
  return ZStack(
    { align: "topTrailing", ...stretch },
    ui.empty(icon, title, note),
    small ? null : refreshButton(),
  );
}

function renderSmall(ctx, v) {
  const task = v.tasks[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(`${v.total} today`, { icon: "list-checks" }),
    ui.gap(8),
    Link(
      pageUrl(task),
      ui.text(task.title, fontSize.body, "semibold", { lineLimit: 2, privacy: true, ...fullWidth }),
    ),
    ui.gap(4),
    whenText(v, task, fontSize.caption),
    ui.space(6),
    ui.quietButton("done", { icon: "check", title: doneLabel(ctx, task), args: { id: task.id } }),
  );
}

function renderList(ctx, v) {
  const extraLarge = ctx.family === "extraLarge";
  const medium = ctx.family === "medium";
  const room = ctx.height - 80 - (extraLarge ? 92 : 0);
  const rows = Math.max(1, ui.rowsThatFit(room, medium ? 40 : 56, 6));
  const totals = HStack(
    { spacing: 8, ...fullWidth },
    [
      ["Late", task => v.isLate(task)],
      ["Today", task => v.daysLeft(task) === 0],
      ["No date", task => Number.isNaN(v.daysLeft(task))],
    ].map(([name, test], index) => {
      const value = v.tasks.filter(test).length;
      return ui.panel(
        {},
        ui.secondary(name),
        ui.text(value, fontSize.number, "bold", {
          color: index === 0 && value > 0 ? ui.accent.text : palette.label,
        }),
      );
    }),
  );
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, height: 40, ...fullWidth },
      ui.header(`${count(v.total, "task")} today`, { icon: "list-checks" }),
      refreshButton(),
    ),
    extraLarge ? [totals, ui.gap(16)] : null,
    List(
      { id: "tasks", spacing: 0 },
      v.tasks.map(task => taskRow(ctx, v, task, Math.floor(room / rows), !medium)),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { tasks: [], more: false, at: 0, confirm: null },
  refreshMinutes: 30,

  async load(ctx) {
    const reply = await connector.call("notion-query-data-sources", {
      mode: "view",
      view_url: VIEW,
    });
    Object.assign(ctx.state, tasksFrom(resultData(reply)), { at: ctx.now });
  },

  timeline(ctx) {
    const date = new Date(ctx.now);
    const entries = [
      {
        at: new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime() + 1000,
        state: {},
      },
    ];
    const confirm = ctx.state.confirm;
    if (confirm && confirm.until > ctx.now)
      entries.unshift({ at: confirm.until, state: { confirm: null } });
    return entries;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    // Done ticks the page's Done box. Some accounts ask for a second tap before the change goes.
    async done(ctx, args) {
      const state = ctx.state;
      const id = args?.id;
      if (!state.tasks.some(task => task.id === id)) return;
      let reply;
      try {
        reply = await connector.call("notion-update-page", {
          page_id: id,
          command: "update_properties",
          properties: { [DONE_PROPERTY]: "__YES__" },
        });
      } catch (error) {
        if (!error?.confirm) throw error;
        state.confirm = { id, until: ctx.now + 20000 };
        return;
      }
      const warnings = resultData(reply)?.warnings;
      if (Array.isArray(warnings) && warnings.length > 0)
        throw new Error("Notion did not tick the task");
      state.tasks = state.tasks.filter(task => task.id !== id);
      state.confirm = null;
    },
  },

  render(ctx) {
    const v = view(ctx);
    const small = ctx.family === "small";
    if (v.tasks.length === 0) return VStack({ ...ui.root, spacing: 0 }, emptyState(ctx, small));
    if (small) return renderSmall(ctx, v);
    return renderList(ctx, v);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("list-checks", { font: 17, label: "Tasks today" }),
        Text(ctx.state.at ? view(ctx).total : "-", { font: 20, weight: "bold", lineLimit: 1 }),
      ),
    rectangular: ctx => {
      const v = view(ctx);
      const first = v.tasks[0];
      const line = !ctx.state.at
        ? "Not loaded yet"
        : first
          ? `${count(v.total, "task")} open`
          : "All done";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Today", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1 }),
        first ? Text(first.title, { font: 15, lineLimit: 1, privacy: true }) : null,
      );
    },
    inline: ctx => {
      const v = view(ctx);
      if (!ctx.state.at) return Text("Tasks today");
      return Text(v.tasks.length ? `${count(v.total, "task")} today` : "No tasks today");
    },
  },
};
