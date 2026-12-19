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

// Todoist Today: tasks due today and late ones, with Done on each and a ring of today's progress.

const KEEP = 30; // tasks read in one load
const REFRESH_MINUTES = 30;
const CONFIRM_MS = 20000; // how long "Tap again" waits when Todoist asks to confirm
const DAY = 86400000;

const ui = designSystem("green");
const LATE = accents.red.text;

const clean = value => (typeof value === "string" ? value.trim() : "");
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Calendar parts of a moment in a time zone.
function partsAt(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const part = type => Number(parts.find(item => item.type === type).value);
  return {
    year: part("year"),
    month: part("month"),
    day: part("day"),
    hour: part("hour"),
    minute: part("minute"),
  };
}

// A day as a whole number: days since 1 January 1970 in the widget's time zone.
const dayNumber = (ms, timeZone) => {
  const { year, month, day } = partsAt(ms, timeZone);
  return Math.round(Date.UTC(year, month - 1, day) / DAY);
};
const isoDay = day => new Date(day * DAY).toISOString().slice(0, 10);

// A Todoist due date: a day ("2026-12-18"), a time of day ("2026-12-18T14:00:00"), or a moment
// with Z or an offset. Gives the day and the minutes into it, or -1 with no time.
function readDue(value, timeZone) {
  const raw = clean(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(raw);
  if (!match) return { day: Number.NaN, minute: -1 };
  if (match[4] && /(Z|[+-]\d{2}:?\d{2})$/i.test(raw) && !Number.isNaN(Date.parse(raw))) {
    const at = partsAt(Date.parse(raw), timeZone);
    return { day: dayNumber(Date.parse(raw), timeZone), minute: at.hour * 60 + at.minute };
  }
  const day = Math.round(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / DAY);
  return { day, minute: match[4] ? Number(match[4]) * 60 + Number(match[5]) : -1 };
}

const timeText = (ctx, minute) =>
  new Date(minute * 60000).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });

// Ids are short codes. Priority is "p1" (highest) to "p4", or the API's number, where 4 is p1.
const idOf = value => (/^[A-Za-z0-9_-]{1,40}$/.test(String(value ?? "")) ? String(value) : "");
function priorityOf(value) {
  if (typeof value === "string") {
    const match = /^p([1-4])$/i.exec(value.trim());
    return match ? Number(match[1]) : 4;
  }
  const number = Number(value);
  return number >= 1 && number <= 4 ? 5 - number : 4;
}

// The tool's list, from its JSON data or its text. Another shape throws, so it never reads as "All done".
function readList(reply, tool) {
  let body = reply?.data;
  if (body === null || body === undefined) {
    try {
      body = JSON.parse(clean(reply?.text) || "null");
    } catch {
      throw new Error(`${tool} sent an unexpected reply`);
    }
  }
  if (body === null) return { list: [], more: false };
  const list = Array.isArray(body) ? body : body.tasks;
  if (!Array.isArray(list)) throw new Error(`${tool} sent an unexpected reply`);
  return {
    list: list.filter(item => item && typeof item === "object"),
    more: Boolean(body.hasMore),
  };
}

const readTask = (item, timeZone) => {
  const due = readDue(item.dueDate ?? item.due?.date, timeZone);
  return {
    id: idOf(item.id),
    title: (clean(item.content) || "Untitled").slice(0, 200),
    priority: priorityOf(item.priority),
    day: due.day,
    minute: due.minute,
  };
};

const today = ctx => dayNumber(ctx.now, ctx.timeZone);
const doneToday = ctx => (ctx.state.done?.day === today(ctx) ? ctx.state.done.count : 0);
const leftText = ctx => `${ctx.state.tasks.length}${ctx.state.more ? "+" : ""}`;
const isLate = (ctx, task) => task.day < today(ctx);
const isArmed = (ctx, task) => ctx.state.armed?.id === task.id && ctx.state.armed.until > ctx.now;

function shareDone(ctx) {
  const done = doneToday(ctx);
  const total = done + ctx.state.tasks.length;
  return total ? done / total : 0;
}

function whenText(ctx, task) {
  if (Number.isNaN(task.day)) return "No date";
  if (isLate(ctx, task)) return `${plural(today(ctx) - task.day, "day")} late`;
  return task.minute >= 0 ? timeText(ctx, task.minute) : "Today";
}

const when = (ctx, task) =>
  ui.text(whenText(ctx, task), fontSize.caption, isLate(ctx, task) ? "semibold" : "regular", {
    color: isLate(ctx, task) ? LATE : palette.secondaryLabel,
    privacy: true,
    fixedSize: true,
  });

const openTask = (task, child) =>
  task.id ? Link(`https://app.todoist.com/app/task/${task.id}`, child) : child;

const title = (task, lines) =>
  ui.text(task.title, fontSize.caption, "semibold", {
    privacy: true,
    lineLimit: lines,
    ...fullWidth,
  });

// Refresh: a small glyph in a 32 pt tap target.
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

// Done is a button in small and medium. Large and up use a check toggle on each row,
// since a button on every row uses more memory than a widget gets.
const doneButton = (ctx, task) =>
  ui.quietButton("done", {
    title: isArmed(ctx, task) ? "Tap again" : "Done",
    args: { id: task.id },
  });

const doneToggle = (ctx, task) =>
  Toggle(
    { isOn: false, style: "check", action: "done", args: { id: task.id } },
    ui.text(isArmed(ctx, task) ? "Tap again" : "Done", fontSize.caption, "semibold"),
  );

function emptyState(ctx) {
  if (ctx.loadError && !ctx.state.loadedAt)
    return ui.empty("cloud-slash", "No tasks now", "Todoist didn't answer");
  if (!ctx.state.loadedAt) return ui.empty("list-checks", "Today", "One moment");
  if (ctx.state.more) return ui.empty("list-checks", "Nothing loaded", "Refresh to try again");
  const done = doneToday(ctx);
  return ui.empty(
    "check-circle",
    "All done",
    done ? `${plural(done, "task")} done today` : "Nothing due today",
  );
}

const tile = (name, value, color) =>
  ui.panel(
    { spacing: 2 },
    ui.secondary(name, fontSize.caption),
    ui.text(value, fontSize.number, "bold", { color, contentTransition: "numericText" }),
  );

function renderSmall(ctx) {
  const task = ctx.state.tasks[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.ring(24, shareDone(ctx)),
      ui.text(`${leftText(ctx)} left`, fontSize.body, "bold", { contentTransition: "numericText" }),
      ui.space(0),
      ui.tertiary(`${doneToday(ctx)} done`),
    ),
    ui.gap(8),
    openTask(task, title(task, 2)),
    ui.gap(4),
    when(ctx, task),
    ui.space(6),
    doneButton(ctx, task),
  );
}

function renderMedium(ctx) {
  const shown = ctx.state.tasks.slice(0, 2);
  return HStack(
    { ...ui.root, spacing: 12, align: "top" },
    VStack(
      { spacing: 4, width: 64 },
      ui.ring(56, shareDone(ctx), ui.text(leftText(ctx), 20, "bold", { minScale: 0.6 })),
      ui.secondary("left", fontSize.caption),
    ),
    VStack(
      { spacing: 0, ...stretch },
      HStack(
        { height: 32, ...fullWidth },
        ui.header("Today", { icon: "list-checks", trailing: refreshButton }),
      ),
      ui.gap(2),
      shown.map(task =>
        HStack(
          { spacing: 8, height: 44, ...fullWidth },
          openTask(
            task,
            VStack({ align: "leading", spacing: 2, ...fullWidth }, title(task, 1), when(ctx, task)),
          ),
          doneButton(ctx, task),
        ),
      ),
      ui.space(0),
    ),
  );
}

function taskRow(ctx, task, height) {
  return HStack(
    { spacing: 10, height, ...fullWidth },
    openTask(
      task,
      HStack(
        { spacing: 12, ...fullWidth },
        ui.badge("flag", `Priority ${task.priority}`, { done: task.priority > 2 }),
        VStack(
          { align: "leading", spacing: 2, ...fullWidth },
          title(task, 2),
          HStack(
            { spacing: 6, ...fullWidth },
            when(ctx, task),
            task.priority < 4 ? ui.tertiary(`P${task.priority}`) : null,
            ui.space(0),
          ),
        ),
      ),
    ),
    doneToggle(ctx, task),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const tasks = ctx.state.tasks;
  const done = doneToday(ctx);
  const late = tasks.filter(task => isLate(ctx, task)).length;
  const room = ctx.height - 40 - 42 - 8 - 36 - (extraLarge ? 92 : 0);
  const shown = tasks.slice(0, ui.rowsThatFit(room, 56, tasks.length));
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, height: 42, ...fullWidth },
      ui.ring(42, shareDone(ctx)),
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        ui.text(`${leftText(ctx)} ${tasks.length === 1 ? "task" : "tasks"} left`, 20, "bold", {
          contentTransition: "numericText",
          accentable: true,
        }),
        ui.secondary(
          done ? `${done}${ctx.state.done.more ? "+" : ""} done today` : "None done yet today",
        ),
      ),
    ),
    ui.gap(8),
    extraLarge
      ? [
          HStack(
            { spacing: 8, ...fullWidth },
            tile("Late", late, late ? LATE : palette.label),
            tile("Today", `${tasks.length - late}${ctx.state.more ? "+" : ""}`, palette.label),
            tile("Done", done, ui.accent.text),
          ),
          ui.gap(12),
        ]
      : null,
    HStack(
      { height: 32, ...fullWidth },
      ui.header("Tasks", { icon: "list-checks", trailing: refreshButton }),
    ),
    ui.gap(4),
    shown.map(task => taskRow(ctx, task, 56)),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { tasks: [], more: false, loadedAt: 0, done: null, armed: null },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const state = ctx.state;
    const day = today(ctx);
    const { list, more } = readList(
      await connector.call("find-tasks-by-date", {
        startDate: "today",
        daysCount: 1,
        limit: KEEP + 1,
      }),
      "find-tasks-by-date",
    );
    // A few days late first, then today, then tasks late for a week or more. In each: priority, then time.
    const group = task => {
      if (task.day < day - 6) return 2;
      return task.day < day ? 0 : 1;
    };
    const minuteOf = task => (task.minute < 0 ? 10000 : task.minute);
    const tasks = list
      .map(item => readTask(item, ctx.timeZone))
      .filter(task => task.id && !(task.day > day))
      .sort(
        (a, b) =>
          group(a) - group(b) ||
          a.priority - b.priority ||
          a.day - b.day ||
          minuteOf(a) - minuteOf(b),
      );
    state.tasks = tasks.slice(0, KEEP);
    state.more = more || tasks.length > KEEP;
    state.loadedAt = ctx.now;
    if (state.done?.day !== day) state.done = { day, count: 0, more: false };
    // Done today, for the ring. Without it the widget counts its own ticks.
    try {
      const completed = readList(
        await connector.call("find-completed-tasks", {
          getBy: "completion",
          since: isoDay(day),
          until: isoDay(day + 1),
          limit: 50,
        }),
        "find-completed-tasks",
      );
      state.done = { day, count: completed.list.length, more: completed.more };
    } catch {
      // keep the widget's own count
    }
  },

  // Redraw when "Tap again" runs out, and just after midnight.
  timeline(ctx) {
    const at = partsAt(ctx.now, ctx.timeZone);
    const midnight =
      ctx.now - ((at.hour * 60 + at.minute) * 60000 + (ctx.now % 60000)) + DAY + 1000;
    const until = ctx.state.armed?.until;
    const entries = [{ at: midnight, state: { armed: null } }];
    if (until > ctx.now) entries.unshift({ at: until, state: { armed: null } });
    return entries;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    // Completes the task in Todoist. Todoist may ask to confirm first: then the row reads
    // "Tap again" and the next tap sends it.
    async done(ctx, args) {
      const state = ctx.state;
      const id = args?.id;
      if (!state.tasks.some(task => task.id === id)) return;
      try {
        await connector.call("complete-tasks", { ids: [id] });
      } catch (error) {
        if (!error?.confirm) throw error;
        state.armed = { id, until: ctx.now + CONFIRM_MS };
        return;
      }
      const day = today(ctx);
      state.tasks = state.tasks.filter(task => task.id !== id);
      state.armed = null;
      state.done = { day, count: doneToday(ctx) + 1, more: Boolean(state.done?.more) };
      // More tasks wait in Todoist: load them. The task is already done, so a failed load is fine.
      if (state.more) await widget.load(ctx).catch(() => {});
    },
  },

  render(ctx) {
    if ((ctx.state.tasks ?? []).length === 0) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ctx.family === "small"
          ? null
          : ui.header("Today", { icon: "list-checks", trailing: refreshButton }),
        emptyState(ctx),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx => {
      const left = ctx.state.tasks.length;
      const done = doneToday(ctx);
      return Gauge({
        value: done,
        min: 0,
        max: Math.max(1, done + left),
        label: "Tasks",
        valueLabel: ctx.state.loadedAt ? leftText(ctx) : "–",
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const first = ctx.state.tasks[0];
      let line = "Not loaded yet";
      if (ctx.state.loadedAt) line = first ? `${leftText(ctx)} left` : "All done";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Todoist today", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1, minScale: 0.6 }),
        first ? Text(first.title, { font: 15, lineLimit: 1, privacy: true }) : null,
      );
    },
    inline: ctx => {
      if (!ctx.state.loadedAt) return Text("Todoist today");
      return Text(ctx.state.tasks.length ? `${leftText(ctx)} left today` : "All tasks done", {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
