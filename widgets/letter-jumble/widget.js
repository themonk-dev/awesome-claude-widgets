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

// Letter Jumble: Claude picks a themed word and mixes up its letters; tap them in order.

const DAILY_ASKS = 30; // words asked of Claude a day at most
const LENGTHS = [7, 5, 5, 6, 6, 7, 7]; // letters per word by weekday, Sunday first
const SYSTEM = [
  "You pick words for a letter jumble game in a phone widget.",
  "Pick one common English word most adults know, on a theme such as animals, food, places, sport, music, nature, home or science.",
  "Family friendly. No names of people, brands or anything private.",
  "Reply with exactly three lines and nothing else:",
  "THEME: the theme in one or two words",
  "WORD: the word in capitals, letters A to Z only",
  "CLUE: a hint of at most seven words that does not use the word",
].join("\n");
// Built-in words for the first game and whenever Claude can't answer.
const STARTERS = [
  { theme: "Space", word: "PLANET", clue: "It travels round a star" },
  { theme: "Fruit", word: "MANGO", clue: "Sweet orange flesh round a big stone" },
  { theme: "Weather", word: "THUNDER", clue: "The rumble after lightning" },
  { theme: "Kitchen", word: "KETTLE", clue: "It boils water for tea" },
  { theme: "Music", word: "PIANO", clue: "Black and white keys" },
  { theme: "Ocean", word: "DOLPHIN", clue: "A clever sea mammal that clicks" },
];

const ui = designSystem("orange");
const well = { color: palette.label, opacity: 0.06 };

// Today's date and weekday in the widget's time zone.
function calendarDay(ctx) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(ctx.now);
  const part = type => parts.find(item => item.type === type).value;
  return {
    key: `${part("year")}-${part("month")}-${part("day")}`,
    weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(part("weekday")),
  };
}

// A shuffle seeded by the word and the round, that never leaves the word as it was.
function shuffle(word, round) {
  let seed = [...word].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, round + 17);
  const random = () => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    return seed / 4294967296;
  };
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const letters = [...word];
    for (let index = letters.length - 1; index > 0; index -= 1) {
      const other = Math.floor(random() * (index + 1));
      [letters[index], letters[other]] = [letters[other], letters[index]];
    }
    if (letters.join("") !== word) return letters;
  }
  return [...word].reverse();
}

const startGame = (state, entry) =>
  Object.assign(state, {
    ...entry,
    tiles: shuffle(entry.word, state.round),
    picked: [],
    hints: 0,
    wrong: false,
    solved: false,
  });

const spelled = state => state.picked.map(index => state.tiles[index]).join("");

// Tiles that spell the first `count` letters of the word: what Clear keeps and Hint places.
function leadingTiles(state, count) {
  const used = [];
  for (const letter of state.word.slice(0, count)) {
    const index = state.tiles.findIndex((tile, at) => tile === letter && !used.includes(at));
    if (index >= 0) used.push(index);
  }
  return used;
}

// Once every slot is full: solved, or marked wrong until Clear.
function settle(state) {
  if (state.picked.length < state.word.length) return;
  if (spelled(state) !== state.word) {
    state.wrong = true;
    return;
  }
  state.solved = true;
  state.solvedToday += 1;
  state.recent = [
    { word: state.word, theme: state.theme, hints: state.hints },
    ...state.recent,
  ].slice(0, 8);
}

// Counts start again each day.
function rollDay(ctx) {
  const { key } = calendarDay(ctx);
  if (ctx.state.day !== key) Object.assign(ctx.state, { day: key, asked: 0, solvedToday: 0 });
  return ctx.state;
}

// Claude's three lines, or null when one is missing or the word doesn't fit.
function readWord(text, length) {
  const theme = /THEME:\s*(.+)/i.exec(text)?.[1]?.trim();
  const word = /WORD:\s*([A-Za-z]+)/i.exec(text)?.[1]?.toUpperCase();
  const clue = /CLUE:\s*(.+)/i.exec(text)?.[1]?.trim();
  if (!theme || !word || !clue) return null;
  if (word.length < 4 || word.length > 8 || Math.abs(word.length - length) > 1) return null;
  if (clue.toUpperCase().includes(word)) return null;
  return { theme: theme.slice(0, 16), word, clue: clue.slice(0, 80) };
}

async function nextWord(ctx) {
  const state = rollDay(ctx);
  const length = LENGTHS[calendarDay(ctx).weekday] ?? 6;
  let entry = null;
  state.round += 1;
  if (state.asked < DAILY_ASKS) {
    state.asked += 1;
    const avoid = state.recent.length
      ? ` Not one of: ${state.recent.map(item => item.word).join(", ")}.`
      : "";
    try {
      const reply = await claude.ask(`Pick a new word of exactly ${length} letters.${avoid}`, {
        system: SYSTEM,
        maxTokens: 80,
      });
      entry = readWord(String(reply), length);
    } catch {
      entry = null; // no network or no asks left: a built-in word instead
    }
  }
  if (!entry) {
    entry = STARTERS[state.starter % STARTERS.length];
    state.starter += 1;
  }
  startGame(state, entry);
}

function statusText(state) {
  if (state.solved) {
    if (!state.hints) return "Solved, no hints";
    return `Solved with ${state.hints} ${state.hints === 1 ? "hint" : "hints"}`;
  }
  if (state.wrong) return "Not quite. Clear and try again";
  if (state.picked.length) return `${state.picked.length} of ${state.word.length} letters`;
  return "Tap the letters in order";
}

// A letter tile: a button that hides once used.
const tile = (state, index, width, height, size) =>
  Button(
    { action: "tap", args: { index }, hidden: state.solved || state.picked.includes(index) },
    ui.text(state.tiles[index], size, "bold", {
      width,
      height,
      textAlign: "center",
      background: well,
      cornerRadius: 10,
      label: `Letter ${state.tiles[index]}`,
    }),
  );

function rack(state, room, height, size) {
  const count = state.tiles.length;
  const width = Math.min(height + 4, Math.floor((room - 8 - (count - 1) * 6) / count));
  return HStack(
    { spacing: 6 },
    state.tiles.map((_, index) => tile(state, index, width, height, size)),
  );
}

// The answer so far: a slot per letter with a line under it. Hinted letters show in the accent.
function slots(state, size, room) {
  const count = state.word.length;
  const width = Math.min(Math.round(size * 1.05), Math.floor((room - (count - 1) * 6) / count));
  return HStack(
    { spacing: 6, label: `Answer so far: ${spelled(state) || "empty"}` },
    [...state.word].map((_, index) => {
      const letter = state.picked[index] === undefined ? "" : state.tiles[state.picked[index]];
      return VStack(
        { spacing: 2, width },
        ui.text(letter || " ", size, "bold", {
          color: index < state.hints || state.solved ? ui.accent.text : palette.label,
          opacity: state.wrong ? 0.55 : 1,
          height: size + 2,
          minScale: 0.7,
          textAlign: "center",
        }),
        Capsule({
          width,
          height: 3,
          fill: letter ? ui.accent.fill : { color: palette.label, opacity: 0.2 },
        }),
      );
    }),
  );
}

const tools = state =>
  state.solved
    ? ui.primaryButton("next", { icon: "arrow-right", title: "Next word", label: "Next word" })
    : HStack(
        { spacing: 8 },
        ui.quietButton("clear", { icon: "backspace", title: "Clear" }),
        ui.quietButton("hint", { icon: "lightbulb", title: "Hint" }),
        ui.space(0),
      );

const topLine = state =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.chip(state.theme),
    ui.space(8),
    ui.secondary(
      state.solvedToday ? `${state.solvedToday} solved today` : `${state.word.length} letters`,
      fontSize.body,
      { fixedSize: true },
    ),
  );

const game = (state, room) => [
  topLine(state),
  ui.gap(10),
  ui.text(state.clue, fontSize.title, "semibold", { lineLimit: 2, minScale: 0.8, ...fullWidth }),
  ui.space(10),
  VStack(
    { spacing: 8, padding: 10, background: well, cornerRadius: 12, maxWidth: "infinity" },
    slots(state, fontSize.hero, room - 24),
    ui.text(statusText(state), fontSize.body, state.solved ? "semibold" : "regular", {
      color: state.solved ? ui.accent.text : palette.secondaryLabel,
      textAlign: "center",
    }),
  ),
  ui.space(10),
  rack(state, room, 44, 24),
  ui.gap(10),
  tools(state),
];

const HOW_TO = [
  "Read the theme and the clue",
  "Tap the letters in order",
  "Stuck? Hint places the next one",
];

// Words solved, or how to play before the first one.
function solvedList(state, room) {
  const rowHeight = 40;
  if (!state.recent.length) {
    return [
      ui.header("How it works", { icon: "question" }),
      HOW_TO.map((line, index) => ui.row(line, { lead: ui.letter(index + 1), height: rowHeight })),
    ];
  }
  const shown = state.recent.slice(0, ui.rowsThatFit(room - 20, rowHeight, state.recent.length));
  return [
    ui.header("Solved words", { icon: "check-circle" }),
    shown.map(item =>
      ui.row(item.word, {
        lead: ui.letter(item.word[0]),
        detail: item.theme,
        value: item.hints ? `${item.hints} ${item.hints === 1 ? "hint" : "hints"}` : "no hints",
        height: rowHeight,
      }),
    ),
  ];
}

function renderSmall(state) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(state.theme, fontSize.body, "semibold", { color: ui.accent.text, minScale: 0.8 }),
        ui.secondary(`${state.word.length} letters`, fontSize.caption),
      ),
      state.solved
        ? ui.iconButton("next", { icon: "arrow-right", label: "Next word" })
        : ui.iconButton("hint", { icon: "lightbulb", label: "Hint" }),
    ),
    ui.space(8),
    ui.text(state.solved ? state.word : state.tiles.join(""), fontSize.number, "bold", {
      color: state.solved ? ui.accent.text : palette.label,
      minScale: 0.6,
      ...fullWidth,
    }),
    ui.gap(4),
    ui.secondary(
      state.solved
        ? "Solved"
        : [...state.word]
            .map((_, index) =>
              state.picked[index] === undefined ? "_" : state.tiles[state.picked[index]],
            )
            .join(" "),
      fontSize.body,
      { minScale: 0.7, ...fullWidth },
    ),
  );
}

function renderMedium(state, room) {
  let note = state.clue;
  if (state.wrong) note = "Not quite";
  if (state.solved) note = statusText(state);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.text(state.theme, fontSize.body, "semibold", { color: ui.accent.text, fixedSize: true }),
      ui.secondary(note, fontSize.body, { minScale: 0.8, ...fullWidth }),
    ),
    ui.space(6),
    HStack(
      { spacing: 8, height: 44, ...fullWidth },
      HStack(
        {
          height: 44,
          padding: { horizontal: 10 },
          background: well,
          cornerRadius: 12,
          maxWidth: "infinity",
        },
        slots(state, fontSize.number, room - 108),
      ),
      state.solved
        ? null
        : [
            ui.iconButton("clear", {
              icon: "backspace",
              label: "Clear",
              enabled: state.picked.length > state.hints,
            }),
            ui.iconButton("hint", { icon: "lightbulb", label: "Hint" }),
          ],
    ),
    ui.space(6),
    state.solved
      ? ui.primaryButton("next", { icon: "arrow-right", title: "Next word", label: "Next word" })
      : rack(state, room, 40, 20),
  );
}

const first = STARTERS[0];

widget = {
  layout: 2,
  initialState: {
    ...first,
    tiles: shuffle(first.word, 0),
    picked: [],
    hints: 0,
    wrong: false,
    solved: false,
    round: 0,
    starter: 1,
    day: "",
    asked: 0,
    solvedToday: 0,
    recent: [],
  },

  actions: {
    tap(ctx, args) {
      const state = rollDay(ctx);
      const index = args?.index;
      if (state.solved || !(index >= 0 && index < state.tiles.length)) return;
      if (state.picked.includes(index) || state.picked.length >= state.word.length) return;
      state.picked = [...state.picked, index];
      settle(state);
    },
    clear(ctx) {
      const state = rollDay(ctx);
      if (state.solved) return;
      state.picked = leadingTiles(state, state.hints);
      state.wrong = false;
    },
    // The last hint gives the whole word, so small, which only has Hint, can always finish.
    hint(ctx) {
      const state = rollDay(ctx);
      if (state.solved) return;
      state.hints = Math.min(state.word.length, state.hints + 1);
      state.picked = leadingTiles(state, state.hints);
      state.wrong = false;
      settle(state);
    },
    async next(ctx) {
      await nextWord(ctx);
    },
  },

  render(ctx) {
    const state = ctx.state;
    const room = (ctx.width ?? 342) - 40;
    if (ctx.family === "small") return renderSmall(state);
    if (ctx.family === "medium") return renderMedium(state, room);
    if (ctx.family === "extraLarge") {
      return VStack(
        { ...ui.root, spacing: 0 },
        VStack({ spacing: 0, height: 310 }, game(state, room)),
        ui.gap(16),
        solvedList(state, ctx.height - 40 - 326),
        ui.space(0),
      );
    }
    return VStack({ ...ui.root, spacing: 0 }, game(state, room));
  },
};
