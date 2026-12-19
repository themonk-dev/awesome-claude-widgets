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

// Mental Math Sprint: a quick sum with answers to tap. Five right in a row moves you up a level.

const LEVEL_UP = 5; // right answers in a row per level
const LEVELS = [
  ["Sums", "Add two numbers up to 50"],
  ["Take-aways", "Subtract within 100"],
  ["Times tables", "Multiply up to 12 \u00d7 12"],
];
const NEAR = [10, -10, 1, -1, 2, -2, 11, -9]; // how far wrong answers sit from the right one

const ui = designSystem("orange");

const levelOf = state => Math.min(LEVELS.length, 1 + Math.floor(state.streak / LEVEL_UP));
const toNext = state =>
  levelOf(state) === LEVELS.length ? 1 : (state.streak % LEVEL_UP) / LEVEL_UP;

// A small seeded random source, so a sum stays the same between renders.
function seeded(seed) {
  let value = ((seed + 1) * 2654435761) % 4294967296;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

function sumFor(count, level) {
  const random = seeded(count);
  const between = (low, high) => low + Math.floor(random() * (high - low + 1));
  let a;
  let b;
  let sign;
  let answer;
  if (level === 1) {
    a = between(6, 49);
    b = between(4, 49);
    sign = "+";
    answer = a + b;
  } else if (level === 2) {
    a = between(30, 99);
    b = between(11, a - 6);
    sign = "\u2212";
    answer = a - b;
  } else {
    a = between(3, 12);
    b = between(3, 12);
    sign = "\u00d7";
    answer = a * b;
  }
  const choices = [];
  while (choices.length < 2) {
    const wrong = answer + NEAR[Math.floor(random() * NEAR.length)];
    if (wrong > 0 && wrong !== answer && !choices.includes(wrong)) choices.push(wrong);
  }
  choices.splice(Math.floor(random() * 3), 0, answer);
  return { text: `${a} ${sign} ${b}`, answer, choices };
}

const current = state => sumFor(state.count, levelOf(state));

// The answers on show: all three, or two (the right one and the first wrong one) on small.
function choicesShown(state, keys) {
  const sum = current(state);
  if (keys === 3) return sum.choices;
  const wrong = sum.choices.find(value => value !== sum.answer);
  return sum.choices.filter(value => value === sum.answer || value === wrong);
}

// A row of answer keys. Each passes its place, not its value, so the tap and the picture agree.
const answerKeys = (state, keys, height, size) =>
  HStack(
    { spacing: 8, height, ...fullWidth },
    choicesShown(state, keys).map((value, index) =>
      Button(
        { action: "answer", args: { index, keys } },
        HStack(
          {
            height,
            maxWidth: "infinity",
            clip: "capsule",
            border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
          },
          ui.text(value, size, "semibold", { minScale: 0.8, ...plain }),
        ),
      ),
    ),
  );

// What the last tap did.
function lastLine(state, short) {
  const last = state.last;
  if (!last) {
    const level = levelOf(state);
    return ui.secondary(
      short ? `Level ${level}` : `Level ${level}, ${LEVELS[level - 1][0]}`,
      fontSize.caption,
    );
  }
  const color = last.right ? ui.accent.text : palette.secondaryLabel;
  if (short) {
    return ui.text(
      last.right ? `Right, ${last.answer}` : `It was ${last.answer}`,
      fontSize.caption,
      "semibold",
      { color },
    );
  }
  return HStack(
    { spacing: 4, ...fullWidth },
    Icon(last.right ? "check-circle" : "x-circle", {
      font: fontSize.body,
      style: "fill",
      color,
      label: last.right ? "Right" : "Wrong",
    }),
    ui.text(`${last.right ? "Right" : "No"}: ${last.sum}`, fontSize.caption, "semibold", { color }),
  );
}

const flame = (state, diameter, size) =>
  ui.ring(
    diameter,
    toNext(state),
    Icon("fire", {
      font: size,
      style: "fill",
      color: ui.accent.text,
      label: `Level ${levelOf(state)}, ${state.streak % LEVEL_UP} of ${LEVEL_UP} to the next`,
    }),
  );

const sumText = (state, size) =>
  ui.text(current(state).text, size, "bold", {
    contentTransition: "numericText",
    minScale: 0.7,
    accentable: true,
    ...fullWidth,
  });

const stat = (value, label) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.text(value, 20, "bold", plain),
    ui.secondary(label),
  );

// The last 10 answers as marks: a check for right, a cross for wrong, a dot for not yet.
const recent = state =>
  HStack(
    { spacing: 4, ...fullWidth },
    ui.secondary("Last 10", fontSize.body, { fixedSize: true }),
    ui.space(4),
    Array.from({ length: 10 }, (_, index) => {
      const mark = state.recent[9 - index];
      const name = mark === undefined ? "dot-outline" : mark ? "check" : "x";
      const label = mark === undefined ? "Not yet" : mark ? "Right" : "Wrong";
      return Icon(name, {
        font: fontSize.body,
        weight: "bold",
        color: mark ? ui.accent.text : palette.tertiaryLabel,
        width: 18,
        height: 18,
        label,
      });
    }),
  );

const levelRows = state =>
  VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Levels", { icon: "trophy" }),
    LEVELS.map(([name, line], index) => {
      const level = levelOf(state);
      const now = index + 1 === level;
      const passed = index + 1 < level;
      return ui.row(name, {
        lead: ui.letter(index + 1, { done: !now }),
        detail: line,
        value: now ? "Now" : passed ? "Passed" : `${index * LEVEL_UP} in a row`,
        height: 48,
      });
    }),
  );

function renderSmall(state) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 4, ...fullWidth },
      lastLine(state, true),
      ui.space(4),
      ui.icon("fire", fontSize.caption, "Streak"),
      ui.text(state.streak, fontSize.caption, "semibold", { color: ui.accent.text, ...plain }),
    ),
    ui.gap(4),
    sumText(state, fontSize.number),
    ui.space(8),
    answerKeys(state, 2, 40, fontSize.title),
  );
}

function renderMedium(state) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      lastLine(state, false),
      ui.gap(2),
      sumText(state, fontSize.hero),
      ui.space(8),
      answerKeys(state, 3, 40, 20),
    ),
    VStack(
      { spacing: 4, width: 90 },
      flame(state, 64, fontSize.title),
      ui.gap(2),
      ui.text(`${state.streak} in a row`, fontSize.caption, "semibold", { minScale: 0.8 }),
      ui.tertiary(`Best ${state.best}`),
    ),
  );
}

function renderLarge(ctx) {
  const state = ctx.state;
  const level = levelOf(state);
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16 },
      ui.hero("Streak", `${state.streak} in a row`, `Level ${level}, ${LEVELS[level - 1][0]}`),
      flame(state, 88, fontSize.number),
    ),
    ui.gap(16),
    state.last ? lastLine(state, false) : ui.secondary("Tap the right answer", fontSize.caption),
    ui.gap(4),
    sumText(state, 48),
    ui.gap(12),
    answerKeys(state, 3, 44, 20),
    ui.space(16),
    extraLarge
      ? [recent(state), ui.gap(16), levelRows(state)]
      : HStack(
          { spacing: 16, ...fullWidth },
          stat(`${state.right} of ${state.count}`, "right so far"),
          stat(`${state.best} in a row`, "best streak"),
        ),
  );
}

widget = {
  layout: 2,
  initialState: { count: 0, right: 0, streak: 0, best: 0, last: null, recent: [] },

  actions: {
    answer(ctx, args) {
      const state = ctx.state;
      const sum = current(state);
      const value = choicesShown(state, args?.keys)[args?.index];
      if (value === undefined) return;
      const right = value === sum.answer;
      state.last = { sum: `${sum.text} = ${sum.answer}`, answer: sum.answer, right };
      state.recent = [right, ...state.recent].slice(0, 10);
      state.streak = right ? state.streak + 1 : 0;
      state.best = Math.max(state.best, state.streak);
      state.count += 1;
      state.right += right ? 1 : 0;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx);
  },
};
