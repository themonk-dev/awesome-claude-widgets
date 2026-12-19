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

// Protein Tally: grams of protein today toward a daily goal, with quick add buttons and Undo.

const GOAL = 120; // grams a day
// For fibre or veg portions, change GOAL, UNIT, WHAT and the steps in ADDS.
const UNIT = "g";
const WHAT = "Protein";
const ADDS = [10, 20, 30]; // the middle one is the main button
const DAYS_KEPT = 35;
const DAY = 86400000;

const ui = designSystem("green");
const MAIN_ADD = ADDS[1];

function zoneClock(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const parts = {};
  for (const part of format.formatToParts(ms)) parts[part.type] = Number(part.value);
  return parts;
}

const todayIndex = ctx => {
  const { year, month, day } = zoneClock(ctx.now, ctx.timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
};
const recent = (ctx, count) =>
  Array.from({ length: count }, (_, index) => todayIndex(ctx) - count + 1 + index);
const amountOn = (ctx, day) => ctx.state.log[day] ?? 0;
const amountToday = ctx => amountOn(ctx, todayIndex(ctx));
// Today's taps, so Undo can take back the last one.
const tapsToday = ctx => (ctx.state.day === todayIndex(ctx) ? ctx.state.taps : []);
const weekdayOf = (ctx, day, style) =>
  new Date(day * DAY).toLocaleDateString(ctx.locale, { weekday: style, timeZone: "UTC" });
const days = count => `${count} ${count === 1 ? "day" : "days"}`;

function verdict(amount) {
  if (amount >= GOAL) return "Goal reached";
  if (amount === 0) return `${GOAL} ${UNIT} to go today`;
  return `${GOAL - amount} ${UNIT} to go`;
}

const verdictText = amount =>
  amount >= GOAL
    ? ui.text(verdict(amount), fontSize.body, "semibold", { color: ui.accent.text })
    : ui.secondary(verdict(amount));

const dial = (diameter, amount, center) => ui.ring(diameter, Math.min(amount, GOAL) / GOAL, center);

function addButtons(ctx, withUnit) {
  const title = by => `+${by}${withUnit ? ` ${UNIT}` : ""}`;
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("undo", {
      icon: "arrow-bend-up-left",
      label: "Undo",
      enabled: tapsToday(ctx).length > 0,
    }),
    ADDS.map(by =>
      by === MAIN_ADD
        ? ui.primaryButton("addMain", {
            icon: "plus",
            title: title(by).slice(1),
            label: `Add ${by} ${UNIT}`,
          })
        : ui.quietButton("add", { title: title(by), label: `Add ${by} ${UNIT}`, args: { by } }),
    ),
  );
}

function week(ctx, height, title) {
  const list = recent(ctx, 7);
  const values = list.map(day => amountOn(ctx, day));
  const average = Math.round(values.reduce((sum, value) => sum + value, 0) / 7);
  return VStack(
    { spacing: 8, ...fullWidth },
    title
      ? HStack(
          { spacing: 8, ...fullWidth },
          ui.text(title, fontSize.title, "semibold", fullWidth),
          ui.secondary(`Average ${average} ${UNIT}`, fontSize.body, plain),
        )
      : null,
    ui.columns(values, {
      max: Math.max(GOAL, ...values),
      height,
      current: 6,
      labels: list.map(day => weekdayOf(ctx, day, "narrow")),
      names: list.map(day => weekdayOf(ctx, day, "long")),
    }),
  );
}

function fourWeeks(ctx) {
  const list = recent(ctx, 28);
  const atGoal = list.filter(day => amountOn(ctx, day) >= GOAL).length;
  const total = list.reduce((sum, day) => sum + amountOn(ctx, day), 0);
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last 4 weeks", fontSize.title, "semibold", fullWidth),
      ui.secondary(`${days(atGoal)} at goal`, fontSize.body, plain),
    ),
    Dots({
      data: list.map(day => toShare(amountOn(ctx, day) / GOAL)),
      columns: 14,
      gap: 0.3,
      color: ui.accent.fill,
      today: 27,
      maxWidth: "infinity",
      label: `${days(atGoal)} at goal in 4 weeks`,
    }),
    ui.secondary(`${total.toLocaleString(ctx.locale)} ${UNIT} in 4 weeks`),
  );
}

function summary(amount, diameter) {
  const reached = amount >= GOAL;
  return HStack(
    { spacing: 16, ...fullWidth },
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary(`${WHAT} today`),
      ui.text(`${amount} ${UNIT}`, fontSize.hero, "bold", {
        contentTransition: "numericText",
        minScale: 0.8,
        accentable: true,
      }),
      verdictText(amount),
    ),
    dial(
      diameter,
      amount,
      ui.icon(reached ? "check" : "fork-knife", 28, reached ? "Goal reached" : WHAT),
    ),
  );
}

function renderSmall(ctx, amount) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(WHAT),
        ui.text(`${amount} ${UNIT}`, fontSize.number, "bold", {
          contentTransition: "numericText",
          minScale: 0.7,
          accentable: true,
        }),
        ui.secondary(`of ${GOAL} ${UNIT}`),
      ),
      dial(40, amount),
    ),
    ui.space(8),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.iconButton("undo", {
        icon: "arrow-bend-up-left",
        label: "Undo",
        enabled: tapsToday(ctx).length > 0,
      }),
      ui.primaryButton("addMain", {
        icon: "plus",
        title: `${MAIN_ADD} ${UNIT}`,
        label: `Add ${MAIN_ADD} ${UNIT}`,
      }),
    ),
  );
}

function renderMedium(ctx, amount) {
  return HStack(
    { ...ui.root, spacing: 16 },
    dial(
      100,
      amount,
      VStack(
        { spacing: 0 },
        ui.text(amount, fontSize.number, "bold", {
          contentTransition: "numericText",
          minScale: 0.7,
          accentable: true,
        }),
        ui.secondary(UNIT === "g" ? "grams" : UNIT, fontSize.caption),
      ),
    ),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.text(WHAT, fontSize.body, "semibold", fullWidth),
        amount >= GOAL
          ? ui.text("Goal reached", fontSize.body, "semibold", { color: ui.accent.text, ...plain })
          : ui.secondary(`${GOAL - amount} ${UNIT} to go`, fontSize.body, plain),
      ),
      ui.space(6),
      week(ctx, 24),
      ui.space(8),
      addButtons(ctx, false),
    ),
  );
}

function renderLarge(ctx, amount) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    summary(amount, extraLarge ? 120 : 108),
    ui.space(16),
    week(ctx, extraLarge ? 96 : 64, "Last 7 days"),
    ui.space(16),
    extraLarge ? [fourWeeks(ctx), ui.space(16)] : null,
    addButtons(ctx, true),
  );
}

function addAmount(ctx, by) {
  const { state } = ctx;
  const day = todayIndex(ctx);
  if (state.day !== day) {
    state.day = day;
    state.taps = [];
  }
  state.log = Object.fromEntries(
    Object.entries(state.log).filter(([key]) => Number(key) > day - DAYS_KEPT),
  );
  state.log[day] = Math.min(9999, amountOn(ctx, day) + by);
  state.taps = [...state.taps.slice(-49), by];
}

widget = {
  layout: 2,
  initialState: { log: {}, day: 0, taps: [] },
  refreshMinutes: 720,

  timeline(ctx) {
    const { hour, minute, second } = zoneClock(ctx.now, ctx.timeZone);
    const midnight = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 - (ctx.now % 1000);
    return [1, 2, 3].map(count => ({ at: midnight + count * DAY + 1000, state: {} }));
  },

  actions: {
    add(ctx, args) {
      addAmount(ctx, ADDS.includes(Number(args?.by)) ? Number(args.by) : MAIN_ADD);
    },
    addMain(ctx) {
      addAmount(ctx, MAIN_ADD);
    },
    undo(ctx) {
      const { state } = ctx;
      const day = todayIndex(ctx);
      if (state.day !== day || state.taps.length === 0) return;
      state.log[day] = Math.max(0, amountOn(ctx, day) - state.taps.at(-1));
      state.taps = state.taps.slice(0, -1);
    },
  },

  render(ctx) {
    const amount = amountToday(ctx);
    if (ctx.family === "small") return renderSmall(ctx, amount);
    if (ctx.family === "medium") return renderMedium(ctx, amount);
    return renderLarge(ctx, amount);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: Math.min(amountToday(ctx), GOAL),
        max: GOAL,
        valueLabel: String(amountToday(ctx)),
        label: WHAT,
        style: "circularCapacity",
      }),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("fork-knife", { font: 14 }),
          Text(WHAT, { font: 15, weight: "semibold" }),
        ),
        Text(`${amountToday(ctx)} of ${GOAL} ${UNIT} today`, { font: 15, lineLimit: 1 }),
        Progress({ value: Math.min(amountToday(ctx), GOAL), total: GOAL }),
      ),
    inline: ctx => Text(`${WHAT} ${amountToday(ctx)} of ${GOAL} ${UNIT}`),
  },

  control: ctx => ({
    title: `Add ${MAIN_ADD} ${UNIT}`,
    value: `${amountToday(ctx)} of ${GOAL} ${UNIT}`,
    icon: "fork-knife",
    action: "addMain",
  }),
};
