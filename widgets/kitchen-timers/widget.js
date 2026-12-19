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

// Kitchen Timers: three timers with presets, each started and stopped with a tap.

// Short names, 8 letters at most, and minutes each.
const TIMERS = [
  { name: "Pasta", minutes: 10 },
  { name: "Eggs", minutes: 7 },
  { name: "Rice", minutes: 18 },
];
const MINUTE = 60000;
const DAY = 86400000;
const DAYS_KEPT = 7;

const ui = designSystem("orange");

const dayKey = (ctx, ms = ctx.now) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);
const timeText = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    timeZone: ctx.timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
  }).format(ms);

const endOf = (ctx, index) => ctx.state.ends[index] ?? 0;
function stateOf(ctx, index) {
  const end = endOf(ctx, index);
  if (!end) return "idle";
  return end > ctx.now ? "running" : "done";
}
function shareOf(ctx, index) {
  const state = stateOf(ctx, index);
  if (state === "done") return 1;
  if (state === "idle") return 0;
  return toShare(1 - (endOf(ctx, index) - ctx.now) / (TIMERS[index].minutes * MINUTE));
}

const indexes = TIMERS.map((_, index) => index);
const running = ctx =>
  indexes
    .filter(index => stateOf(ctx, index) === "running")
    .sort((a, b) => endOf(ctx, a) - endOf(ctx, b));
const firstDone = ctx => indexes.find(index => stateOf(ctx, index) === "done") ?? -1;

function describe(ctx, index) {
  const { name, minutes } = TIMERS[index];
  const state = stateOf(ctx, index);
  if (state === "running") return `${name}, ends at ${timeText(ctx, endOf(ctx, index))}`;
  return state === "done" ? `${name}, done` : `${name}, ${minutes} minutes, not started`;
}

function detailText(ctx, index) {
  const state = stateOf(ctx, index);
  if (state === "running") return `Ends ${timeText(ctx, endOf(ctx, index))}`;
  return state === "done" ? "Ready" : `${TIMERS[index].minutes} min`;
}

// Live while it runs, Done at the end, the preset when idle.
function timeOf(ctx, index, size) {
  const state = stateOf(ctx, index);
  if (state === "running") return ui.timer(endOf(ctx, index), { start: ctx.now, size });
  return ui.text(state === "done" ? "Done" : `${TIMERS[index].minutes}:00`, size, "bold", {
    color: state === "done" ? ui.accent.text : palette.label,
    ...plain,
  });
}

const toggleButton = (ctx, index) =>
  ui.quietButton("toggle", {
    icon: stateOf(ctx, index) === "idle" ? "play" : "stop",
    title: stateOf(ctx, index) === "idle" ? "Start" : "Stop",
    label: TIMERS[index].name,
    args: { index },
  });

// The timer that is done first, then the one that ends soonest, else all ready.
function summary(ctx) {
  const done = firstDone(ctx);
  const [next, ...others] = running(ctx);
  if (done >= 0)
    return ui.hero(TIMERS[done].name, "Done", `Ended ${timeText(ctx, endOf(ctx, done))}`);
  if (next !== undefined) {
    return VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary(`${TIMERS[next].name} ends in`),
      timeOf(ctx, next, fontSize.hero),
      ui.secondary(
        `At ${timeText(ctx, endOf(ctx, next))}${others.length ? `, ${others.length} more running` : ""}`,
        fontSize.body,
        {
          padding: { top: 2 },
          minScale: 0.8,
        },
      ),
    );
  }
  return ui.hero(
    "Kitchen timers",
    `${TIMERS.length} ready`,
    TIMERS.map(timer => timer.name).join(", "),
  );
}

// In medium the ring is the button: a play or stop mark in it, the name under it.
const ringButton = (ctx, index) =>
  VStack(
    { spacing: 4 },
    Button(
      { action: "toggle", args: { index } },
      ui.ring(
        44,
        shareOf(ctx, index),
        Icon(stateOf(ctx, index) === "idle" ? "play" : "stop", {
          font: fontSize.title,
          weight: "bold",
          color: stateOf(ctx, index) === "idle" ? palette.label : ui.accent.text,
          label: `${stateOf(ctx, index) === "idle" ? "Start" : "Stop"} ${describe(ctx, index)}`,
        }),
      ),
    ),
    ui.tertiary(TIMERS[index].name, fontSize.caption, { minScale: 0.8 }),
  );

const timerRow = (ctx, index, height) =>
  HStack(
    { spacing: 12, height, ...fullWidth },
    ui.ring(
      Math.min(height - 8, 56),
      shareOf(ctx, index),
      ZStack({ label: describe(ctx, index) }, timeOf(ctx, index, fontSize.caption)),
    ),
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      ui.text(TIMERS[index].name, fontSize.body, "semibold"),
      ui.secondary(detailText(ctx, index), fontSize.body, {
        color: stateOf(ctx, index) === "done" ? ui.accent.text : palette.secondaryLabel,
      }),
    ),
    toggleButton(ctx, index),
  );

function lastWeek(ctx) {
  const days = Array.from(
    { length: DAYS_KEPT },
    (_, index) => ctx.now - (DAYS_KEPT - 1 - index) * DAY,
  );
  const weekday = width => ms =>
    new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: ctx.timeZone }).format(ms);
  const counts = days.map(ms => ctx.state.log[dayKey(ctx, ms)] ?? 0);
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last 7 days", fontSize.title, "semibold", fullWidth),
      ui.secondary(`${counts.at(-1)} started today`, fontSize.body, plain),
    ),
    ui.columns(counts, {
      max: Math.max(3, ...counts),
      height: 56,
      current: DAYS_KEPT - 1,
      labels: days.map(weekday("narrow")),
      names: days.map(weekday("long")),
    }),
  );
}

function renderSmall(ctx) {
  const index = ctx.state.focus % TIMERS.length;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(TIMERS[index].name, fontSize.body, fullWidth),
      ZStack({ label: describe(ctx, index) }, ui.ring(32, shareOf(ctx, index))),
    ),
    timeOf(ctx, index, fontSize.hero),
    ui.space(6),
    HStack(
      { spacing: 8 },
      Button(
        { action: "toggle", args: { index } },
        ui.text(stateOf(ctx, index) === "idle" ? "Start" : "Stop", fontSize.body, "semibold", {
          color: palette.background,
          background: palette.label,
          height: 40,
          maxWidth: "infinity",
          textAlign: "center",
          clip: "capsule",
        }),
      ),
      ui.iconButton("next", { icon: "arrow-right", label: "Next timer" }),
    ),
  );
}

widget = {
  layout: 2,
  // ends: when each timer ends, 0 when idle. log: timers started each day.
  initialState: { ends: TIMERS.map(() => 0), focus: 0, log: {} },
  refreshMinutes: 720,

  // Redraw each minute while a timer runs, so the rings move, and at each end.
  timeline(ctx) {
    const ends = ctx.state.ends.filter(end => end > ctx.now);
    const last = Math.max(0, ...ends);
    const times = [...ends];
    for (let at = ctx.now + MINUTE; at < last && times.length < 50; at += MINUTE) times.push(at);
    return [...new Set(times)].sort((a, b) => a - b).map(at => ({ at, state: {} }));
  },

  actions: {
    toggle(ctx, args) {
      const index = Math.max(0, Math.min(TIMERS.length - 1, Number(args?.index) || 0));
      const { ends, log } = ctx.state;
      if (ends[index]) {
        ends[index] = 0;
        return;
      }
      ends[index] = ctx.now + TIMERS[index].minutes * MINUTE;
      const today = dayKey(ctx);
      const oldest = dayKey(ctx, ctx.now - DAYS_KEPT * DAY);
      ctx.state.log = Object.fromEntries(Object.entries(log).filter(([day]) => day > oldest));
      ctx.state.log[today] = (ctx.state.log[today] ?? 0) + 1;
    },
    // Small shows one timer at a time.
    next(ctx) {
      ctx.state.focus = (ctx.state.focus + 1) % TIMERS.length;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") {
      return HStack(
        { ...ui.root, spacing: 12 },
        summary(ctx),
        HStack(
          { spacing: 8, fixedSize: true },
          indexes.map(index => ringButton(ctx, index)),
        ),
      );
    }
    const extraLarge = ctx.family === "extraLarge";
    const rowHeight = extraLarge ? 72 : Math.floor((ctx.height - 40 - 97) / TIMERS.length);
    return VStack(
      { ...ui.root, spacing: 0 },
      summary(ctx),
      ui.gap(16),
      indexes.map(index => timerRow(ctx, index, rowHeight)),
      extraLarge ? [ui.space(16), lastWeek(ctx)] : null,
    );
  },

  lockScreen: {
    circular(ctx) {
      const [next] = running(ctx);
      if (next !== undefined) {
        return Gauge({
          value: shareOf(ctx, next),
          max: 1,
          label: TIMERS[next].name,
          valueLabel: TIMERS[next].name.slice(0, 4),
          style: "circularCapacity",
        });
      }
      return VStack(
        { spacing: 0 },
        Icon("timer", { font: 17 }),
        Text(firstDone(ctx) >= 0 ? "Done" : String(TIMERS.length), {
          font: 15,
          weight: "semibold",
        }),
      );
    },
    rectangular(ctx) {
      const [next] = running(ctx);
      const done = firstDone(ctx);
      const name =
        next !== undefined ? TIMERS[next].name : done >= 0 ? TIMERS[done].name : "Kitchen timers";
      const end = endOf(ctx, next);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(name, { font: 15, weight: "semibold", lineLimit: 1 }),
        next !== undefined
          ? [
              Text(
                { timerInterval: [ctx.now, end], countsDown: true },
                { font: 15, monospacedDigit: true },
              ),
              Progress({ timerInterval: [end - TIMERS[next].minutes * MINUTE, end] }),
            ]
          : Text(done >= 0 ? "Done" : `${TIMERS.length} timers ready`, { font: 15, lineLimit: 1 }),
      );
    },
    inline(ctx) {
      const [next] = running(ctx);
      if (next !== undefined) {
        return HStack(
          Text(TIMERS[next].name),
          Text({ timerInterval: [ctx.now, endOf(ctx, next)], countsDown: true }),
        );
      }
      const done = firstDone(ctx);
      return Text(done >= 0 ? `${TIMERS[done].name} done` : "Timers ready");
    },
  },

  // Control Center starts and stops the first timer.
  control(ctx) {
    const state = stateOf(ctx, 0);
    let value = `${TIMERS[0].minutes} min`;
    if (state === "running") value = `Until ${timeText(ctx, endOf(ctx, 0))}`;
    if (state === "done") value = "Done";
    return {
      title: `${state === "idle" ? "Start" : "Stop"} ${TIMERS[0].name}`,
      value,
      icon: state === "idle" ? "timer" : "stop",
      action: "toggle",
      args: { index: 0 },
    };
  },
};
