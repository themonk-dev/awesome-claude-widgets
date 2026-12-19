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

// Asana Due Today: your open Asana tasks that are due today or late, with Complete on each.

const KEEP = 20; // tasks kept from each load
const REFRESH_MINUTES = 30;
const CONFIRM_MS = 20000; // how long "Tap again" waits when Asana asks to confirm
const DAY = 86400000;

const ui = designSystem("red");

const clean = value => (typeof value === "string" ? value.trim() : "");
const asanaLink = value =>
  /^https:\/\/app\.asana\.com\/\S*$/.test(clean(value)) ? clean(value) : "";
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// The calendar day of a moment in the widget's time zone, as "YYYY-MM-DD".
function localDay(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ms);
  const part = type => parts.find(item => item.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

const daysLate = (ctx, task) =>
  Math.round((Date.parse(localDay(ctx.now, ctx.timeZone)) - Date.parse(task.due)) / DAY);

function readTasks(reply) {
  const body = reply?.data;
  if (!Array.isArray(body?.data)) throw new Error("Asana sent an unexpected reply");
  const tasks = body.data
    .filter(task => task?.gid && !task.completed && /^\d{4}-\d{2}-\d{2}$/.test(clean(task.due_on)))
    .map(task => ({
      id: String(task.gid),
      title: (clean(task.name) || "Untitled").slice(0, 200),
      project: clean(task.projects?.[0]?.name).slice(0, 40),
      due: clean(task.due_on),
      url: asanaLink(task.permalink_url),
    }))
    .sort((a, b) => a.due.localeCompare(b.due));
  return { tasks: tasks.slice(0, KEEP), more: Boolean(body.next_page) || tasks.length > KEEP };
}

// Tasks due today or before. Later ones wait for their day.
const dueNow = ctx => (ctx.state.tasks ?? []).filter(task => daysLate(ctx, task) >= 0);
const countText = (ctx, count) => `${count}${ctx.state.more ? "+" : ""}`;
const whenText = (ctx, task) => {
  const late = daysLate(ctx, task);
  return late > 0 ? `${plural(late, "day")} late` : "Today";
};
const isArmed = (ctx, task) => ctx.state.armed?.id === task.id && ctx.state.armed.until > ctx.now;

// A 32 pt tap target that still fits beside the header.
const refreshButton = Button(
  { action: "refresh" },
  Icon("arrow-clockwise", {
    font: fontSize.caption,
    weight: "semibold",
    color: palette.secondaryLabel,
    width: 32,
    height: 32,
    label: "Refresh",
  }),
);

// Task titles and project names blur when the iPhone is locked.
const hidden = { privacy: true };

const openTask = (task, child) => (task.url ? Link(task.url, child) : child);

const when = (ctx, task) =>
  ui.text(whenText(ctx, task), fontSize.caption, daysLate(ctx, task) > 0 ? "semibold" : "regular", {
    color: daysLate(ctx, task) > 0 ? ui.accent.text : palette.secondaryLabel,
    fixedSize: true,
  });

const title = (task, lines = 2) =>
  ui.text(task.title, fontSize.caption, "semibold", { lineLimit: lines, ...fullWidth, ...hidden });

const detail = (ctx, task) =>
  HStack(
    { spacing: 4, ...fullWidth },
    task.project ? ui.secondary(`${task.project} ·`, fontSize.caption, hidden) : null,
    when(ctx, task),
  );

// Complete is a button in small and medium. Large and up use a check toggle on each row,
// since a button on every row uses more memory than a widget gets.
const completeButton = (ctx, task) =>
  ui.quietButton("complete", {
    title: isArmed(ctx, task) ? "Tap again" : "Complete",
    args: { id: task.id },
  });

const completeToggle = (ctx, task) =>
  Toggle(
    { isOn: false, style: "check", action: "complete", args: { id: task.id } },
    ui.text(isArmed(ctx, task) ? "Tap again" : "Complete", fontSize.caption, "semibold"),
  );

function emptyState(ctx) {
  if (ctx.loadError && !(ctx.state.tasks ?? []).length) {
    return ui.empty("cloud-slash", "No tasks now", "Asana didn't answer");
  }
  if (!ctx.state.loadedAt) return ui.empty("list-checks", "Due today", "One moment");
  if (ctx.state.more) return ui.empty("list-checks", "Nothing loaded", "Refresh to try again");
  return ui.empty("check-circle", "All clear", "Nothing due today");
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

function renderSmall(ctx, tasks) {
  const task = tasks[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(`${countText(ctx, tasks.length)} due`, { icon: "list-checks" }),
    ui.gap(8),
    openTask(task, title(task, 2)),
    ui.gap(4),
    when(ctx, task),
    ui.space(8),
    completeButton(ctx, task),
  );
}

function renderList(ctx, tasks) {
  const medium = ctx.family === "medium";
  const extraLarge = ctx.family === "extraLarge";
  const rowHeight = medium ? 42 : 52;
  const room = ctx.height - 40 - 36 - (extraLarge ? 92 : 0);
  // Medium has no room for a "more" line; the header count covers it.
  let count = ui.rowsThatFit(room, rowHeight, tasks.length);
  if (!medium && count < tasks.length) count = ui.rowsThatFit(room - 18, rowHeight, tasks.length);
  const shown = tasks.slice(0, count);
  const late = tasks.filter(task => daysLate(ctx, task) > 0).length;
  const projects = new Set(tasks.map(task => task.project).filter(Boolean)).size;
  const label = `${plural(tasks.length, "task")} due`.replace(/^\d+/, countText(ctx, tasks.length));

  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { height: 32, ...fullWidth },
      ui.header(label, { icon: "list-checks", trailing: refreshButton }),
    ),
    ui.gap(4),
    extraLarge
      ? [
          HStack(
            { spacing: 8, ...fullWidth },
            tile("Late", late, late > 0),
            tile("Today", tasks.length - late, false),
            tile("Projects", projects, false),
          ),
          ui.gap(12),
        ]
      : null,
    shown.map(task =>
      HStack(
        { spacing: 12, height: rowHeight, ...fullWidth },
        openTask(
          task,
          VStack(
            { align: "leading", spacing: 2, ...fullWidth },
            title(task, medium ? 1 : 2),
            detail(ctx, task),
          ),
        ),
        medium ? completeButton(ctx, task) : completeToggle(ctx, task),
      ),
    ),
    ui.space(0),
    !medium && tasks.length > shown.length
      ? ui.tertiary(`${tasks.length - shown.length} more in Asana`, fontSize.caption, fullWidth)
      : null,
  );
}

widget = {
  layout: 2,
  initialState: { tasks: [], more: false, loadedAt: 0, armed: null },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const reply = await connector.call("get_my_tasks", {
      completed_since: "now",
      opt_fields: "name,completed,due_on,permalink_url,projects.name",
      limit: 100,
    });
    Object.assign(ctx.state, readTasks(reply), { loadedAt: ctx.now });
  },

  // Redraw when "Tap again" runs out, and just after midnight so tomorrow's tasks come in.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const part = type => Number(parts.find(item => item.type === type).value);
    const sinceMidnight = ((part("hour") * 60 + part("minute")) * 60 + part("second")) * 1000;
    const midnight = ctx.now - sinceMidnight - (ctx.now % 1000) + DAY + 1000;
    const until = ctx.state.armed?.until;
    const entries = [{ at: midnight, state: {} }];
    if (until > ctx.now) entries.unshift({ at: until, state: { armed: null } });
    return entries;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    // Marks the task complete in Asana. Asana may ask to confirm first: then the row reads
    // "Tap again" and the next tap sends it.
    async complete(ctx, args) {
      const id = args?.id;
      if (!ctx.state.tasks.some(task => task.id === id)) return;
      try {
        await connector.call("update_tasks", { tasks: [{ task: id, completed: true }] });
      } catch (error) {
        if (!error?.confirm) throw error;
        ctx.state.armed = { id, until: ctx.now + CONFIRM_MS };
        return;
      }
      ctx.state.tasks = ctx.state.tasks.filter(task => task.id !== id);
      ctx.state.armed = null;
      // More tasks wait in Asana: load them. The task is already done, so a failed load is fine.
      if (ctx.state.more) await widget.load(ctx).catch(() => {});
    },
  },

  render(ctx) {
    const tasks = dueNow(ctx);
    if (tasks.length === 0) return VStack({ ...ui.root, spacing: 0 }, emptyState(ctx));
    if (ctx.family === "small") return renderSmall(ctx, tasks);
    return renderList(ctx, tasks);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("list-checks", { font: 17, label: "Tasks due" }),
        Text(ctx.state.loadedAt ? countText(ctx, dueNow(ctx).length) : "-", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      ),
    rectangular: ctx => {
      const tasks = dueNow(ctx);
      let line = "Not loaded yet";
      if (ctx.state.loadedAt) {
        line = tasks.length ? `${countText(ctx, tasks.length)} open` : "All clear";
      }
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Due today", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1 }),
        tasks[0] ? Text(tasks[0].title, { font: 15, lineLimit: 1, privacy: true }) : null,
      );
    },
    inline: ctx => {
      const count = dueNow(ctx).length;
      if (!ctx.state.loadedAt) return Text("Tasks due today");
      return Text(count ? `${countText(ctx, count)} due today` : "Nothing due today");
    },
  },
};
