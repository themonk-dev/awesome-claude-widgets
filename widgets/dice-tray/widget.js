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

// Dice Tray: roll 1 to 5 dice with a tap and see the total.

const START_DICE = 2; // how many dice the tray starts with, 1 to 5
const MOST_DICE = 5;
const HISTORY = 20; // totals kept for the last rolls chart
const DAY = 86400000;

const ui = designSystem("orange");

// Where the pips sit on a 3 by 3 grid, for faces 1 to 6.
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

const todayKey = ctx => new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });
const sum = values => values.reduce((total, value) => total + value, 0);
const diceWord = count => `${count} ${count === 1 ? "die" : "dice"}`;

// The chance of each total for `count` dice, from count to 6 × count.
function oddsFor(count) {
  let chances = [1];
  for (let rolled = 0; rolled < count; rolled++) {
    const next = Array(chances.length + 6).fill(0);
    chances.forEach((chance, total) => {
      for (let face = 1; face <= 6; face++) next[total + face] += chance / 6;
    });
    chances = next;
  }
  return chances.slice(count);
}

const mostLikely = count => {
  const odds = oddsFor(count);
  const top = Math.max(...odds);
  return odds
    .map((chance, index) => (Math.abs(chance - top) < 1e-9 ? index + count : null))
    .filter(Boolean)
    .join(" or ");
};

// Milliseconds to the next midnight in the widget's time zone.
function untilMidnight(ctx) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(ctx.now)
      .map(part => [part.type, Number(part.value)]),
  );
  return DAY - ((parts.hour * 60 + parts.minute) * 60 + parts.second) * 1000 - (ctx.now % 1000);
}

// Parts

// One die: a rounded tile with its pips in the accent, or empty before the first roll.
function die(face, size) {
  const pip = Math.round(size * 0.16);
  const grid = Array.from({ length: 3 }, (_, row) =>
    HStack(
      { spacing: pip * 0.6 },
      Array.from({ length: 3 }, (__, column) =>
        Circle({
          fill: ui.accent.fill,
          opacity: PIPS[face].includes(row * 3 + column) ? 1 : 0,
          width: pip,
          height: pip,
        }),
      ),
    ),
  );
  return ZStack(
    { width: size, height: size, label: face ? `Die shows ${face}` : "Die not rolled" },
    RoundedRectangle({
      cornerRadius: size * 0.24,
      fill: { color: palette.label, opacity: 0.08 },
    }),
    face ? VStack({ spacing: pip * 0.6 }, grid) : null,
  );
}

const tray = (state, size, spacing) =>
  HStack(
    { spacing, height: size, ...fullWidth },
    Array.from({ length: state.count }, (_, index) => die(state.roll[index] ?? 0, size)),
  );

const totalText = state => (state.roll.length ? String(sum(state.roll)) : "–");

function rollLine(state) {
  if (!state.roll.length) return `${diceWord(state.count)} ready`;
  return state.count > 1 ? state.roll.join(" + ") : "One die";
}

const countButton = (count, chosen) =>
  Button(
    { action: "setCount", args: { count } },
    ui.text(count, fontSize.body, "semibold", {
      width: 32,
      height: 32,
      clip: "circle",
      color: count === chosen ? palette.background : palette.label,
      ...(count === chosen
        ? { background: palette.label }
        : { border: { color: { color: palette.label, opacity: 0.25 }, width: 1 } }),
      label: `${diceWord(count)}${count === chosen ? ", chosen" : ""}`,
    }),
  );

const controls = state =>
  HStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 6 },
      Array.from({ length: MOST_DICE }, (_, index) => countButton(index + 1, state.count)),
    ),
    ui.space(4),
    ui.primaryButton("roll", { icon: "dice-five", title: "Roll", label: "Roll the dice" }),
  );

// The chance of each total for these dice, with the last total marked.
function oddsChart(state, height) {
  const odds = oddsFor(state.count);
  const totals = odds.map((_, index) => index + state.count);
  const marked = state.roll.length ? sum(state.roll) - state.count : undefined;
  const top = Math.max(...odds);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text(`Odds for ${diceWord(state.count)}`, fontSize.title, "semibold", fullWidth),
    ui.columns(odds, {
      max: top,
      height,
      width: state.count > 3 ? 6 : 8,
      current: marked,
      labels: totals.map(() => ""),
      names: totals.map(total => `Total ${total}`),
    }),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.tertiary(state.count),
      ui.space(4),
      ui.tertiary(state.count === 1 ? "Each 1 in 6" : `Most often ${mostLikely(state.count)}`),
      ui.space(4),
      ui.tertiary(state.count * 6),
    ),
  );
}

function historyChart(ctx, height) {
  const totals = ctx.state.history.slice(-HISTORY);
  const today = ctx.state.log[todayKey(ctx)] ?? 0;
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last rolls", fontSize.title, "semibold", fullWidth),
      ui.secondary(`${today} ${today === 1 ? "roll" : "rolls"} today`, fontSize.body, plain),
    ),
    ui.columns(totals, {
      max: MOST_DICE * 6,
      height,
      width: 8,
      current: totals.length - 1,
      labels: totals.map(() => ""),
      names: totals.map((total, index) => `Roll ${index + 1}`),
    }),
  );
}

const summary = state =>
  ui.hero(`Total of ${diceWord(state.count)}`, totalText(state), rollLine(state));

function renderSmall(ctx) {
  const state = ctx.state;
  const size = Math.min(22, Math.floor((ctx.width - 40 - (state.count - 1) * 4) / state.count));
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(diceWord(state.count)),
    ui.text(totalText(state), fontSize.hero, "bold", {
      contentTransition: "numericText",
      accentable: true,
    }),
    ui.space(),
    tray(state, size, 4),
    ui.gap(6),
    ui.primaryButton("roll", { icon: "dice-five", title: "Roll", label: "Roll the dice" }),
  );
}

function renderMedium(ctx) {
  const state = ctx.state;
  const size = Math.min(40, Math.floor((ctx.width - 40 - 112 - 24) / MOST_DICE));
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      ui.hero("Total", totalText(state)),
      HStack(
        { spacing: 6 },
        Array.from({ length: state.count }, (_, index) => die(state.roll[index] ?? 0, size)),
      ),
    ),
    ui.space(8),
    controls(state),
  );
}

function renderLarge(ctx) {
  const state = ctx.state;
  const extraLarge = ctx.family === "extraLarge";
  const size = Math.min(56, Math.floor((ctx.width - 40 - 32) / MOST_DICE));
  const historyHeight = extraLarge && state.history.length ? 44 : 0;
  const room =
    ctx.height - 40 - 81 - size - 58 - 40 - 48 - (historyHeight ? historyHeight + 44 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    summary(state),
    ui.gap(16),
    tray(state, size, 8),
    ui.gap(16),
    oddsChart(state, Math.max(24, room)),
    ui.gap(16),
    historyHeight ? [historyChart(ctx, historyHeight), ui.gap(16)] : null,
    ui.space(),
    controls(state),
  );
}

widget = {
  layout: 2,
  initialState: { count: START_DICE, roll: [], history: [], log: {} },
  refreshMinutes: 720,

  // "Rolls today" starts again at midnight.
  timeline(ctx) {
    const first = ctx.now + untilMidnight(ctx) + 1000;
    return [0, 1, 2].map(day => ({ at: first + day * DAY, state: {} }));
  },

  actions: {
    roll(ctx) {
      const state = ctx.state;
      const today = todayKey(ctx);
      state.roll = Array.from({ length: state.count }, () => 1 + Math.floor(Math.random() * 6));
      state.history = [...state.history, sum(state.roll)].slice(-HISTORY);
      state.log = { [today]: (state.log[today] ?? 0) + 1 };
    },
    setCount(ctx, { count } = {}) {
      const next = Math.max(1, Math.min(MOST_DICE, Math.round(Number(count)) || 1));
      if (next === ctx.state.count) return;
      ctx.state.count = next;
      ctx.state.roll = [];
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },
};
