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

// Recovery Check-in: three quick ratings turn into a plain call for the day. No scores, no health claims.

const MORNING = 4; // the hour the check-in clears each morning, 24 hour clock
const QUESTIONS = [
  { key: "sleep", name: "Sleep", words: ["Poor", "OK", "Good"], low: 1, high: 3 },
  { key: "sore", name: "Soreness", words: ["Low", "Some", "High"], low: 3, high: 1 },
  { key: "energy", name: "Energy", words: ["Low", "OK", "High"], low: 1, high: 3 },
];
const CALLS = {
  hard: {
    word: "Train hard",
    short: "Hard",
    icon: "lightning",
    line: "Full plan today",
    rule: "No low marks, 2 good",
  },
  easy: {
    word: "Go easy",
    short: "Easy",
    icon: "person-simple-walk",
    line: "Light, short work",
    rule: "Anything in between",
  },
  rest: {
    word: "Rest day",
    short: "Rest",
    icon: "bed",
    line: "Walk and stretch",
    rule: "2 or more low marks",
  },
};
const BLANK = { sleep: 0, sore: 0, energy: 0 };
const KEEP_DAYS = 35;

const ui = designSystem("green");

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

// The check-in's day starts at MORNING, not at midnight.
const checkDay = (ctx, ms = ctx.now) => dayNumber(ms - MORNING * 3600000, ctx.timeZone);
const ratings = ctx => (ctx.state.day === checkDay(ctx) ? ctx.state.ratings : BLANK);
const toRate = values => QUESTIONS.filter(question => !values[question.key]).length;

// Train hard: no low marks and 2 good. Rest: 2 or more low marks. Go easy: anything in between.
function callOf(values) {
  if (toRate(values) > 0) return null;
  const lows = QUESTIONS.filter(question => values[question.key] === question.low).length;
  const highs = QUESTIONS.filter(question => values[question.key] === question.high).length;
  if (lows >= 2) return "rest";
  return lows === 0 && highs >= 2 ? "hard" : "easy";
}

function save(ctx) {
  const state = ctx.state;
  const day = checkDay(ctx);
  const call = callOf(state.ratings);
  const kept = Object.entries(state.log).filter(
    ([key]) => Number(key) > day - KEEP_DAYS && Number(key) !== day,
  );
  state.log = Object.fromEntries(call ? [...kept, [day, call]] : kept);
}

// A rating choice: a capsule, filled when chosen.
function choice(question, value, values, { height = 32, size = fontSize.caption } = {}) {
  const chosen = values[question.key] === value;
  return Button(
    { action: "rate", args: { key: question.key, value } },
    ui.text(question.words[value - 1], size, "semibold", {
      color: chosen ? palette.background : palette.label,
      background: chosen ? palette.label : { color: palette.label, opacity: 0.06 },
      height,
      maxWidth: "infinity",
      clip: "capsule",
      minScale: 0.8,
      label: `${question.name}, ${question.words[value - 1]}${chosen ? ", chosen" : ""}`,
    }),
  );
}

// Ratings and calls are health data: privacy hides them on the Lock Screen and in screen shares.
const choices = (question, values, options) =>
  HStack(
    { spacing: 6, privacy: true, ...fullWidth },
    [1, 2, 3].map(value => choice(question, value, values, options)),
  );

// Three round marks, filled up to the rating.
const dots = (question, values) =>
  HStack(
    { spacing: 2, privacy: true },
    [1, 2, 3].map(value =>
      Button(
        { action: "rate", args: { key: question.key, value } },
        ZStack(
          { width: 32, height: 32, label: `${question.name}, ${question.words[value - 1]}` },
          Circle({
            fill: value <= values[question.key] ? ui.accent.fill : ui.track,
            width: 20,
            height: 20,
            accentable: value <= values[question.key],
          }),
        ),
      ),
    ),
  );

const redo = values =>
  ui.iconButton("clear", {
    icon: "arrow-counter-clockwise",
    label: "Start again",
    enabled: toRate(values) < 3,
  });

const dial = (values, call, diameter) =>
  VStack(
    { spacing: 0, privacy: true },
    ui.ring(
      diameter,
      (QUESTIONS.length - toRate(values)) / QUESTIONS.length,
      call
        ? ui.icon(CALLS[call].icon, fontSize.number, CALLS[call].word)
        : ui.text(toRate(values), fontSize.number, "bold", {
            accentable: true,
            label: `${toRate(values)} to rate`,
          }),
    ),
  );

const headline = (values, call) =>
  VStack(
    { spacing: 0, privacy: Boolean(call), ...fullWidth },
    ui.hero(
      call ? "Today's call" : "Recovery",
      call ? CALLS[call].word : `${toRate(values)} to rate`,
      call ? CALLS[call].line : "Sleep, soreness, energy",
    ),
  );

// The last 7 days' calls, today ringed while it has none.
function week(ctx, values) {
  const today = checkDay(ctx);
  return HStack(
    { spacing: 0, privacy: true, ...fullWidth },
    Array.from({ length: 7 }, (_, index) => today - 6 + index).map((dayIndex, index) => {
      const call = dayIndex === today ? callOf(values) : ctx.state.log[dayIndex];
      const name = dayName(dayIndex, ctx.locale, { weekday: "long" });
      let mark = ZStack(
        { width: 30, height: 30, label: `${name}, no call` },
        Circle({ fill: ui.track }),
      );
      if (call) mark = ui.badge(CALLS[call].icon, `${name}, ${CALLS[call].word}`);
      else if (dayIndex === today)
        mark = ZStack(
          { width: 30, height: 30, label: `${name}, no call yet` },
          Circle({ stroke: ui.accent.fill, lineWidth: 2 }),
        );
      return [
        index > 0 ? ui.space(2) : null,
        VStack(
          { spacing: 6 },
          mark,
          ui.text(
            dayName(dayIndex, ctx.locale, { weekday: "narrow" }),
            fontSize.caption,
            "regular",
            {
              color: dayIndex === today ? palette.label : palette.tertiaryLabel,
            },
          ),
        ),
      ];
    }),
  );
}

const rules = call =>
  VStack(
    { spacing: 6, ...fullWidth },
    ui.text("How the call works", fontSize.title, "semibold", fullWidth),
    ["hard", "easy", "rest"].map(key =>
      HStack(
        { spacing: 8, ...fullWidth },
        Icon(CALLS[key].icon, {
          font: fontSize.body,
          weight: "bold",
          color: key === call ? ui.accent.text : palette.tertiaryLabel,
          width: 24,
        }),
        ui.text(CALLS[key].word, fontSize.body, "semibold", { width: 92, frameAlign: "leading" }),
        ui.secondary(CALLS[key].rule, fontSize.body, fullWidth),
      ),
    ),
  );

function renderSmall(values, call) {
  if (call) {
    return VStack(
      { ...ui.root, align: "leading", spacing: 0 },
      HStack(
        { spacing: 6, ...fullWidth },
        ui.secondary("Today"),
        VStack(
          { spacing: 0, privacy: true },
          ui.icon(CALLS[call].icon, fontSize.title, CALLS[call].word),
        ),
      ),
      ui.text(CALLS[call].word, 20, "bold", { color: ui.accent.text, privacy: true }),
      ui.secondary(CALLS[call].line, fontSize.caption, {
        lineLimit: 2,
        privacy: true,
        ...fullWidth,
      }),
      ui.space(6),
      ui.quietButton("clear", { icon: "arrow-counter-clockwise", title: "Redo" }),
    );
  }
  const question = QUESTIONS.find(item => !values[item.key]);
  const step = QUESTIONS.indexOf(question);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 4, ...fullWidth },
      ui.secondary("Recovery", fontSize.body, fullWidth),
      QUESTIONS.map((_, index) =>
        Circle({ fill: index < step ? ui.accent.fill : ui.track, width: 8, height: 8 }),
      ),
    ),
    ui.gap(4),
    ui.text(question.name, 20, "bold"),
    ui.space(8),
    choices(question, values),
  );
}

function renderMedium(values, call) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, width: 74, maxHeight: "infinity" },
      dial(values, call, 74),
      ui.space(4),
      redo(values),
    ),
    VStack(
      { spacing: 2, ...stretch },
      ui.text(
        call ? CALLS[call].word : `Recovery, ${toRate(values)} to rate`,
        fontSize.title,
        "semibold",
        {
          color: call ? ui.accent.text : palette.label,
          privacy: Boolean(call),
          ...fullWidth,
        },
      ),
      QUESTIONS.map(question =>
        HStack(
          { spacing: 4, height: 32, ...fullWidth },
          ui.secondary(question.name, fontSize.body, fullWidth),
          dots(question, values),
        ),
      ),
    ),
  );
}

function renderLarge(ctx, values, call) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 12, align: "top" }, headline(values, call), redo(values)),
    ui.gap(16),
    VStack(
      { spacing: extraLarge ? 12 : 8, ...fullWidth },
      QUESTIONS.map(question =>
        HStack(
          { spacing: 8, ...fullWidth },
          ui.text(question.name, fontSize.body, "semibold", { width: 80, frameAlign: "leading" }),
          choices(question, values, { height: extraLarge ? 40 : 34, size: fontSize.body }),
        ),
      ),
    ),
    ui.gap(16),
    ui.text("Last 7 days", fontSize.title, "semibold", fullWidth),
    ui.gap(8),
    week(ctx, values),
    extraLarge ? [ui.gap(16), rules(call)] : null,
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { day: null, ratings: BLANK, log: {} },
  refreshMinutes: 720,

  // Redraw when the check-in clears each morning.
  timeline(ctx) {
    const today = dayNumber(ctx.now, ctx.timeZone);
    return [0, 1, 2, 3]
      .map(index => startOfDay(today + index, ctx.timeZone) + MORNING * 3600000 + 1000)
      .filter(at => at > ctx.now)
      .slice(0, 3)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    rate(ctx, args) {
      const question = QUESTIONS.find(item => item.key === args?.key);
      if (!question || ![1, 2, 3].includes(args.value)) return;
      if (ctx.state.day !== checkDay(ctx)) {
        ctx.state.day = checkDay(ctx);
        ctx.state.ratings = BLANK;
      }
      ctx.state.ratings = { ...ctx.state.ratings, [question.key]: args.value };
      save(ctx);
    },
    clear(ctx) {
      ctx.state.day = checkDay(ctx);
      ctx.state.ratings = BLANK;
      save(ctx);
    },
  },

  render(ctx) {
    const values = ratings(ctx);
    const call = callOf(values);
    if (ctx.family === "small") return renderSmall(values, call);
    if (ctx.family === "medium") return renderMedium(values, call);
    return renderLarge(ctx, values, call);
  },

  lockScreen: {
    circular: ctx => {
      const values = ratings(ctx);
      const call = callOf(values);
      if (call) {
        return VStack(
          { spacing: 0, privacy: true },
          Icon(CALLS[call].icon, { font: 20, style: "fill" }),
          Text(CALLS[call].short, { font: 13, weight: "semibold", minScale: 0.6 }),
        );
      }
      return VStack(
        { spacing: 0 },
        Text(String(toRate(values)), { font: 20, weight: "bold" }),
        Text("to rate", { font: 11 }),
      );
    },
    rectangular: ctx => {
      const values = ratings(ctx);
      const call = callOf(values);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Recovery", { font: 15, weight: "semibold" }),
        Text(call ? CALLS[call].word : `${toRate(values)} to rate`, {
          font: 15,
          lineLimit: 1,
          privacy: Boolean(call),
        }),
        Text(call ? CALLS[call].line : "Sleep, soreness, energy", {
          font: 15,
          lineLimit: 1,
          privacy: Boolean(call),
        }),
      );
    },
    inline: ctx => {
      const values = ratings(ctx);
      const call = callOf(values);
      return Text(call ? `${CALLS[call].word} today` : `Recovery: ${toRate(values)} to rate`, {
        privacy: Boolean(call),
      });
    },
  },
};
