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

// Doubling Grid: slide the tiles of a 4 by 4 board. Two equal numbers that meet become one tile
// of their sum. The game ends when no slide moves anything.

const ui = designSystem("purple");
const SIZE = 4;
const STEPS = Array.from({ length: SIZE }, (_, index) => index);
const DIRECTIONS = [
  ["up", "arrow-up"],
  ["left", "arrow-left"],
  ["right", "arrow-right"],
  ["down", "arrow-down"],
];
const FIRST_BOARD = [0, 0, 2, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0];
const outlined = { color: { color: palette.label, opacity: 0.25 }, width: 1 };

// The cells of one line, starting from the edge the tiles slide toward.
function lineCells(direction, line) {
  return STEPS.map(step => {
    if (direction === "left") return line * SIZE + step;
    if (direction === "right") return line * SIZE + (SIZE - 1 - step);
    if (direction === "up") return step * SIZE + line;
    return (SIZE - 1 - step) * SIZE + line;
  });
}

// Slides every line: tiles move to the edge and equal neighbours merge once.
function slide(board, direction) {
  const next = [...board];
  let gained = 0;
  for (let line = 0; line < SIZE; line += 1) {
    const cells = lineCells(direction, line);
    const values = cells.map(cell => board[cell]).filter(Boolean);
    const merged = [];
    while (values.length > 0) {
      const value = values.shift();
      if (values[0] === value) {
        values.shift();
        merged.push(value * 2);
        gained += value * 2;
      } else {
        merged.push(value);
      }
    }
    cells.forEach((cell, step) => (next[cell] = merged[step] ?? 0));
  }
  return { board: next, gained, moved: next.some((value, cell) => value !== board[cell]) };
}

const isStuck = board =>
  !board.includes(0) && DIRECTIONS.every(([direction]) => !slide(board, direction).moved);

// A small seeded random number, kept in state so a game plays the same on every redraw.
function random(state) {
  state.seed = (state.seed * 16807) % 2147483647;
  return state.seed / 2147483647;
}

function addTile(state) {
  const free = state.board.flatMap((value, cell) => (value ? [] : [cell]));
  if (free.length === 0) return;
  const cell = free[Math.floor(random(state) * free.length)];
  state.board[cell] = random(state) < 0.1 ? 4 : 2;
}

function move(ctx, direction) {
  const state = ctx.state;
  if (state.over) return;
  const result = slide(state.board, direction);
  if (!result.moved) return;
  state.board = result.board;
  state.score += result.gained;
  state.best = Math.max(state.best, state.score);
  state.moves += 1;
  addTile(state);
  state.over = isStuck(state.board);
}

const count = (ctx, value) => value.toLocaleString(ctx.locale);
const topTile = board => Math.max(...board);

// One tile: the accent grows stronger as the number doubles. Empty cells are the panel colour.
function tile(value, cell, side, top, faded) {
  const strength = 0.3 + 0.35 * Math.min(1, (Math.log2(value || 2) - 1) / 10);
  const font = side >= 64 ? 28 : side >= 44 ? 20 : side >= 30 ? 15 : 12;
  return ZStack(
    {
      width: side,
      height: side,
      label: `Row ${Math.floor(cell / SIZE) + 1}, column ${(cell % SIZE) + 1}, ${value || "empty"}`,
    },
    RoundedRectangle({
      radius: Math.round(side * 0.2),
      fill: value ? { color: ui.accent.fill, opacity: strength } : palette.background,
      accentable: Boolean(value),
    }),
    value && !faded
      ? ui.text(value, font, value === top ? "bold" : "medium", {
          opacity: value === top ? 1 : 0.7,
          minScale: 0.5,
          contentTransition: "numericText",
        })
      : null,
  );
}

function grid(state, side) {
  const gap = Math.max(3, Math.round(side * 0.03));
  const cellSide = (side - (SIZE + 1) * gap) / SIZE;
  const top = topTile(state.board);
  const rows = STEPS.map(row =>
    HStack(
      { spacing: gap },
      STEPS.map(column => {
        const cell = row * SIZE + column;
        return tile(state.board[cell], cell, cellSide, top, state.over);
      }),
    ),
  );
  return ZStack(
    { width: side, height: side, opacity: state.over ? 0.3 : 1 },
    RoundedRectangle({
      radius: Math.round(cellSide * 0.2) + gap,
      fill: { color: palette.label, opacity: 0.08 },
    }),
    VStack({ spacing: gap }, rows),
  );
}

// Game over: the board fades and a note with the score and New game sits on it.
function boardView(ctx, side) {
  const state = ctx.state;
  const big = side >= 200;
  const note = !state.over
    ? null
    : side < 100
      ? ui.text("Game over", fontSize.caption, "semibold")
      : VStack(
          { spacing: big ? 8 : 4, padding: { horizontal: 12 } },
          ui.text(
            big ? "No moves left" : "Game over",
            big ? fontSize.title : fontSize.body,
            "semibold",
          ),
          ui.secondary(`Score ${count(ctx, state.score)}`, big ? fontSize.body : fontSize.caption),
          big
            ? ui.primaryButton("newGame", {
                icon: "arrow-counter-clockwise",
                title: "New game",
                label: "New game",
              })
            : null,
        );
  return ZStack({ width: side, height: side }, grid(state, side), note);
}

const arrow = ([direction, icon], props) =>
  Button(
    { action: direction },
    Icon(icon, {
      label: `Slide ${direction}`,
      font: fontSize.title,
      weight: "semibold",
      color: palette.label,
      border: outlined,
      clip: "capsule",
      ...props,
    }),
  );

const newGameButton = () =>
  ui.iconButton("newGame", { icon: "arrow-counter-clockwise", label: "New game" });
const findDirection = name => DIRECTIONS.find(([direction]) => direction === name);

const pad = (height, hidden) =>
  HStack(
    { spacing: 8, ...fullWidth, hidden },
    DIRECTIONS.map(entry => arrow(entry, { maxWidth: "infinity", height })),
  );

const stat = (label, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label, fontSize.caption),
    ui.text(value, fontSize.body, "semibold", { contentTransition: "numericText" }),
  );

function head(ctx) {
  const state = ctx.state;
  return HStack(
    { spacing: 12, align: "top", ...fullWidth },
    ui.hero("Score", count(ctx, state.score)),
    VStack(
      { align: "trailing", spacing: 2 },
      ui.secondary("Best"),
      ui.text(count(ctx, state.best), fontSize.title, "semibold", {
        contentTransition: "numericText",
      }),
    ),
    newGameButton(),
  );
}

// Small: the board with up and down beside it, left, right and New game under it.
function renderSmall(ctx) {
  const hidden = ctx.state.over;
  return VStack(
    { ...ui.root, align: "leading", spacing: 8 },
    HStack(
      { spacing: 8, align: "top" },
      boardView(ctx, 82),
      VStack(
        { spacing: 8, hidden },
        arrow(findDirection("up"), { width: 32, height: 37 }),
        arrow(findDirection("down"), { width: 32, height: 37 }),
      ),
    ),
    HStack(
      { spacing: 8 },
      arrow(findDirection("left"), { width: 37, height: 32, hidden }),
      arrow(findDirection("right"), { width: 37, height: 32, hidden }),
      Button(
        { action: "newGame" },
        Icon("arrow-counter-clockwise", {
          label: "New game",
          font: fontSize.body,
          weight: "semibold",
          color: palette.label,
          width: 32,
          height: 32,
          border: outlined,
          clip: "circle",
        }),
      ),
    ),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    boardView(ctx, 122),
    VStack(
      { spacing: 0, ...stretch },
      HStack(
        { spacing: 8, align: "top", ...fullWidth },
        ui.hero("Score", count(ctx, ctx.state.score)),
        newGameButton(),
      ),
      ui.space(8),
      pad(36, ctx.state.over),
    ),
  );
}

function renderLarge(ctx) {
  const state = ctx.state;
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    head(ctx),
    ui.space(12),
    extraLarge
      ? [
          HStack(
            { spacing: 16, ...fullWidth },
            stat("Top tile", count(ctx, topTile(state.board))),
            stat("Moves", count(ctx, state.moves)),
            stat("Games", count(ctx, state.games)),
          ),
          ui.space(16),
        ]
      : null,
    boardView(ctx, extraLarge ? 300 : 200),
    ui.space(12),
    pad(40, state.over),
  );
}

widget = {
  layout: 2,
  initialState: {
    board: FIRST_BOARD,
    score: 0,
    best: 0,
    moves: 0,
    games: 1,
    over: false,
    seed: 20261218,
  },

  actions: {
    up: ctx => move(ctx, "up"),
    down: ctx => move(ctx, "down"),
    left: ctx => move(ctx, "left"),
    right: ctx => move(ctx, "right"),
    newGame(ctx) {
      const state = ctx.state;
      state.board = Array(SIZE * SIZE).fill(0);
      addTile(state);
      addTile(state);
      state.score = 0;
      state.moves = 0;
      state.over = false;
      state.games += 1;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },
};
