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

// Mine Patch: open every safe tile of a small field without hitting a mine.

// Board per size: columns, rows, mines and tile size. Each size keeps its own game.
const BOARDS = {
  small: { columns: 3, rows: 3, mines: 2, tile: 34 },
  medium: { columns: 6, rows: 3, mines: 3, tile: 32 },
  large: { columns: 7, rows: 7, mines: 8, tile: 30 },
  extraLarge: { columns: 8, rows: 10, mines: 12, tile: 32 },
};
const GAP = 4;

const ui = designSystem("red");
const covered = { color: palette.label, opacity: 0.18 };
const opened = { color: palette.label, opacity: 0.05 };

// Cells are one character each: "." covered, "F" flagged, "0" to "8" open, "*" a mine, "X" the hit.
const newBoard = size => {
  const { columns, rows, mines } = BOARDS[size] ?? BOARDS.large;
  return {
    columns,
    rows,
    mines,
    cells: ".".repeat(columns * rows),
    placed: [],
    over: "",
    flag: false,
  };
};
const sizeOf = args => (BOARDS[args?.size] ? args.size : "large");
const boardOf = (ctx, size) => ctx.state.boards[size] ?? newBoard(size);

function nextRandom(state) {
  state.seed = (state.seed * 69621) % 2147483647;
  return state.seed / 2147483647;
}

function neighbours(board, index) {
  const x = index % board.columns;
  const y = Math.floor(index / board.columns);
  const found = [];
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      const inside = nx >= 0 && ny >= 0 && nx < board.columns && ny < board.rows;
      if ((dx || dy) && inside) found.push(ny * board.columns + nx);
    }
  }
  return found;
}

// Mines go in after the first tap: never on that tile and, where there's room, not beside it.
function placeMines(state, board, first) {
  const all = Array.from({ length: board.columns * board.rows }, (_, index) => index);
  const keepClear = new Set([first, ...neighbours(board, first)]);
  let pool = all.filter(index => !keepClear.has(index));
  if (pool.length < board.mines) pool = all.filter(index => index !== first);
  board.placed = [];
  while (board.placed.length < board.mines) {
    board.placed.push(pool.splice(Math.floor(nextRandom(state) * pool.length), 1)[0]);
  }
}

const minesNear = (board, index) =>
  neighbours(board, index).filter(other => board.placed.includes(other)).length;

// Opens a tile. One with no mines near opens its covered neighbours too.
function open(board, cells, start) {
  const queue = [start];
  while (queue.length) {
    const index = queue.pop();
    if (cells[index] !== ".") continue;
    const near = minesNear(board, index);
    cells[index] = String(near);
    if (near === 0) queue.push(...neighbours(board, index).filter(other => cells[other] === "."));
  }
}

const flagsPlaced = board => [...board.cells].filter(cell => cell === "F").length;
const minesLeft = board => Math.max(0, board.mines - flagsPlaced(board));

function tile(board, index, size, boardSize) {
  const cell = board.cells[index];
  const where = `Row ${Math.floor(index / board.columns) + 1}, column ${(index % board.columns) + 1}`;
  const glyph = size >= 34 ? fontSize.title : fontSize.body;
  const face = (fill, content, words) =>
    ZStack(
      { width: size, height: size, label: `${where}, ${words}` },
      RoundedRectangle({ radius: Math.round(size * 0.22), fill }),
      content,
    );
  if (cell === "." || cell === "F") {
    const flagged = cell === "F";
    const body = face(
      covered,
      flagged ? Icon("flag", { font: glyph, style: "fill", color: ui.accent.text }) : null,
      flagged ? "flagged" : "covered",
    );
    return board.over ? body : Button({ action: "tap", args: { index, size: boardSize } }, body);
  }
  if (cell === "X") {
    return face(
      ui.accent.fill,
      Icon("bomb", { font: glyph, style: "fill", color: palette.background }),
      "mine, hit",
    );
  }
  if (cell === "*")
    return face(opened, Icon("bomb", { font: glyph, style: "fill", color: palette.label }), "mine");
  if (cell === "0") return face(opened, null, "clear");
  return face(opened, ui.text(cell, glyph, "bold", plain), `${cell} near`);
}

const field = (board, boardSize, dim = false) => {
  const size = BOARDS[boardSize].tile;
  return VStack(
    { spacing: GAP, opacity: dim ? 0.3 : 1 },
    [...Array(board.rows).keys()].map(row =>
      HStack(
        { spacing: GAP },
        [...Array(board.columns).keys()].map(column =>
          tile(board, row * board.columns + column, size, boardSize),
        ),
      ),
    ),
  );
};

// Flag mode: filled while on, so a tap plants a flag instead of opening.
const flagButton = (board, boardSize, diameter) =>
  Button(
    { action: "flag", args: { size: boardSize }, hidden: Boolean(board.over) },
    Icon("flag", {
      label: board.flag ? "Flag mode on" : "Flag mode off",
      font: fontSize.body,
      weight: "semibold",
      style: board.flag ? "fill" : "regular",
      color: board.flag ? palette.background : palette.label,
      background: board.flag ? ui.accent.fill : null,
      border: { color: { color: palette.label, opacity: board.flag ? 0 : 0.25 }, width: 1 },
      width: diameter,
      height: diameter,
      clip: "circle",
    }),
  );

const newGameButton = (boardSize, diameter) =>
  Button(
    { action: "newGame", args: { size: boardSize } },
    Icon("arrow-counter-clockwise", {
      label: "New game",
      font: fontSize.body,
      weight: "semibold",
      color: palette.label,
      border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
      width: diameter,
      height: diameter,
      clip: "circle",
    }),
  );

function headline(board) {
  if (board.over === "won") return ["Field cleared", "Won"];
  if (board.over === "lost") return ["Mine hit", "Boom"];
  return ["Mines left", String(minesLeft(board))];
}

const stats = (ctx, board) =>
  HStack(
    { spacing: 16, ...fullWidth },
    [
      ["Played", ctx.state.played],
      ["Won", ctx.state.won],
      ["Taps", board.flag ? "Plant flags" : "Open tiles"],
    ].map(([name, value]) =>
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(name, fontSize.caption),
        ui.text(value, fontSize.body, "semibold", { contentTransition: "numericText" }),
      ),
    ),
  );

function renderSmall(board) {
  const message = board.over
    ? VStack(
        { spacing: 6, ...stretch, background: palette.background, cornerRadius: 12 },
        ui.icon(board.over === "won" ? "flag" : "bomb", fontSize.number),
        ui.text(board.over === "won" ? "Cleared" : "Mine hit", fontSize.body, "semibold"),
        Button(
          { action: "newGame", args: { size: "small" } },
          ui.text("New game", fontSize.caption, "semibold", {
            color: palette.background,
            background: palette.label,
            height: 32,
            padding: { horizontal: 14 },
            clip: "capsule",
          }),
        ),
      )
    : null;
  return VStack(
    { ...ui.root, spacing: 0 },
    ZStack({ ...stretch }, field(board, "small", Boolean(board.over)), message),
  );
}

function renderMedium(board) {
  const [label, value] = headline(board);
  return HStack(
    { ...ui.root, spacing: 16 },
    field(board, "medium"),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.secondary(board.over ? label : "Mines"),
      ui.text(value, fontSize.number, "bold", {
        color: board.over === "lost" ? ui.accent.text : palette.label,
        contentTransition: "numericText",
        minScale: 0.7,
      }),
      ui.space(8),
      HStack({ spacing: 8 }, flagButton(board, "medium", 32), newGameButton("medium", 32)),
    ),
  );
}

function renderLarge(ctx, board, boardSize) {
  const [label, value] = headline(board);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(label),
        ui.text(value, fontSize.number, "bold", {
          color: board.over === "lost" ? ui.accent.text : palette.label,
          contentTransition: "numericText",
        }),
      ),
      flagButton(board, boardSize, 40),
      newGameButton(boardSize, 40),
    ),
    ui.space(12),
    boardSize === "extraLarge" ? [stats(ctx, board), ui.space(16)] : null,
    field(board, boardSize),
  );
}

widget = {
  layout: 2,
  initialState: { boards: {}, played: 0, won: 0, seed: 20261218 },

  actions: {
    tap(ctx, args) {
      const state = ctx.state;
      const boardSize = sizeOf(args);
      const board = boardOf(ctx, boardSize);
      const index = Number(args?.index);
      if (board.over || !(index >= 0 && index < board.columns * board.rows)) return;
      const cells = [...board.cells];
      if (board.flag) {
        if (cells[index] === ".") cells[index] = "F";
        else if (cells[index] === "F") cells[index] = ".";
      } else if (cells[index] === ".") {
        if (!board.placed.length) {
          state.seed = ((state.seed + (ctx.now % 2147483000)) % 2147483646) + 1;
          placeMines(state, board, index);
        }
        if (board.placed.includes(index)) {
          for (const mine of board.placed) if (cells[mine] !== "F") cells[mine] = "*";
          cells[index] = "X";
          board.over = "lost";
          state.played += 1;
        } else {
          open(board, cells, index);
          const stillCovered = cells.filter(cell => cell === "." || cell === "F").length;
          if (stillCovered === board.mines) {
            for (const mine of board.placed) cells[mine] = "F";
            board.over = "won";
            state.played += 1;
            state.won += 1;
          }
        }
      }
      board.cells = cells.join("");
      state.boards = { ...state.boards, [boardSize]: board };
    },
    flag(ctx, args) {
      const boardSize = sizeOf(args);
      const board = boardOf(ctx, boardSize);
      if (!board.over) board.flag = !board.flag;
      ctx.state.boards = { ...ctx.state.boards, [boardSize]: board };
    },
    newGame(ctx, args) {
      const boardSize = sizeOf(args);
      ctx.state.boards = { ...ctx.state.boards, [boardSize]: newBoard(boardSize) };
    },
  },

  render(ctx) {
    const boardSize = BOARDS[ctx.family] ? ctx.family : "large";
    const board = boardOf(ctx, boardSize);
    if (boardSize === "small") return renderSmall(board);
    if (boardSize === "medium") return renderMedium(board);
    return renderLarge(ctx, board, boardSize);
  },
};
