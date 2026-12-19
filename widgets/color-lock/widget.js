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

// Color Lock: crack a hidden code of 4 colors in 8 tries, with hint dots after each try.

const COLORS = 6; // colors the code is made of, 4 to 6
const SLOTS = 4;
const TRIES = 8;

const ui = designSystem("purple");

// Each color has its own shape, so the code reads on a tinted Home Screen or without color.
const PEGS = [
  { name: "Red", shape: "circle", color: accents.red.text },
  { name: "Orange", shape: "triangle", color: accents.orange.text },
  { name: "Green", shape: "square", color: accents.green.text },
  { name: "Teal", shape: "diamond", color: accents.teal.text },
  { name: "Blue", shape: "heart", color: accents.blue.text },
  { name: "Purple", shape: "star", color: accents.purple.text },
].slice(0, Math.min(6, Math.max(4, COLORS)));

const well = { color: palette.label, opacity: 0.06 };

// A small seeded random number generator, so a game's code stays put between redraws.
function nextRandom(state) {
  state.seed = (state.seed * 48271) % 2147483647;
  return state.seed / 2147483647;
}

// Hints for a guess: colors in the right place, and colors in the code but in another place.
function score(guess, code) {
  const right = guess.filter((color, index) => color === code[index]).length;
  const shared = PEGS.reduce((sum, _, color) => {
    const inGuess = guess.filter(value => value === color).length;
    const inCode = code.filter(value => value === color).length;
    return sum + Math.min(inGuess, inCode);
  }, 0);
  return { right, other: shared - right };
}

const names = guess => guess.map(color => PEGS[color].name).join(", ");
const tryNumber = state => Math.min(state.tries.length + 1, TRIES);

function statusLine(state) {
  if (state.done === "won") return `Cracked in ${state.tries.length}`;
  if (state.done === "lost") return "Out of tries";
  return `Try ${tryNumber(state)} of ${TRIES}`;
}

const peg = (color, size) =>
  Icon(PEGS[color].shape, {
    font: size,
    style: "fill",
    color: PEGS[color].color,
    label: PEGS[color].name,
  });

const slot = (color, size) =>
  ZStack(
    { width: Math.round(size * 1.2), height: Math.round(size * 1.2) },
    color === undefined
      ? Circle({
          stroke: { color: palette.label, opacity: 0.2 },
          lineWidth: 1.5,
          width: Math.round(size * 0.8),
          height: Math.round(size * 0.8),
        })
      : peg(color, size),
  );

const pegRow = (guess, size, spacing = 4) =>
  HStack(
    { spacing },
    Array.from({ length: SLOTS }, (_, index) => slot(guess[index], size)),
  );

// Four dots in a square: filled for the right place, a ring for another place, faint for neither.
function hintDots(result, size) {
  const dot = index => {
    if (index < result.right) return Circle({ fill: palette.label, width: size, height: size });
    if (index < result.right + result.other) {
      return Circle({ stroke: palette.label, lineWidth: 1.5, width: size - 1, height: size - 1 });
    }
    return Circle({ fill: { color: palette.label, opacity: 0.15 }, width: size, height: size });
  };
  return VStack(
    { spacing: 2, label: `${result.right} right place, ${result.other} other place` },
    HStack({ spacing: 2 }, dot(0), dot(1)),
    HStack({ spacing: 2 }, dot(2), dot(3)),
  );
}

// One try on the board: its pegs and hints. A try not taken yet is a faint empty row.
const tryRow = (taken, size, height, inWell) =>
  HStack(
    {
      spacing: 4,
      height,
      maxWidth: "infinity",
      opacity: taken ? 1 : 0.6,
      ...(inWell ? { padding: { horizontal: 8 }, background: well, clip: "capsule" } : {}),
    },
    pegRow(taken ? taken.guess : [], size, inWell ? 2 : 0),
    ui.space(0),
    hintDots(taken ?? { right: 0, other: 0 }, Math.max(4, Math.round(size / 3))),
  );

// The eight tries in two columns of four.
const board = (state, { size, height, spacing = 6, inWell = true }) =>
  HStack(
    { spacing, align: "top", ...fullWidth },
    [0, 1].map(column =>
      VStack(
        { spacing, maxWidth: "infinity" },
        [0, 1, 2, 3].map(row => tryRow(state.tries[column * 4 + row], size, height, inWell)),
      ),
    ),
  );

// The guess being built. A tap takes the last color back out.
const guessRow = (state, size, height) =>
  Button(
    { action: "back" },
    HStack(
      {
        spacing: 6,
        height,
        maxWidth: "infinity",
        padding: { horizontal: 8 },
        background: well,
        clip: "capsule",
        label: state.guess.length
          ? `Your guess: ${names(state.guess)}. Tap to remove the last color.`
          : "Your guess is empty",
      },
      pegRow(state.guess, size, 3),
    ),
  );

// The color keys, or Check once the guess is full.
function keys(state, perRow, height, size) {
  if (state.guess.length === SLOTS) {
    return ui.primaryButton("check", { icon: "lock-key-open", title: "Check", label: "Check" });
  }
  const rows = Math.ceil(PEGS.length / perRow);
  return VStack(
    { spacing: 4, ...fullWidth },
    Array.from({ length: rows }, (_, row) =>
      HStack(
        { spacing: 4, ...fullWidth },
        PEGS.slice(row * perRow, (row + 1) * perRow).map((key, offset) =>
          Button(
            { action: "add", args: { color: row * perRow + offset } },
            ZStack(
              { height, maxWidth: "infinity", background: well, cornerRadius: 10 },
              peg(row * perRow + offset, size),
            ),
          ),
        ),
      ),
    ),
  );
}

const newGame = ui.primaryButton("newGame", {
  icon: "arrow-counter-clockwise",
  title: "New game",
  label: "New game",
});

const theCode = (state, size) =>
  HStack({ spacing: 8, ...fullWidth }, ui.secondary("Code"), pegRow(state.code ?? [], size));

function tryHero(state) {
  let label = "Try";
  let value = `${tryNumber(state)} of ${TRIES}`;
  if (state.done === "won") [label, value] = ["Code cracked", `In ${state.tries.length}`];
  if (state.done === "lost") [label, value] = ["Code stays locked", "Out of tries"];
  return ui.hero(label, value);
}

const legend = () =>
  VStack(
    { align: "leading", spacing: 6, ...fullWidth },
    ui.text("Hints", fontSize.title, "semibold"),
    [
      [{ right: 1, other: 0 }, "Filled: right color, right place"],
      [{ right: 0, other: 1 }, "Ring: right color, other place"],
    ].map(([result, words]) =>
      HStack(
        { spacing: 10, ...fullWidth },
        Circle(
          result.right
            ? { fill: palette.label, width: 10, height: 10 }
            : { stroke: palette.label, lineWidth: 1.5, width: 9, height: 9 },
        ),
        ui.secondary(words),
      ),
    ),
  );

const stats = state =>
  HStack(
    { spacing: 8, ...fullWidth },
    [
      ["Played", state.played],
      ["Won", state.won],
      ["Best", state.best ? `${state.best} tries` : "None"],
    ].map(([name, value]) =>
      ui.panel(
        { spacing: 2 },
        ui.secondary(name, fontSize.caption),
        ui.text(value, fontSize.body, "bold"),
      ),
    ),
  );

function renderSmall(state) {
  if (state.done) {
    return VStack(
      { ...ui.root, align: "leading", spacing: 0 },
      ui.text(statusLine(state), fontSize.title, "bold", {
        color: state.done === "won" ? ui.accent.text : palette.label,
        minScale: 0.8,
      }),
      ui.gap(8),
      pegRow(state.code ?? [], 17),
      ui.space(8),
      ui.primaryButton("newGame", { icon: "arrow-counter-clockwise", label: "New game" }),
    );
  }
  const last = state.tries.at(-1);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 6, height: 16, ...fullWidth },
      ui.text(statusLine(state), fontSize.caption, "semibold", { minScale: 0.8 }),
      ui.space(0),
      last ? hintDots(last, 6) : null,
    ),
    ui.gap(4),
    guessRow(state, 14, 30),
    ui.space(4),
    keys(state, 3, 30, 17),
  );
}

function renderMedium(state) {
  const right = state.done
    ? [
        ui.text(state.done === "won" ? "Cracked" : "Locked", fontSize.title, "bold"),
        ui.gap(4),
        pegRow(state.code ?? [], 17),
        ui.space(8),
        newGame,
      ]
    : [guessRow(state, 14, 32), ui.space(6), keys(state, 3, 34, 17)];
  return HStack(
    { ...ui.root, spacing: 12 },
    VStack(
      { spacing: 6, ...stretch },
      ui.text(statusLine(state), fontSize.caption, "semibold", { minScale: 0.8, ...fullWidth }),
      board(state, { size: 11, height: 20, spacing: 4, inWell: false }),
      ui.space(0),
    ),
    VStack({ align: "leading", spacing: 0, width: 136, maxHeight: "infinity" }, right),
  );
}

function renderLarge(ctx, state) {
  const extraLarge = ctx.family === "extraLarge";
  const bottom = state.done
    ? [theCode(state, 20), ui.gap(8), newGame]
    : [guessRow(state, 20, 40), ui.gap(8), keys(state, 6, 40, 20)];
  return VStack(
    { ...ui.root, spacing: 0 },
    tryHero(state),
    ui.gap(10),
    board(state, { size: 20, height: 36 }),
    extraLarge ? [ui.gap(16), legend(), ui.gap(12), stats(state)] : null,
    ui.space(10),
    bottom,
  );
}

widget = {
  layout: 2,
  initialState: {
    code: null,
    guess: [],
    tries: [],
    done: null,
    seed: 1013,
    played: 0,
    won: 0,
    best: 0,
  },

  actions: {
    add(ctx, args) {
      const state = ctx.state;
      const color = args?.color;
      if (state.done || !(color >= 0 && color < PEGS.length) || state.guess.length >= SLOTS) return;
      // The code is hidden on the first color of a game, seeded by the time of that tap.
      if (!state.code) {
        state.seed = ((state.seed + ctx.now) % 2147483646) + 1;
        state.code = Array.from({ length: SLOTS }, () =>
          Math.floor(nextRandom(state) * PEGS.length),
        );
      }
      state.guess = [...state.guess, color];
    },
    back(ctx) {
      if (!ctx.state.done) ctx.state.guess = ctx.state.guess.slice(0, -1);
    },
    check(ctx) {
      const state = ctx.state;
      if (state.done || state.guess.length !== SLOTS || !state.code) return;
      const result = score(state.guess, state.code);
      state.tries = [...state.tries, { guess: state.guess, ...result }];
      state.guess = [];
      if (result.right === SLOTS) {
        state.done = "won";
        state.played += 1;
        state.won += 1;
        state.best = state.best ? Math.min(state.best, state.tries.length) : state.tries.length;
      } else if (state.tries.length >= TRIES) {
        state.done = "lost";
        state.played += 1;
      }
    },
    newGame(ctx) {
      Object.assign(ctx.state, { code: null, guess: [], tries: [], done: null });
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx, ctx.state);
  },
};
