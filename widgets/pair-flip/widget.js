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

// Pair Flip: a memory game. Flip two tiles at a time to find the pairs; found pairs stay face
// up. Each size keeps its own game on a board that fits it.

const FACES = [
  { icon: "heart", name: "Heart" },
  { icon: "star", name: "Star" },
  { icon: "moon", name: "Moon" },
  { icon: "sun", name: "Sun" },
  { icon: "leaf", name: "Leaf" },
  { icon: "fish", name: "Fish" },
  { icon: "bell", name: "Bell" },
  { icon: "anchor", name: "Anchor" },
  { icon: "flower", name: "Flower" },
  { icon: "music-note", name: "Note" },
  { icon: "cloud", name: "Cloud" },
  { icon: "snowflake", name: "Snowflake" },
];
// Columns and rows of the board at each size.
const BOARDS = {
  small: { columns: 3, rows: 2, tile: 40, gap: 5 },
  medium: { columns: 6, rows: 2, tile: 42, gap: 6 },
  large: { columns: 4, rows: 4, tile: 44, gap: 6 },
  extraLarge: { columns: 4, rows: 5, tile: 60, gap: 6 },
};

const ui = designSystem("purple");

const boardOf = ctx => BOARDS[ctx.family] ?? BOARDS.large;
const sizeKey = ctx => (BOARDS[ctx.family] ? ctx.family : "large");
const tileCount = ctx => boardOf(ctx).columns * boardOf(ctx).rows;

// A small seeded random number source (mulberry32), so a game deals the same at every redraw.
function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), value | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

// Game number `round` on this board: pairs of faces in shuffled places.
function deal(ctx, round) {
  const { columns, rows } = boardOf(ctx);
  const pairs = (columns * rows) / 2;
  const faces = Array.from({ length: pairs }, (_, index) => (index + round * 5) % FACES.length);
  const tiles = [...faces, ...faces];
  const random = seeded(round * 7919 + columns * 31 + rows);
  for (let index = tiles.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [tiles[index], tiles[other]] = [tiles[other], tiles[index]];
  }
  return tiles;
}

const newGame = round => ({ round, open: [], found: [], moves: 0, matched: false });
const gameOf = ctx => ({ ...newGame(0), ...(ctx.state.games?.[sizeKey(ctx)] ?? {}) });
const isWon = (ctx, game) => game.found.length === tileCount(ctx);
const pairsLeft = (ctx, game) => (tileCount(ctx) - game.found.length) / 2;
const bestOf = ctx => ctx.state.best?.[sizeKey(ctx)] ?? null;

function leftText(ctx, game, short = false) {
  if (isWon(ctx, game)) return "All found";
  const left = pairsLeft(ctx, game);
  return `${left} ${left === 1 ? "pair" : "pairs"}${short ? "" : " left"}`;
}

function moveText(ctx, game) {
  if (isWon(ctx, game)) return `In ${game.moves} moves`;
  if (game.open.length === 2) return "No match";
  if (game.open.length === 1) return "One tile up";
  if (game.matched) return "Pair found";
  return game.moves ? `${game.moves} moves` : "New board";
}

// Face down a tile is a purple button. Face up it shows its icon, outlined while it waits
// for its twin, and in purple once found.
function tile(ctx, game, tiles, index) {
  const { tile: size } = boardOf(ctx);
  const isOpen = game.open.includes(index);
  const isFound = game.found.includes(index);
  const name = `Tile ${index + 1}`;
  if (!isOpen && !isFound) {
    return Button(
      { action: "flip", args: { index } },
      RoundedRectangle({
        radius: 10,
        fill: ui.accent.fill,
        width: size,
        height: size,
        accentable: true,
        label: `${name}, face down`,
      }),
    );
  }
  const face = FACES[tiles[index]];
  return Icon(face.icon, {
    font: Math.round(size * 0.46),
    style: isFound ? "fill" : "bold",
    color: isFound ? ui.accent.text : palette.label,
    width: size,
    height: size,
    background: { color: palette.label, opacity: 0.06 },
    cornerRadius: 10,
    ...(isOpen ? { border: { color: palette.label, width: 2 } } : {}),
    label: `${name}, ${face.name}${isFound ? ", found" : ""}`,
  });
}

function boardView(ctx, game) {
  const { columns, rows, gap } = boardOf(ctx);
  const tiles = deal(ctx, game.round);
  return VStack(
    { spacing: gap },
    [...Array(rows).keys()].map(row =>
      HStack(
        { spacing: gap },
        [...Array(columns).keys()].map(column => tile(ctx, game, tiles, row * columns + column)),
      ),
    ),
  );
}

const restartButton = ui.iconButton("restart", {
  icon: "arrow-counter-clockwise",
  label: "New game",
});
const playAgain = ui.primaryButton("restart", {
  icon: "arrow-counter-clockwise",
  title: "New game",
  label: "New game",
});

const stat = (label, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    ui.text(value, fontSize.number, "bold", { minScale: 0.6, contentTransition: "numericText" }),
  );

const stats = (ctx, game, Stack) =>
  Stack(
    { spacing: 12, align: "leading", ...fullWidth },
    stat("Moves", String(game.moves)),
    stat("Found", `${game.found.length / 2} of ${tileCount(ctx) / 2}`),
    stat("Best", bestOf(ctx) === null ? "-" : String(bestOf(ctx))),
  );

const title = (ctx, game) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(`Pair Flip, ${moveText(ctx, game).toLowerCase()}`),
    ui.text(leftText(ctx, game), fontSize.number, "bold", {
      color: isWon(ctx, game) ? ui.accent.text : palette.label,
      accentable: true,
      contentTransition: "numericText",
    }),
  );

function render(ctx) {
  const game = gameOf(ctx);
  const wonColor = { color: isWon(ctx, game) ? ui.accent.text : palette.label };
  if (ctx.family === "small") {
    return VStack(
      { ...ui.root, spacing: 6 },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.text(leftText(ctx, game, true), fontSize.title, "bold", {
          ...wonColor,
          minScale: 0.8,
          ...fullWidth,
        }),
        restartButton,
      ),
      ui.space(0),
      boardView(ctx, game),
    );
  }
  if (ctx.family === "medium") {
    return VStack(
      { ...ui.root, spacing: 4 },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.text(leftText(ctx, game), fontSize.title, "bold", { ...wonColor, ...plain }),
        ui.bar(game.found.length / tileCount(ctx)),
        restartButton,
      ),
      ui.space(0),
      boardView(ctx, game),
    );
  }
  if (ctx.family === "large") {
    return VStack(
      { ...ui.root, spacing: 0 },
      title(ctx, game),
      ui.gap(16),
      HStack({ spacing: 16, ...fullWidth }, boardView(ctx, game), stats(ctx, game, VStack)),
      ui.space(16),
      playAgain,
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    title(ctx, game),
    ui.gap(16),
    boardView(ctx, game),
    ui.gap(16),
    stats(ctx, game, HStack),
    ui.space(16),
    playAgain,
  );
}

widget = {
  layout: 2,
  // Each size's game and best score, keyed by size.
  initialState: { games: {}, best: {} },

  actions: {
    flip(ctx, args) {
      const game = gameOf(ctx);
      const tiles = deal(ctx, game.round);
      const index = args?.index;
      if (
        !(index >= 0 && index < tiles.length) ||
        game.found.includes(index) ||
        game.open.includes(index) ||
        isWon(ctx, game)
      ) {
        return;
      }
      // Two tiles that didn't match turn back at the next tap.
      if (game.open.length === 2) game.open = [];
      game.open = [...game.open, index];
      if (game.open.length === 2) {
        const [first, second] = game.open;
        game.moves += 1;
        game.matched = tiles[first] === tiles[second];
        if (game.matched) {
          game.found = [...game.found, first, second];
          game.open = [];
        }
      }
      const key = sizeKey(ctx);
      ctx.state.games = { ...ctx.state.games, [key]: game };
      if (isWon(ctx, game))
        ctx.state.best = {
          ...ctx.state.best,
          [key]: Math.min(bestOf(ctx) ?? Infinity, game.moves),
        };
    },
    restart(ctx) {
      ctx.state.games = { ...ctx.state.games, [sizeKey(ctx)]: newGame(gameOf(ctx).round + 1) };
    },
  },

  render,
};
