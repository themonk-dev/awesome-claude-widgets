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

// Pet Fed?: morning and evening buttons for each pet, so nobody feeds twice.

const PETS = ["Biscuit", "Miso"]; // 1 to 3 names
const EVENING = 14; // from this hour the evening meal is the one due
const MEALS = [
  { key: "am", name: "Morning", icon: "sun" },
  { key: "pm", name: "Evening", icon: "moon" },
];
const KEEP_DAYS = 14;

const ui = designSystem("pink");

const DAY = 86400000;

// Wall-clock parts of a moment in a time zone, as numbers.
function wallClock(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  const parts = {};
  for (const { type, value } of format.formatToParts(ms)) parts[type] = Number(value);
  return parts;
}

// Days since 1 Jan 1970 for a moment, as the calendar reads in a time zone.
function dayNumber(ms, timeZone) {
  const { year, month, day } = wallClock(ms, timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
}

// The moment a calendar day starts in a time zone.
function startOfDay(dayIndex, timeZone) {
  const noon = dayIndex * DAY + DAY / 2;
  const { year, month, day, hour, minute, second } = wallClock(noon, timeZone);
  return dayIndex * DAY - (Date.UTC(year, month - 1, day, hour, minute, second) - noon);
}

const dayName = (dayIndex, locale, options) =>
  new Date(dayIndex * DAY).toLocaleDateString(locale, { ...options, timeZone: "UTC" });

const today = ctx => dayNumber(ctx.now, ctx.timeZone);
const fedToday = ctx => (ctx.state.day === today(ctx) ? ctx.state.fed : {});
const fedAt = (ctx, pet, meal) => fedToday(ctx)[pet]?.[meal] ?? 0;
const mealNow = ctx => MEALS[wallClock(ctx.now, ctx.timeZone).hour >= EVENING ? 1 : 0];
const mealsFed = (ctx, pet) => MEALS.filter(meal => fedAt(ctx, pet, meal.key)).length;
const fedCount = ctx => PETS.reduce((sum, pet) => sum + mealsFed(ctx, pet), 0);
const dueNow = ctx => PETS.filter(pet => !fedAt(ctx, pet, mealNow(ctx).key));

const clock = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    timeZone: ctx.timeZone,
  });

// The last feed, if it still stands, for Undo.
function lastFeed(ctx) {
  const last = ctx.state.last;
  return last && fedAt(ctx, last.pet, last.meal) ? last : null;
}

// Which meals each pet had on a day, as bits: 1 morning, 2 evening.
const mealBits = (ctx, pet) =>
  MEALS.reduce((bits, meal, index) => bits | (fedAt(ctx, pet, meal.key) ? 1 << index : 0), 0);

function feed(ctx, pet, meal) {
  const state = ctx.state;
  const day = today(ctx);
  if (state.day !== day) {
    state.day = day;
    state.fed = {};
    state.last = null;
  }
  const was = state.fed[pet]?.[meal] ?? 0;
  state.fed = { ...state.fed, [pet]: { ...state.fed[pet], [meal]: was ? 0 : ctx.now } };
  state.last = was ? null : { pet, meal };
  const log = Object.entries(state.log).filter(([key]) => Number(key) > day - KEEP_DAYS);
  state.log = Object.fromEntries([
    ...log.filter(([key]) => Number(key) !== day),
    [day, Object.fromEntries(PETS.map(name => [name, mealBits(ctx, name)]))],
  ]);
}

// A meal button: outlined while open, filled when it is the meal due now, tinted with the time once fed.
function mealButton(ctx, pet, meal, height = 40) {
  const at = fedAt(ctx, pet, meal.key);
  const due = !at && meal.key === mealNow(ctx).key;
  const ink = at ? ui.accent.text : due ? palette.background : palette.label;
  let look = { border: { color: { color: palette.label, opacity: 0.25 }, width: 1 } };
  if (at) look = { background: { color: ui.accent.fill, opacity: 0.18 } };
  else if (due) look = { background: palette.label };
  return Button(
    { action: "feed", args: { pet, meal: meal.key } },
    HStack(
      {
        spacing: 6,
        height,
        maxWidth: "infinity",
        clip: "capsule",
        label: `${pet}, ${meal.name}, ${at ? `fed at ${clock(ctx, at)}` : "not fed"}`,
        ...look,
      },
      Icon(at ? "check" : meal.icon, { font: fontSize.title, weight: "bold", color: ink }),
      ui.text(at ? clock(ctx, at) : meal.name, fontSize.body, "semibold", { color: ink, ...plain }),
    ),
  );
}

const mealButtons = (ctx, pet, height) =>
  HStack(
    { spacing: 8, ...fullWidth },
    MEALS.map(meal => mealButton(ctx, pet, meal, height)),
  );

const status = (ctx, pet) =>
  mealsFed(ctx, pet) ? `${mealsFed(ctx, pet)} of ${MEALS.length} meals today` : "Not fed today";

const petBlock = (ctx, pet) =>
  VStack(
    { spacing: 8, ...fullWidth },
    ui.row(pet, { lead: ui.badge("paw-print", pet), detail: status(ctx, pet), height: 40 }),
    mealButtons(ctx, pet, 40),
  );

function summary(ctx) {
  const due = dueNow(ctx);
  return ui.hero(
    `${mealNow(ctx).name} meal`,
    due.length ? `${due.length} to feed` : "All fed",
    due.length
      ? `Due: ${due.join(", ")}`
      : `${fedCount(ctx)} of ${PETS.length * MEALS.length} meals today`,
  );
}

// This week: two capsules a day per pet, filled for each meal given.
function week(ctx) {
  const days = Array.from({ length: 7 }, (_, index) => today(ctx) - 6 + index);
  const bitsOn = (dayIndex, pet) =>
    dayIndex === today(ctx) ? mealBits(ctx, pet) : (ctx.state.log[dayIndex]?.[pet] ?? 0);
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 0, ...fullWidth },
      ui.text("This week", fontSize.body, "semibold", { width: 88, frameAlign: "leading" }),
      days.map(dayIndex =>
        ui.tertiary(dayName(dayIndex, ctx.locale, { weekday: "narrow" }), fontSize.caption, {
          maxWidth: "infinity",
          textAlign: "center",
        }),
      ),
    ),
    PETS.map(pet =>
      HStack(
        { spacing: 0, height: 28, ...fullWidth },
        ui.secondary(pet, fontSize.body, { width: 88, frameAlign: "leading" }),
        days.map(dayIndex => {
          const bits = bitsOn(dayIndex, pet);
          return HStack(
            {
              spacing: 3,
              maxWidth: "infinity",
              label: `${pet}, ${bits === 3 ? "both meals" : bits ? "1 meal" : "no meals"}`,
            },
            MEALS.map((_, index) =>
              Capsule({
                fill: bits & (1 << index) ? ui.accent.fill : ui.track,
                width: 7,
                height: 16,
                accentable: Boolean(bits & (1 << index)),
              }),
            ),
          );
        }),
      ),
    ),
  );
}

function renderSmall(ctx) {
  const meal = mealNow(ctx);
  const due = dueNow(ctx);
  const last = lastFeed(ctx);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.text(meal.name, fontSize.title, "bold"),
      ui.icon(meal.icon, fontSize.title, `${meal.name} meal`),
      ui.space(0),
    ),
    ui.gap(4),
    PETS.slice(0, 2).map(pet => {
      const at = fedAt(ctx, pet, meal.key);
      return HStack(
        { spacing: 6, height: 20, ...fullWidth },
        ui.text(pet, fontSize.body, "semibold", fullWidth),
        at
          ? ui.text(clock(ctx, at), fontSize.body, "regular", { color: ui.accent.text, ...plain })
          : ui.tertiary("Due", fontSize.body),
      );
    }),
    ui.space(6),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo", enabled: Boolean(last) }),
      due.length
        ? ui.primaryButton("feedNext", { icon: "paw-print", title: due[0], label: `Fed ${due[0]}` })
        : ui.text("All fed", fontSize.body, "semibold", { color: ui.accent.text, ...fullWidth }),
    ),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 16 },
    PETS.slice(0, 2).map(pet =>
      VStack(
        { align: "leading", spacing: 6, ...stretch },
        HStack(
          { spacing: 6, ...fullWidth },
          ui.text(pet, 20, "bold", fullWidth),
          ui.ring(
            36,
            mealsFed(ctx, pet) / MEALS.length,
            ui.icon("paw-print", fontSize.caption, status(ctx, pet)),
          ),
        ),
        ui.space(0),
        MEALS.map(meal => mealButton(ctx, pet, meal, 34)),
      ),
    ),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    summary(ctx),
    ui.gap(16),
    VStack(
      { spacing: extraLarge ? 20 : 12, ...fullWidth },
      PETS.map(pet => petBlock(ctx, pet)),
    ),
    extraLarge ? [ui.gap(24), week(ctx)] : null,
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { day: null, fed: {}, last: null, log: {} },
  refreshMinutes: 720,

  // Redraw at midnight, when everything clears, and when the evening meal becomes due.
  timeline(ctx) {
    const start = startOfDay(today(ctx), ctx.timeZone);
    return [0, 1, 2]
      .flatMap(index => [index * DAY + DAY, index * DAY + EVENING * 3600000])
      .map(offset => start + offset + 1000)
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    feed(ctx, args) {
      if (!PETS.includes(args?.pet) || !MEALS.some(meal => meal.key === args?.meal)) return;
      feed(ctx, args.pet, args.meal);
    },
    feedNext(ctx) {
      const due = dueNow(ctx);
      if (due.length) feed(ctx, due[0], mealNow(ctx).key);
    },
    undo(ctx) {
      const last = lastFeed(ctx);
      if (last) feed(ctx, last.pet, last.meal);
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
        value: fedCount(ctx),
        max: PETS.length * MEALS.length,
        valueLabel: `${fedCount(ctx)}/${PETS.length * MEALS.length}`,
        label: "Fed",
        style: "circularCapacity",
      }),
    rectangular: ctx => {
      const meal = mealNow(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("paw-print", { font: 14, style: "fill" }),
          Text(`${meal.name} meal`, { font: 15, weight: "semibold" }),
        ),
        PETS.slice(0, 2).map(pet => {
          const at = fedAt(ctx, pet, meal.key);
          return Text(`${pet}: ${at ? `fed ${clock(ctx, at)}` : "due"}`, {
            font: 15,
            lineLimit: 1,
          });
        }),
      );
    },
    inline: ctx => {
      const due = dueNow(ctx).length;
      return Text(`${mealNow(ctx).name}: ${due ? `${due} to feed` : "all fed"}`);
    },
  },

  control: ctx => {
    const due = dueNow(ctx);
    const meal = mealNow(ctx);
    if (due.length) {
      return {
        title: `Fed ${due[0]}`,
        value: `${meal.name} due`,
        icon: "paw-print",
        action: "feedNext",
      };
    }
    return { title: "All fed", value: `${meal.name} done`, icon: "check", action: "undo" };
  },
};
