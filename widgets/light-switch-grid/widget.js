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

// Light Switch Grid: turn every light off. A tap flips that light and the ones above, below,
// left and right of it. Small keeps its own 3 by 3 game.

const SIZE = 4; // the board is SIZE by SIZE; 5 for hard mode
const SMALL_SIZE = 3;
const MIN_TAP = 32; // smallest tap area for a light

const ui = designSystem("yellow");
const DARK_TILE = { color: palette.label, opacity: 0.08 };

const gameKey = family => (family === "small" ? "small" : "big");
const game = ctx => ctx.state[gameKey(ctx.family)];
const lightsOn = board => board.filter(Boolean).length;
const movesText = count => (count === 1 ? "1 move" : `${count} moves`);

function press(board, index, size) {
  const row = Math.floor(index / size);
  const column = index % size;
  const next = board.slice();
  for (const [down, right] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const r = row + down;
    const c = column + right;
    if (r >= 0 && r < size && c >= 0 && c < size) next[r * size + c] = next[r * size + c] ? 0 : 1;
  }
  return next;
}

// A puzzle comes from pressing random lights on a dark board, so it can always be solved.
// The puzzle number seeds it, so the same number gives the same board.
function makePuzzle(number, size) {
  let seed = (number * 7919 + size) % 2147483647 || 1;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  for (;;) {
    let board = Array(size * size).fill(0);
    const presses = size + 1 + Math.floor(random() * size);
    for (let count = 0; count < presses; count += 1) {
      board = press(board, Math.floor(random() * size * size), size);
    }
    if (board.some(Boolean)) return board;
  }
}

const newGame = (number, size) => ({
  number,
  size,
  board: makePuzzle(number, size),
  moves: 0,
  done: false,
  solved: 0,
  best: 0,
});

function statusLine(current) {
  if (current.done) return `Solved in ${movesText(current.moves)}`;
  return current.moves ? `${movesText(current.moves)} so far` : `Puzzle ${current.number}`;
}

const lightsHero = current =>
  ui.hero(
    "Lights",
    current.done ? "All off" : `${lightsOn(current.board)} on`,
    statusLine(current),
  );

// One light as a tile: lit in yellow with a filled bulb, or dark with an outlined one.
function lightTile(current, index, tap, tile) {
  const on = Boolean(current.board[index]);
  const row = Math.floor(index / current.size) + 1;
  const column = (index % current.size) + 1;
  return Button(
    { action: "flip", args: { index } },
    ZStack(
      { width: tap, height: tap },
      RoundedRectangle({
        radius: tile > 40 ? 10 : 8,
        fill: on ? ui.accent.fill : DARK_TILE,
        width: tile,
        height: tile,
        accentable: on,
      }),
      Icon("lightbulb", {
        font: tile > 40 ? fontSize.number : fontSize.title,
        style: on ? "fill" : "regular",
        color: on ? "#000000" : palette.tertiaryLabel,
        label: `Light row ${row} column ${column}, ${on ? "on" : "off"}`,
      }),
    ),
  );
}

// The board in a square of `side`. Where room is short the tiles touch and each draws a little
// smaller, so every tap area stays at least MIN_TAP.
function drawBoard(current, side, gap) {
  const size = current.size;
  let spacing = gap;
  let tap = Math.floor((side - (size - 1) * gap) / size);
  let tile = tap;
  if (tap < MIN_TAP) {
    spacing = 0;
    tap = Math.max(MIN_TAP, Math.floor(side / size));
    tile = tap - 3;
  }
  return VStack(
    { spacing },
    Array.from({ length: size }, (_, row) =>
      HStack(
        { spacing },
        Array.from({ length: size }, (__, column) =>
          lightTile(current, row * size + column, tap, tile),
        ),
      ),
    ),
  );
}

const newPuzzleButton = current =>
  current.done
    ? ui.primaryButton("newPuzzle", {
        icon: "arrow-counter-clockwise",
        title: "New puzzle",
        label: "New puzzle",
      })
    : ui.quietButton("newPuzzle", { icon: "arrow-counter-clockwise", title: "New puzzle" });

const stats = current => [
  ["Solved", String(current.solved)],
  ["Best", current.best ? movesText(current.best) : "None yet"],
  ["Puzzle", String(current.number)],
];

const statPanel = ([label, value], props = {}) =>
  ui.panel(
    { spacing: 2, ...props },
    ui.secondary(label, fontSize.caption),
    ui.text(value, fontSize.body, "bold", { minScale: 0.7 }),
  );

function renderSmall(current) {
  const on = lightsOn(current.board);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 4, align: "top", ...fullWidth },
      drawBoard(current, 96, 2),
      ui.space(),
      current.done
        ? Button(
            { action: "newPuzzle" },
            Icon("arrow-counter-clockwise", {
              label: "New puzzle",
              font: fontSize.title,
              weight: "semibold",
              color: palette.background,
              background: palette.label,
              width: 32,
              height: 32,
              clip: "circle",
            }),
          )
        : ui.iconButton("newPuzzle", { icon: "arrow-counter-clockwise", label: "New puzzle" }),
    ),
    ui.space(4),
    ui.text(
      current.done
        ? `All off in ${movesText(current.moves)}`
        : `${on} ${on === 1 ? "light" : "lights"} on`,
      fontSize.body,
      "semibold",
      { minScale: 0.8, ...fullWidth },
    ),
  );
}

function renderMedium(current) {
  return HStack(
    { ...ui.root, spacing: 16 },
    drawBoard(current, 122, 2),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      lightsHero(current),
      ui.space(8),
      newPuzzleButton(current),
    ),
  );
}

function renderLarge(ctx, current) {
  const extraLarge = ctx.family === "extraLarge";
  const top = HStack(
    { spacing: 12, align: "top", ...fullWidth },
    lightsHero(current),
    newPuzzleButton(current),
  );
  if (extraLarge) {
    return VStack(
      { ...ui.root, spacing: 0 },
      top,
      ui.gap(16),
      drawBoard(current, 300, 10),
      ui.space(16),
      HStack(
        { spacing: 8, ...fullWidth },
        stats(current).map(stat => statPanel(stat)),
      ),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    top,
    ui.gap(12),
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      drawBoard(current, 200, 8),
      VStack(
        { spacing: 8, width: 96 },
        stats(current).map(stat => statPanel(stat, { height: 60 })),
      ),
    ),
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { small: newGame(1, SMALL_SIZE), big: newGame(1, SIZE) },

  actions: {
    flip(ctx, args) {
      const current = game(ctx);
      const index = Number(args?.index);
      if (current.done || !Number.isInteger(index) || index < 0 || index >= current.size ** 2)
        return;
      current.board = press(current.board, index, current.size);
      current.moves += 1;
      if (!current.board.some(Boolean)) {
        current.done = true;
        current.solved += 1;
        current.best = current.best ? Math.min(current.best, current.moves) : current.moves;
      }
    },
    newPuzzle(ctx) {
      const current = game(ctx);
      current.number += 1;
      current.board = makePuzzle(current.number, current.size);
      current.moves = 0;
      current.done = false;
    },
  },

  render(ctx) {
    const current = game(ctx);
    if (ctx.family === "small") return renderSmall(current);
    if (ctx.family === "medium") return renderMedium(current);
    return renderLarge(ctx, current);
  },
};
