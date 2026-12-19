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

// Pocket Noughts: noughts and crosses against a simple bot. You play X, the bot plays O.

const SLIP = 0.2; // how often the bot plays a random cell instead of its best one, 0 to 1
const GAMES_KEPT = 30;

const ui = designSystem("blue");

const ROWS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
const RESULTS = {
  win: { text: "You win", icon: "check", done: false },
  loss: { text: "Bot wins", icon: "x", done: true },
  draw: { text: "Draw", icon: "minus", done: true },
};
const emptyBoard = () => Array(9).fill("");

const winningRow = board =>
  ROWS.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]) ?? null;
const freeCells = board => board.flatMap((mark, index) => (mark ? [] : [index]));

// A small seeded random number, kept in state so games play out the same way each time.
function nextRandom(state) {
  state.seed = (state.seed * 48271) % 2147483647;
  return state.seed / 2147483647;
}

// The bot wins if it can, blocks if it must, takes the centre, else any free cell. Now and
// then it slips and plays at random.
function botMove(state) {
  const free = freeCells(state.board);
  if (free.length === 0) return;
  const completes = mark =>
    free.find(index => {
      const trial = [...state.board];
      trial[index] = mark;
      return winningRow(trial);
    });
  let choice;
  if (nextRandom(state) >= SLIP) {
    choice = completes("O") ?? completes("X") ?? (state.board[4] ? undefined : 4);
  }
  if (choice === undefined) choice = free[Math.floor(nextRandom(state) * free.length)];
  state.board[choice] = "O";
}

// Ends the game when someone has three in a row or the board is full.
function settle(ctx) {
  const state = ctx.state;
  const row = winningRow(state.board);
  const result = row
    ? state.board[row[0]] === "X"
      ? "win"
      : "loss"
    : freeCells(state.board).length === 0
      ? "draw"
      : "";
  if (result) {
    state.result = result;
    state.tally[result] += 1;
    state.games = [result, ...state.games].slice(0, GAMES_KEPT);
  }
  return result;
}

const statusText = state => (state.result ? RESULTS[state.result].text : "Your move");
const statusColor = state => (state.result === "win" ? ui.accent.text : palette.label);
const played = state => state.tally.win + state.tally.loss + state.tally.draw;
const score = state => `You ${state.tally.win}, Bot ${state.tally.loss}`;

// One cell: a quiet tile with X in the label colour or O in the accent.
// The winning row fills with the accent.
function cell(state, index, size) {
  const mark = state.board[index];
  const row = state.result ? winningRow(state.board) : null;
  const lit = Boolean(row?.includes(index));
  const markSize = Math.round(size * 0.44);
  const lineWidth = Math.max(3, Math.round(size * 0.08));
  const ink = lit ? palette.background : mark === "X" ? palette.label : ui.accent.text;
  const name = `Row ${Math.floor(index / 3) + 1}, column ${(index % 3) + 1}, ${
    mark === "X" ? "cross" : mark === "O" ? "nought" : "empty"
  }`;
  const face = ZStack(
    { width: size, height: size, label: name },
    RoundedRectangle({
      radius: Math.round(size * 0.24),
      fill: lit ? ui.accent.fill : { color: palette.label, opacity: 0.06 },
      accentable: lit,
    }),
    mark === "X"
      ? Path({
          d: [
            ["M", 0, 0],
            ["L", 1, 1],
            ["M", 1, 0],
            ["L", 0, 1],
          ],
          stroke: ink,
          lineWidth,
          lineCap: "round",
          width: markSize,
          height: markSize,
        })
      : mark === "O"
        ? Circle({ stroke: ink, lineWidth, width: markSize, height: markSize })
        : null,
  );
  return mark || state.result ? face : Button({ action: "move", args: { index } }, face);
}

function boardView(state, size) {
  const gap = Math.max(4, Math.round(size * 0.04));
  const cellSize = Math.floor((size - 2 * gap) / 3);
  return VStack(
    { spacing: gap, width: size, height: size },
    [0, 1, 2].map(row =>
      HStack(
        { spacing: gap },
        [0, 1, 2].map(column => cell(state, row * 3 + column, cellSize)),
      ),
    ),
  );
}

const status = (state, label = "Noughts and crosses") =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    ui.text(statusText(state), fontSize.number, "bold", {
      color: statusColor(state),
      accentable: true,
      minScale: 0.8,
    }),
  );

const count = (label, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    ui.text(value, fontSize.number, "bold", { contentTransition: "numericText", ...plain }),
  );

const tally = (state, stacked) => {
  const counts = [
    count("You", state.tally.win),
    count("Bot", state.tally.loss),
    count("Draw", state.tally.draw),
  ];
  return stacked
    ? VStack(
        { align: "leading", spacing: 0, ...stretch },
        counts[0],
        ui.space(8),
        counts[1],
        ui.space(8),
        counts[2],
      )
    : HStack({ spacing: 8, ...fullWidth }, counts);
};

const newGame = withTitle =>
  ui.primaryButton("newGame", {
    icon: "arrow-counter-clockwise",
    title: withTitle ? "New game" : undefined,
    label: "New game",
  });

// The last games as round marks, newest first. Before the first game, the rules.
const history = (state, limit) =>
  VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text(
      state.games.length ? "Last games" : "How to play",
      fontSize.title,
      "semibold",
      fullWidth,
    ),
    state.games.length
      ? HStack(
          { spacing: 8, ...fullWidth },
          state.games.slice(0, limit).map(result => {
            const { icon, text, done } = RESULTS[result];
            return ui.badge(icon, text, { done });
          }),
        )
      : ui.secondary("Get 3 in a row. You start game 1, then you take turns.", fontSize.body, {
          lineLimit: 2,
          ...fullWidth,
        }),
  );

// Small: the board fills the widget; when a game ends, the result takes its place.
function renderSmall(ctx) {
  const state = ctx.state;
  if (!state.result) {
    return VStack({ ...ui.root, padding: 0, spacing: 0 }, boardView(state, ctx.height - 36));
  }
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(`Game ${played(state)}`),
    ui.text(statusText(state), 20, "bold", { color: statusColor(state), accentable: true }),
    ui.secondary(score(state), fontSize.body, { minScale: 0.85 }),
    ui.space(8),
    newGame(true),
  );
}

function renderMedium(ctx) {
  const state = ctx.state;
  return HStack(
    { ...ui.root, spacing: 16 },
    boardView(state, ctx.height - 40),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      status(state, "Pocket Noughts"),
      ui.secondary(score(state), fontSize.body, { minScale: 0.85 }),
      ui.space(8),
      newGame(true),
    ),
  );
}

function renderLarge(ctx) {
  const state = ctx.state;
  const room = ctx.height - 40;
  if (ctx.family === "extraLarge") {
    const size = Math.min(ctx.width - 40, room - 60 - 16 - 56 - 16 - 64 - 16 - 40 - 16);
    return VStack(
      { ...ui.root, spacing: 0 },
      status(state),
      ui.gap(16),
      boardView(state, size),
      ui.gap(16),
      tally(state, false),
      ui.gap(16),
      history(state, 8),
      ui.space(16),
      newGame(true),
    );
  }
  const size = room - 60 - 16 - 16 - 40;
  return VStack(
    { ...ui.root, spacing: 0 },
    status(state),
    ui.gap(16),
    HStack({ spacing: 16, height: size, ...fullWidth }, boardView(state, size), tally(state, true)),
    ui.space(16),
    newGame(true),
  );
}

widget = {
  layout: 2,
  initialState: {
    board: emptyBoard(),
    result: "",
    tally: { win: 0, loss: 0, draw: 0 },
    games: [],
    started: 0,
    seed: 7,
  },

  actions: {
    move(ctx, args) {
      const state = ctx.state;
      const index = args?.index;
      if (state.result || !Number.isInteger(index) || index < 0 || index > 8 || state.board[index])
        return;
      state.board[index] = "X";
      if (!settle(ctx)) {
        botMove(state);
        settle(ctx);
      }
    },
    // The bot opens every second game.
    newGame(ctx) {
      const state = ctx.state;
      state.board = emptyBoard();
      state.result = "";
      state.started += 1;
      if (state.started % 2 === 1) botMove(state);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },
};
