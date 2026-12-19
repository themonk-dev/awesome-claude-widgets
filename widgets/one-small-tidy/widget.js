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

// One Small Tidy: one five-minute home task for today, picked by Claude. Done marks it,
// Skip asks for another.

const ASKS_A_DAY = 12; // Skip and One more taps that ask Claude each day
const DAYS_KEPT = 30;
const DAY = 86400000;

const ui = designSystem("green");

const INSTRUCTIONS =
  "You suggest one small home tidying task that takes about five minutes. Keep it safe, concrete " +
  "and doable with no special products. Reply with JSON only: " +
  '{"task": "starts with a verb, at most 30 characters", "room": "one word", ' +
  '"how": "one short tip to do it fast, at most 70 characters"}';

// Used when Claude has no answer: task, room, tip.
const SPARE_TASKS = [
  ["Clear the kitchen counter", "Kitchen", "Put away what lives elsewhere, then wipe it down."],
  ["Wipe the bathroom sink", "Bathroom", "A damp cloth and a drop of soap, then dry the taps."],
  ["Sort the post on the table", "Hallway", "Bin the junk, file the rest, keep one to-do pile."],
  ["Fold one basket of laundry", "Bedroom", "Fold straight from the basket into each drawer."],
  ["Empty the small bins", "Home", "Carry one bag round the house and fill it once."],
  ["Pair up the shoes by the door", "Hallway", "Put away the ones not worn this week."],
  ["Wipe the hob", "Kitchen", "Lift crumbs first, then wipe from back to front."],
  ["Clear your bedside table", "Bedroom", "Keep three things, find a home for the rest."],
  ["Plump cushions, fold throws", "Lounge", "Start at one end of the sofa and work along."],
  ["Clean the microwave", "Kitchen", "Heat a bowl of water for 2 minutes, then wipe."],
  ["Put ten things back", "Home", "Count out loud and stop at ten."],
  ["Wipe the mirror and taps", "Bathroom", "A dry cloth after the damp one stops streaks."],
];
const DEFAULT_TIP = "Set a timer for 5 minutes and stop when it ends.";

// A calendar day `back` days before today, as "YYYY-MM-DD" in the widget's time zone.
function dayKey(ctx, back = 0) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone })
    .format(ctx.now)
    .split("-")
    .map(Number);
  return new Date(Date.UTC(year, month - 1, day - back)).toISOString().slice(0, 10);
}

const weekdayOf = (ctx, back, width) =>
  new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: "UTC" }).format(
    Date.parse(dayKey(ctx, back)),
  );

const clean = (value, length) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, length) : "";

const task = ctx => ctx.state.task;
const finished = ctx => ctx.state.finished && ctx.state.day === dayKey(ctx);
const doneOn = (ctx, back) => ctx.state.log[dayKey(ctx, back)] ?? [];
const WEEK = [6, 5, 4, 3, 2, 1, 0]; // days back, oldest first
const weekTotal = ctx => WEEK.reduce((sum, back) => sum + doneOn(ctx, back).length, 0);

// A new task from Claude, or the next built-in one. Never one of the last few.
async function nextTask(ctx) {
  const state = ctx.state;
  const today = dayKey(ctx);
  const recent = state.recent.slice(-6);
  if (state.asks.day !== today) state.asks = { day: today, count: 0 };
  if (state.asks.count < ASKS_A_DAY) {
    state.asks.count += 1;
    try {
      const avoid = recent.length ? `Not one of these: ${recent.join("; ")}.` : "";
      const room = state.task?.room ? ` Pick another room than ${state.task.room}.` : "";
      const reply = String(
        await claude.ask(`One five-minute tidy task for today. ${avoid}${room}`, {
          system: INSTRUCTIONS,
          maxTokens: 120,
        }),
      );
      const json = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
      const text = clean(json.task, 36);
      if (text && !recent.includes(text)) {
        return { text, room: clean(json.room, 12) || "Home", how: clean(json.how, 90) };
      }
    } catch {
      // Fall through to a built-in task.
    }
  }
  state.spare = (state.spare + 1) % SPARE_TASKS.length;
  const [text, room, how] = SPARE_TASKS[state.spare];
  return { text, room, how };
}

function setTask(ctx, next) {
  const state = ctx.state;
  state.task = next;
  state.day = dayKey(ctx);
  state.finished = false;
  state.recent = [...state.recent, next.text].slice(-8);
}

const kicker = ctx => {
  if (finished(ctx)) return "Done today";
  return task(ctx) ? `${task(ctx).room}, 5 min` : "Today's tidy";
};
const taskText = ctx => task(ctx)?.text ?? (ctx.loadError ? "No task right now" : "Picking a task");

const tidyRing = (ctx, diameter) =>
  ui.ring(
    diameter,
    finished(ctx) ? 1 : 0,
    finished(ctx)
      ? Icon("check", {
          font: diameter >= 80 ? fontSize.number : fontSize.title,
          weight: "bold",
          color: ui.accent.text,
          label: "Done",
        })
      : ui.icon(
          "broom",
          diameter >= 80 ? fontSize.number : fontSize.title,
          "Five minutes, not done",
        ),
  );

const taskTitle = (ctx, size, lines) =>
  ui.text(taskText(ctx), size, "bold", {
    lineLimit: lines,
    minScale: 0.85,
    ...fullWidth,
    ...(finished(ctx) ? { color: palette.tertiaryLabel } : {}),
  });

const top = (ctx, diameter, lines) =>
  HStack(
    { spacing: 16, ...fullWidth },
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      ui.secondary(kicker(ctx)),
      taskTitle(ctx, 20, lines),
    ),
    tidyRing(ctx, diameter),
  );

const tip = ctx =>
  ui.panel(
    {},
    ui.text(task(ctx)?.how || DEFAULT_TIP, fontSize.body, "regular", {
      lineLimit: 2,
      ...fullWidth,
    }),
  );

const mainButton = ctx =>
  finished(ctx)
    ? ui.primaryButton("more", { icon: "plus", title: "One more", label: "One more task" })
    : ui.primaryButton("done", { icon: "check", title: "Done", label: "Done" });

const buttons = ctx =>
  HStack(
    { spacing: 8, ...fullWidth },
    mainButton(ctx),
    finished(ctx)
      ? ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo" })
      : ui.iconButton("skip", {
          icon: "skip-forward",
          label: "Skip, another task",
          enabled: Boolean(task(ctx)),
        }),
  );

function week(ctx, height) {
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("This week", fontSize.title, "semibold", fullWidth),
      ui.secondary(`${weekTotal(ctx)} done`, fontSize.body, plain),
    ),
    ui.columns(
      WEEK.map(back => doneOn(ctx, back).length),
      {
        max: 3,
        height,
        current: 6,
        labels: WEEK.map(back => weekdayOf(ctx, back, "narrow")),
        names: WEEK.map(back => weekdayOf(ctx, back, "long")),
      },
    ),
  );
}

// Tasks done in the last 7 days, newest first.
function doneLately(ctx, room) {
  const items = WEEK.slice()
    .reverse()
    .flatMap(back =>
      doneOn(ctx, back)
        .slice()
        .reverse()
        .map(text => ({ text, back })),
    );
  if (items.length === 0) {
    return VStack(
      { align: "leading", spacing: 6, ...fullWidth },
      ui.header("Done lately", { icon: "check-circle" }),
      ui.secondary("Tasks you finish show here.", fontSize.body, fullWidth),
    );
  }
  const whenDone = back => {
    if (back === 0) return "Today";
    return back === 1 ? "Yesterday" : weekdayOf(ctx, back, "short");
  };
  return VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    ui.header("Done lately", { icon: "check-circle" }),
    ui.gap(4),
    items.slice(0, ui.rowsThatFit(room - 24, 40, items.length)).map(item =>
      ui.row(item.text, {
        lead: ui.badge("check", "Done", { size: 26 }),
        value: whenDone(item.back),
        height: 40,
      }),
    ),
  );
}

function renderSmall(ctx) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(kicker(ctx), fontSize.caption, fullWidth),
    ui.gap(2),
    taskTitle(ctx, fontSize.body, 3),
    ui.space(6),
    buttons(ctx),
  );
}

function renderLarge(ctx) {
  if (ctx.family === "extraLarge") {
    return VStack(
      { ...ui.root, spacing: 0 },
      top(ctx, 96, 3),
      ui.gap(16),
      tip(ctx),
      ui.gap(16),
      week(ctx, 56),
      ui.gap(16),
      doneLately(ctx, ctx.height - 40 - 96 - 16 - 62 - 16 - 102 - 16 - 16 - 40),
      ui.space(16),
      buttons(ctx),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    top(ctx, 80, 2),
    ui.space(12),
    tip(ctx),
    ui.space(12),
    week(ctx, 44),
    ui.space(12),
    buttons(ctx),
  );
}

widget = {
  layout: 2,
  initialState: {
    task: null,
    day: "",
    finished: false,
    log: {},
    recent: [],
    asks: { day: "", count: 0 },
    spare: -1,
  },
  refreshMinutes: 360,

  async load(ctx) {
    const state = ctx.state;
    const oldest = dayKey(ctx, DAYS_KEPT);
    state.log = Object.fromEntries(Object.entries(state.log).filter(([day]) => day >= oldest));
    if (state.task && state.day === dayKey(ctx)) return;
    setTask(ctx, await nextTask(ctx));
  },

  // Draw again just after the next two midnights, so each day starts fresh.
  timeline(ctx) {
    const [hour, minute, second] = new Intl.DateTimeFormat("en-GB", {
      timeZone: ctx.timeZone,
      timeStyle: "medium",
      hourCycle: "h23",
    })
      .format(ctx.now)
      .split(":")
      .map(Number);
    const midnight = ctx.now - (ctx.now % 1000) - ((hour * 60 + minute) * 60 + second) * 1000;
    return [1, 2].map(count => ({ at: midnight + count * DAY + 60000, state: {} }));
  },

  actions: {
    done(ctx) {
      const state = ctx.state;
      if (!state.task || finished(ctx)) return;
      const today = dayKey(ctx);
      state.log[today] = [...(state.log[today] ?? []), state.task.text].slice(-12);
      state.finished = true;
      state.day = today;
    },
    undo(ctx) {
      if (!finished(ctx)) return;
      const today = dayKey(ctx);
      ctx.state.log[today] = (ctx.state.log[today] ?? []).slice(0, -1);
      if (ctx.state.log[today].length === 0) delete ctx.state.log[today];
      ctx.state.finished = false;
    },
    async skip(ctx) {
      setTask(ctx, await nextTask(ctx));
    },
    async more(ctx) {
      setTask(ctx, await nextTask(ctx));
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") {
      return VStack({ ...ui.root, spacing: 0 }, top(ctx, 64, 2), ui.space(8), buttons(ctx));
    }
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon(finished(ctx) ? "check" : "broom", {
          font: 17,
          label: finished(ctx) ? "Tidy done" : "Tidy",
        }),
        Text(finished(ctx) ? "Done" : "5 min", {
          font: 13,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(finished(ctx) ? "Tidy done" : "Today's tidy", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        Text(taskText(ctx), { font: 15, lineLimit: 2, minScale: 0.8 }),
      ),
    inline(ctx) {
      if (finished(ctx)) return Text("Tidy done today");
      return Text(task(ctx) ? `Tidy: ${task(ctx).text}` : "Today's tidy", {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
