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

// Trip Spend Tally: tap in costs on a trip and see the total against the budget.

const BUDGET = 1200;
const CURRENCY = "GBP"; // ISO code
const DAYS = 7; // the trip's length; it starts at the first tap
const PRESETS = [5, 20, 50]; // small shows the middle one, medium the last two, large all three

const calm = designSystem("blue");
const over = designSystem("red");

const DAY = 86400000;

// A day is its local date as a UTC midnight, so days add and subtract cleanly.
const todayMs = ctx =>
  Date.parse(
    `${new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone })}T00:00:00Z`,
  );
const keyOf = ms => new Date(ms).toISOString().slice(0, 10);

const firstDay = ctx =>
  ctx.state.start ? Date.parse(`${ctx.state.start}T00:00:00Z`) : todayMs(ctx);
const dayOfTrip = ctx => Math.round((todayMs(ctx) - firstDay(ctx)) / DAY) + 1;
const tripOver = ctx => Boolean(ctx.state.start) && dayOfTrip(ctx) > DAYS;
const spent = ctx => Object.values(ctx.state.log).reduce((sum, value) => sum + value, 0);
const tripDays = ctx => Array.from({ length: DAYS }, (_, index) => firstDay(ctx) + index * DAY);
const daysSoFar = ctx => Math.max(1, Math.min(dayOfTrip(ctx), DAYS));

const money = (ctx, value) =>
  Math.round(value).toLocaleString(ctx.locale, {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

function verdict(ctx, total) {
  if (total > BUDGET) return `${money(ctx, total - BUDGET)} over`;
  return tripOver(ctx) ? "Trip over" : `${money(ctx, BUDGET - total)} left`;
}

const amount = (ui, ctx, total, size, props = {}) =>
  ui.text(money(ctx, total), size, "bold", {
    contentTransition: "numericText",
    accentable: true,
    privacy: true,
    minScale: 0.6,
    ...props,
  });

const budgetRing = (ui, diameter, total, center) =>
  ZStack(
    {
      privacy: true,
      label: `${Math.round((Math.min(total, BUDGET) / BUDGET) * 100)}% of the budget spent`,
    },
    ui.ring(diameter, total / BUDGET, center),
  );

// Undo, then one button per amount; the last is the main one. New trip once it is over.
function controls(ui, ctx, amounts) {
  if (tripOver(ctx)) {
    return ui.primaryButton("reset", {
      icon: "airplane",
      title: "New trip",
      label: "Start a new trip",
    });
  }
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("undo", {
      icon: "arrow-bend-up-left",
      label: "Undo",
      enabled: ctx.state.steps.length > 0,
    }),
    amounts
      .slice(0, -1)
      .map(by => ui.quietButton("add", { title: `+${money(ctx, by)}`, args: { by } })),
    Button(
      { action: "add", args: { by: amounts.at(-1) } },
      HStack(
        {
          spacing: 6,
          height: 40,
          maxWidth: "infinity",
          padding: { horizontal: 12 },
          background: palette.label,
          clip: "capsule",
        },
        ui.text(`+${money(ctx, amounts.at(-1))}`, fontSize.body, "semibold", {
          color: palette.background,
        }),
      ),
    ),
  );
}

function perDay(ui, ctx, height, withTitle) {
  const days = tripDays(ctx);
  const values = days.map(ms => ctx.state.log[keyOf(ms)] ?? 0);
  const today = Math.round((todayMs(ctx) - firstDay(ctx)) / DAY);
  const weekday = width => ms =>
    new Date(ms).toLocaleDateString(ctx.locale, { weekday: width, timeZone: "UTC" });
  const average = ctx.state.start
    ? `${money(ctx, spent(ctx) / daysSoFar(ctx))} average`
    : `${money(ctx, BUDGET / DAYS)} allowed`;
  return VStack(
    { spacing: 8, ...fullWidth },
    withTitle
      ? HStack(
          { spacing: 8, ...fullWidth },
          ui.text("Per day", fontSize.title, "semibold"),
          ui.space(),
          ui.secondary(average, fontSize.body, { privacy: true }),
        )
      : null,
    ui.columns(values, {
      max: Math.max(BUDGET / DAYS, ...values),
      height,
      current: today >= 0 && today < DAYS ? today : undefined,
      labels: days.map(weekday("narrow")),
      names: days.map(weekday("long")),
    }),
  );
}

function pace(ui, ctx) {
  const total = spent(ctx);
  const onPace = (total / daysSoFar(ctx)) * DAYS;
  const daysLeft = Math.max(1, DAYS - dayOfTrip(ctx) + 1);
  return VStack(
    { spacing: 8, ...fullWidth },
    ctx.state.start
      ? ui.barRow("On pace for", money(ctx, onPace), onPace / BUDGET)
      : HStack(
          { spacing: 8, ...fullWidth },
          ui.text("On pace for", fontSize.body, "semibold"),
          ui.space(),
          ui.secondary("After the first spend"),
        ),
    ui.secondary(
      tripOver(ctx)
        ? `The ${DAYS} day trip is over`
        : `${money(ctx, Math.max(0, BUDGET - total) / daysLeft)} a day left to spend`,
      fontSize.body,
      { privacy: true, ...fullWidth },
    ),
  );
}

function renderLarge(ui, ctx, total) {
  const extraLarge = ctx.family === "extraLarge";
  const icon = total > BUDGET ? "warning" : tripOver(ctx) ? "check" : "airplane";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary("Trip spend"),
        amount(ui, ctx, total, fontSize.hero),
        ui.secondary(`of ${money(ctx, BUDGET)}, ${verdict(ctx, total)}`, fontSize.body, {
          privacy: true,
          minScale: 0.8,
        }),
      ),
      budgetRing(
        ui,
        extraLarge ? 128 : 100,
        total,
        ui.icon(icon, fontSize.number, total > BUDGET ? "Over budget" : "Trip"),
      ),
    ),
    ui.space(16),
    perDay(ui, ctx, extraLarge ? 120 : 64, true),
    ui.space(16),
    extraLarge ? [pace(ui, ctx), ui.space(16)] : null,
    controls(ui, ctx, PRESETS),
  );
}

widget = {
  layout: 2,
  initialState: { start: "", log: {}, steps: [] },
  refreshMinutes: 720,

  timeline(ctx) {
    const date = new Date(ctx.now);
    return [1, 2, 3].map(days => ({
      at: new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime() + 1000,
      state: {},
    }));
  },

  actions: {
    add(ctx, args) {
      const state = ctx.state;
      if (tripOver(ctx)) return;
      const by = Number(args?.by) || PRESETS[1];
      const today = keyOf(todayMs(ctx));
      if (!state.start) state.start = today;
      state.log[today] = Math.min(999999, (state.log[today] ?? 0) + by);
      state.steps = [...state.steps.slice(-59), { day: today, by }];
    },
    undo(ctx) {
      const state = ctx.state;
      const last = state.steps.at(-1);
      if (!last) return;
      state.log[last.day] = Math.max(0, (state.log[last.day] ?? 0) - last.by);
      if (!state.log[last.day]) delete state.log[last.day];
      state.steps = state.steps.slice(0, -1);
      if (state.steps.length === 0 && Object.keys(state.log).length === 0) state.start = "";
    },
    reset(ctx) {
      Object.assign(ctx.state, { start: "", log: {}, steps: [] });
    },
  },

  render(ctx) {
    const total = spent(ctx);
    const ui = total > BUDGET ? over : calm;
    if (ctx.family === "small") {
      return VStack(
        { ...ui.root, align: "leading", spacing: 0 },
        ui.secondary("Trip spend"),
        amount(ui, ctx, total, fontSize.hero),
        ui.secondary(`of ${money(ctx, BUDGET)}`),
        ui.space(8),
        controls(ui, ctx, [PRESETS[1]]),
      );
    }
    if (ctx.family === "medium") {
      return HStack(
        { ...ui.root, spacing: 16 },
        budgetRing(
          ui,
          106,
          total,
          VStack(
            { spacing: 0, width: 66 },
            amount(ui, ctx, total, fontSize.title, { textAlign: "center" }),
            ui.tertiary(`of ${money(ctx, BUDGET)}`, fontSize.caption, { minScale: 0.7 }),
          ),
        ),
        VStack(
          { align: "leading", spacing: 0, ...stretch },
          HStack(
            { spacing: 8, ...fullWidth },
            ui.text(`Day ${Math.min(dayOfTrip(ctx), DAYS)} of ${DAYS}`, fontSize.body, "semibold"),
            ui.space(),
            ui.secondary(verdict(ctx, total), fontSize.body, { privacy: true }),
          ),
          ui.space(6),
          perDay(ui, ctx, 24, false),
          ui.space(6),
          controls(ui, ctx, PRESETS.slice(1)),
        ),
      );
    }
    return renderLarge(ui, ctx, total);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: Math.min(spent(ctx), BUDGET),
        max: BUDGET,
        valueLabel: money(ctx, spent(ctx)),
        label: "Trip",
        style: "circularCapacity",
        privacy: true,
      }),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("airplane", { font: 14, style: "fill" }),
          Text("Trip spend", { font: 15, weight: "semibold" }),
        ),
        Text(`${money(ctx, spent(ctx))} of ${money(ctx, BUDGET)}`, {
          font: 15,
          lineLimit: 1,
          privacy: true,
        }),
        Progress({ value: Math.min(spent(ctx), BUDGET), total: BUDGET, privacy: true }),
      ),
    inline: ctx =>
      Text(`Trip ${money(ctx, spent(ctx))} of ${money(ctx, BUDGET)}`, { privacy: true }),
  },

  control: ctx => ({
    title: `Add ${money(ctx, PRESETS[1])}`,
    value: `${money(ctx, spent(ctx))} spent`,
    icon: "coins",
    action: "add",
    args: { by: PRESETS[1] },
    privacy: true,
  }),
};
