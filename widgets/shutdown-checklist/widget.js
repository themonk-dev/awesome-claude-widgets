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

// Shutdown Checklist: end-of-day steps to tick. The ticks start again each morning.

const STEPS = ["Clear inbox", "Plan tomorrow", "Tidy desk", "Log off"]; // in order; the last ends the day
const FRIDAY_STEPS = ["Weekly review"]; // extra steps on Fridays, before the last step
const MORNING = 5; // the hour (24 hour clock) when the ticks start again

const ui = designSystem("green");

const HOUR = 3600000;
const DAY = 24 * HOUR;

// The working day runs from MORNING to MORNING, so a late tick still counts for that evening.
// A day is its date as a UTC midnight, so it can be keyed and named without zone shifts.
function workingDay(ctx, daysBack = 0) {
  const key = new Date(ctx.now - MORNING * HOUR).toLocaleDateString("en-CA", {
    timeZone: ctx.timeZone,
  });
  return new Date(Date.parse(`${key}T00:00:00Z`) - daysBack * DAY);
}

const keyOf = date => date.toISOString().slice(0, 10);
const stepsOn = date =>
  date.getUTCDay() === 5 && FRIDAY_STEPS.length > 0
    ? [...STEPS.slice(0, -1), ...FRIDAY_STEPS, STEPS.at(-1)]
    : STEPS;
const doneOn = (ctx, date) => {
  const ticked = ctx.state.log[keyOf(date)] ?? {};
  return stepsOn(date).filter(name => ticked[name]);
};

function today(ctx) {
  const date = workingDay(ctx);
  const steps = stepsOn(date);
  const done = doneOn(ctx, date);
  const open = steps.filter(name => !done.includes(name));
  return { date, steps, done, open, ticked: ctx.state.log[keyOf(date)] ?? {} };
}

const timeText = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });

const leftText = t => (t.open.length > 0 ? `${t.open.length} left` : "All done");
const nextText = t => (t.open.length > 0 ? `Next: ${t.open[0]}` : "Off until tomorrow");
const share = t => t.done.length / t.steps.length;

// A step: tick, name, and the time it was ticked or "To do". A tap ticks or unticks it.
function stepRow(ctx, t, name, height, withTime) {
  const done = t.done.includes(name);
  return Button(
    { action: "toggle", args: { name } },
    HStack(
      { spacing: 12, height, ...fullWidth },
      Icon(done ? "check-circle" : "circle", {
        font: 20,
        style: done ? "fill" : "regular",
        color: done ? ui.accent.text : palette.tertiaryLabel,
        label: `${done ? "Done" : "Not done"}, ${name}`,
      }),
      ui.text(name, fontSize.body, done ? "regular" : "semibold", {
        color: done ? palette.tertiaryLabel : palette.label,
        ...fullWidth,
      }),
      withTime
        ? done
          ? ui.text(timeText(ctx, t.ticked[name]), fontSize.body, "regular", {
              color: ui.accent.text,
              ...plain,
            })
          : ui.tertiary("To do", fontSize.body, plain)
        : null,
    ),
  );
}

const startOver = t =>
  ui.iconButton("reset", {
    icon: "arrow-counter-clockwise",
    label: "Start over",
    enabled: t.done.length > 0,
  });

// The steps, in pages when they don't all fit.
function stepList(ctx, t, room, withTime) {
  const fit = ui.rowsThatFit(room, 32, t.steps.length);
  const height = Math.min(44, Math.floor(room / Math.max(1, fit)));
  const rows = t.steps.map(name => stepRow(ctx, t, name, height, withTime));
  return fit < t.steps.length
    ? List({ id: "steps", spacing: 0 }, rows)
    : VStack({ spacing: 0, ...fullWidth }, rows);
}

// The last 7 working days: the share of steps ticked on each.
function week(ctx, height) {
  const days = Array.from({ length: 7 }, (_, index) => workingDay(ctx, 6 - index));
  const weekday = width => date =>
    date.toLocaleDateString(ctx.locale, { weekday: width, timeZone: "UTC" });
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("This week", fontSize.title, "semibold", fullWidth),
    ui.columns(
      days.map(date => doneOn(ctx, date).length / stepsOn(date).length),
      {
        max: 1,
        height,
        current: 6,
        labels: days.map(weekday("narrow")),
        names: days.map(weekday("long")),
      },
    ),
  );
}

function renderSmall(t) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary("Shutdown", fontSize.caption),
        ui.text(t.open.length > 0 ? leftText(t) : "Done", fontSize.number, "bold", {
          contentTransition: "numericText",
          accentable: true,
          minScale: 0.8,
        }),
      ),
      ui.ring(40, share(t)),
    ),
    ui.gap(6),
    ui.text(t.open[0] ?? "Off for the day", fontSize.body, "semibold", {
      minScale: 0.8,
      ...fullWidth,
    }),
    ui.space(8),
    t.open.length > 0
      ? ui.primaryButton("next", { icon: "check", title: "Done", label: `Tick ${t.open[0]}` })
      : ui.primaryButton("reset", {
          icon: "arrow-counter-clockwise",
          title: "Start over",
          label: "Start over",
        }),
  );
}

function renderMedium(ctx, t) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { spacing: 8, width: 80 },
      ui.ring(
        72,
        share(t),
        VStack(
          { spacing: 0 },
          ui.text(t.done.length, 20, "bold", {
            color: ui.accent.text,
            contentTransition: "numericText",
          }),
          ui.tertiary(`of ${t.steps.length}`),
        ),
      ),
      startOver(t),
    ),
    VStack(
      { spacing: 0, ...stretch },
      ui.header(t.open.length > 0 ? `${t.open.length} left` : "All done", { icon: "power" }),
      ui.gap(4),
      stepList(ctx, t, ctx.height - 64, false),
      ui.space(),
    ),
  );
}

function renderLarge(ctx, t) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      ui.hero("Shutdown", leftText(t), nextText(t)),
      ui.ring(
        88,
        share(t),
        ui.icon(t.open.length > 0 ? "power" : "moon-stars", fontSize.number, "Shutdown"),
      ),
    ),
    ui.gap(16),
    ui.header("Steps", { trailing: startOver(t) }),
    stepList(ctx, t, ctx.height - 184 - (extraLarge ? 120 : 0), true),
    extraLarge ? [ui.space(16), week(ctx, 60)] : ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { log: {} }, // working day -> { step name: time it was ticked }
  refreshMinutes: 720,

  // Draw again when the ticks start over each morning.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const clock = Object.fromEntries(parts.map(part => [part.type, Number(part.value)]));
    const sinceMorning =
      (((clock.hour - MORNING + 24) % 24) * 60 + clock.minute) * 60 + clock.second;
    const next = ctx.now - sinceMorning * 1000 - (ctx.now % 1000) + DAY;
    return [0, 1, 2].map(days => ({ at: next + days * DAY + 1000, state: {} }));
  },

  actions: {
    toggle(ctx, args) {
      const date = workingDay(ctx);
      const key = keyOf(date);
      if (!stepsOn(date).includes(args?.name)) return;
      const ticked = { ...(ctx.state.log[key] ?? {}) };
      if (ticked[args.name]) delete ticked[args.name];
      else ticked[args.name] = ctx.now;
      // Keep five weeks of ticks.
      const oldest = keyOf(workingDay(ctx, 35));
      ctx.state.log = Object.fromEntries(
        Object.entries(ctx.state.log).filter(([day]) => day >= oldest),
      );
      ctx.state.log[key] = ticked;
    },
    next(ctx) {
      const t = today(ctx);
      if (t.open.length > 0) widget.actions.toggle(ctx, { name: t.open[0] });
    },
    reset(ctx) {
      ctx.state.log[keyOf(workingDay(ctx))] = {};
    },
  },

  render(ctx) {
    const t = today(ctx);
    if (ctx.family === "small") return renderSmall(t);
    if (ctx.family === "medium") return renderMedium(ctx, t);
    return renderLarge(ctx, t);
  },

  lockScreen: {
    circular: ctx => {
      const t = today(ctx);
      return Gauge({
        value: t.done.length,
        max: t.steps.length,
        valueLabel: String(t.done.length),
        label: "Shutdown",
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const t = today(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("power", { font: 14 }),
          Text("Shutdown", { font: 15, weight: "semibold" }),
        ),
        Text(t.open.length > 0 ? `${t.done.length} of ${t.steps.length} steps done` : "All done", {
          font: 15,
          lineLimit: 1,
        }),
        Progress({ value: t.done.length, total: t.steps.length }),
      );
    },
    inline: ctx => {
      const t = today(ctx);
      return Text(
        t.open.length > 0 ? `Shutdown ${t.done.length} of ${t.steps.length}` : "Shutdown done",
      );
    },
  },
};
