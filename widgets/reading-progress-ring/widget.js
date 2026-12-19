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

// Reading Progress Ring: pages read of the book you're on, as a ring, with the pages a day you
// need to finish in time.

const BOOK = "Middlemarch";
const PAGES = 800; // pages in the book
const DAYS = 30; // days to finish it, counted from the first tap
const STEP = 10; // pages one tap adds

const ui = designSystem("purple");
const DAY = 86400000;

// Days since 1970 on the calendar in the widget's time zone.
function dayNumber(ms, timeZone) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone }).format(ms).split("-");
  return Date.UTC(Number(year), Number(month) - 1, Number(day)) / DAY;
}
const say = (ctx, day, options) =>
  new Date(day * DAY).toLocaleDateString(ctx.locale, { timeZone: "UTC", ...options });

const today = ctx => dayNumber(ctx.now, ctx.timeZone);
const pagesRead = ctx => Math.min(PAGES, ctx.state.read);
const isFinished = ctx => pagesRead(ctx) >= PAGES;
const lastDay = ctx => (ctx.state.start ?? today(ctx)) + DAYS - 1;
const daysLeft = ctx => lastDay(ctx) - today(ctx) + 1;
const pace = ctx => Math.ceil((PAGES - pagesRead(ctx)) / Math.max(1, daysLeft(ctx)));
const finishBy = ctx => say(ctx, lastDay(ctx), { day: "numeric", month: "short" });
const percent = ctx => `${Math.round((100 * pagesRead(ctx)) / PAGES)}%`;

function paceLines(ctx) {
  if (isFinished(ctx)) return ["Finished", "Well read"];
  if (daysLeft(ctx) < 1) return [`${PAGES - pagesRead(ctx)} pages left`, `Past ${finishBy(ctx)}`];
  return [`${pace(ctx)} pages a day`, `to finish by ${finishBy(ctx)}`];
}

const paceBlock = ctx => {
  const [first, second] = paceLines(ctx);
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.text(first, fontSize.body, "semibold"),
    ui.secondary(second),
  );
};

const pageRing = (ctx, diameter) =>
  ui.ring(
    diameter,
    pagesRead(ctx) / PAGES,
    VStack(
      { spacing: 0 },
      ui.text(pagesRead(ctx), diameter >= 100 ? fontSize.number : 20, "bold", {
        contentTransition: "numericText",
        accentable: true,
        minScale: 0.8,
      }),
      ui.secondary(`of ${PAGES}`, fontSize.caption),
    ),
  );

const undoButton = ctx =>
  ui.iconButton("undo", {
    icon: "arrow-bend-up-left",
    label: "Undo",
    enabled: ctx.state.taps.length > 0,
  });

const controls = (ctx, title) =>
  HStack(
    { spacing: 8, ...fullWidth },
    undoButton(ctx),
    isFinished(ctx)
      ? ui.quietButton("reset", {
          icon: "arrow-counter-clockwise",
          title: "Start over",
          label: "Start over",
        })
      : ui.primaryButton("add", { icon: "plus", title, label: `Add ${STEP} pages` }),
  );

function history(ctx, count, height) {
  const days = Array.from({ length: count }, (_, index) => today(ctx) - count + 1 + index);
  const values = days.map(day => ctx.state.log[day] ?? 0);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text(`Last ${count} days`, fontSize.title, "semibold", fullWidth),
    ui.columns(values, {
      max: Math.max(STEP * 3, pace(ctx), ...values),
      height,
      width: count > 7 ? 10 : 12,
      current: count - 1,
      labels: days.map(day => say(ctx, day, { weekday: "narrow" })),
      names: days.map(day => say(ctx, day, { weekday: "long", day: "numeric", month: "long" })),
    }),
  );
}

const MILESTONES = [
  ["A quarter", 0.25],
  ["Half way", 0.5],
  ["Three quarters", 0.75],
  ["The end", 1],
];
const milestones = ctx =>
  VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Milestones", fontSize.title, "semibold", fullWidth),
    MILESTONES.map(([name, share]) => {
      const page = Math.round(PAGES * share);
      return ui.barRow(
        name,
        pagesRead(ctx) >= page ? `Page ${page}, done` : `Page ${page}`,
        pagesRead(ctx) / page,
      );
    }),
  );

function renderSmall(ctx) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(BOOK, fontSize.body, fullWidth),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(pagesRead(ctx), fontSize.hero, "bold", {
        contentTransition: "numericText",
        accentable: true,
        minScale: 0.8,
        ...fullWidth,
      }),
      ui.ring(36, pagesRead(ctx) / PAGES),
    ),
    ui.secondary(`of ${PAGES} pages`, fontSize.body, fullWidth),
    ui.space(8),
    controls(ctx, `+${STEP}`),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 16 },
    pageRing(ctx, 106),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.text(BOOK, fontSize.title, "semibold", fullWidth),
      ui.gap(6),
      paceBlock(ctx),
      ui.space(8),
      controls(ctx, `+${STEP} pages`),
    ),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.text(BOOK, fontSize.title, "semibold", { lineLimit: 2 }),
        ui.text(`${percent(ctx)} read`, fontSize.hero, "bold", {
          contentTransition: "numericText",
          accentable: true,
          minScale: 0.8,
        }),
        paceBlock(ctx),
      ),
      pageRing(ctx, extraLarge ? 120 : 100),
    ),
    ui.gap(20),
    history(ctx, extraLarge ? 14 : 7, extraLarge ? 56 : 64),
    ui.space(16),
    extraLarge ? [milestones(ctx), ui.space(16)] : null,
    controls(ctx, `+${STEP} pages`),
  );
}

widget = {
  layout: 2,
  // read: pages read in all. log: pages by day, last 30 days. taps: [day, pages] for Undo.
  initialState: { read: 0, log: {}, taps: [], start: null },
  refreshMinutes: 720,

  // Draw again just after each midnight, so the pace and days left move on.
  timeline(ctx) {
    const [hour, minute, second] = new Intl.DateTimeFormat("en-GB", {
      timeZone: ctx.timeZone,
      timeStyle: "medium",
      hourCycle: "h23",
    })
      .format(ctx.now)
      .split(":")
      .map(Number);
    const next = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 + DAY + 1000;
    return [0, 1, 2].map(index => ({ at: next + index * DAY, state: {} }));
  },

  actions: {
    add(ctx) {
      const state = ctx.state;
      const day = today(ctx);
      const pages = Math.min(STEP, PAGES - state.read);
      if (pages <= 0) return;
      state.start ??= day;
      state.read += pages;
      state.log[day] = (state.log[day] ?? 0) + pages;
      state.log = Object.fromEntries(
        Object.entries(state.log).filter(([key]) => Number(key) > day - 30),
      );
      state.taps = [...state.taps.slice(-49), [day, pages]];
    },
    undo(ctx) {
      const state = ctx.state;
      const last = state.taps.at(-1);
      if (!last) return;
      const [day, pages] = last;
      state.read = Math.max(0, state.read - pages);
      if (state.log[day] !== undefined) state.log[day] = Math.max(0, state.log[day] - pages);
      state.taps = state.taps.slice(0, -1);
      if (state.read === 0) state.start = null;
    },
    reset(ctx) {
      Object.assign(ctx.state, { read: 0, log: {}, taps: [], start: null });
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: pagesRead(ctx),
        max: PAGES,
        valueLabel: percent(ctx),
        label: "Read",
        style: "circularCapacity",
      }),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("book-open", { font: 14, style: "fill" }),
          Text(BOOK, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(`${pagesRead(ctx)} of ${PAGES} pages`, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: pagesRead(ctx), total: PAGES }),
      ),
    inline: ctx => Text(`${BOOK} ${pagesRead(ctx)} of ${PAGES}`, { lineLimit: 1, minScale: 0.6 }),
  },

  control: ctx => ({
    title: `Add ${STEP} pages`,
    value: `${pagesRead(ctx)} of ${PAGES}`,
    icon: "book-open",
    action: "add",
  }),
};
