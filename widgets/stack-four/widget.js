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

// Stack Four: drop discs to get four in a row against a bot. Your discs are solid, the bot's
// are rings in the accent.

const SLIP = 0.15; // how often the bot plays a random column instead of its best one (0 to 1)
const COLUMNS = 7;
const ROWS = 6;
const HISTORY = 30;

const ui = designSystem("red");
const RESULTS = {
  won: { status: "You win", icon: "check", word: "Won" },
  lost: { status: "Bot wins", icon: "x", word: "Lost" },
  draw: { status: "Draw", icon: "minus", word: "Draw" },
};
const emptyBoard = () => Array(COLUMNS * ROWS).fill("");
const columnList = Array.from({ length: COLUMNS }, (_, column) => column);

// A seeded random number from 0 to 1, kept in state so a game replays the same way.
function nextRandom(state) {
  state.seed = (state.seed * 48271) % 2147483647;
  return state.seed / 2147483647;
}

// The cell a disc dropped in a column lands in, or -1 when the column is full.
function landingCell(board, column) {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (!board[row * COLUMNS + column]) return row * COLUMNS + column;
  }
  return -1;
}

const openColumns = board => columnList.filter(column => !board[column]);

// The run of four or more through a cell, end to end, or null.
function runThrough(board, cell) {
  const player = board[cell];
  if (!player) return null;
  const row = Math.floor(cell / COLUMNS);
  const column = cell % COLUMNS;
  for (const [rowStep, columnStep] of [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ]) {
    const run = [cell];
    for (const direction of [1, -1]) {
      let r = row + rowStep * direction;
      let c = column + columnStep * direction;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLUMNS && board[r * COLUMNS + c] === player) {
        if (direction > 0) run.push(r * COLUMNS + c);
        else run.unshift(r * COLUMNS + c);
        r += rowStep * direction;
        c += columnStep * direction;
      }
    }
    if (run.length >= 4) return run;
  }
  return null;
}

function winsWith(board, column, player) {
  const trial = board.slice();
  const cell = landingCell(trial, column);
  if (cell < 0) return false;
  trial[cell] = player;
  return runThrough(trial, cell) !== null;
}

// The bot wins if it can, blocks if it must, avoids setting up your win, and likes the middle.
// Now and then it slips and plays anywhere.
function botColumn(state) {
  const open = openColumns(state.board);
  if (!open.length) return -1;
  if (nextRandom(state) < SLIP) return open[Math.floor(nextRandom(state) * open.length)];
  const winning = open.find(column => winsWith(state.board, column, "bot"));
  if (winning !== undefined) return winning;
  const blocking = open.find(column => winsWith(state.board, column, "you"));
  if (blocking !== undefined) return blocking;
  const safe = open.filter(column => {
    const trial = state.board.slice();
    trial[landingCell(trial, column)] = "bot";
    return !openColumns(trial).some(next => winsWith(trial, next, "you"));
  });
  const choices = safe.length ? safe : open;
  const score = column => 3 - Math.abs(column - 3) + nextRandom(state) * 1.5;
  return choices.map(column => [column, score(column)]).sort((a, b) => b[1] - a[1])[0][0];
}

// After a disc lands: a win, a full board, or play on.
function settle(state, cell) {
  const run = runThrough(state.board, cell);
  let outcome = "";
  if (run) outcome = state.board[cell] === "you" ? "won" : "lost";
  else if (!openColumns(state.board).length) outcome = "draw";
  if (outcome) {
    state.outcome = outcome;
    state.run = run;
    state.score[outcome] += 1;
    state.games = [outcome, ...state.games].slice(0, HISTORY);
  }
  return outcome;
}

// The picked column for small and medium, moved to the nearest open one.
function nearestOpen(board, column) {
  const order = [0, 1, -1, 2, -2, 3, -3].map(step => column + step);
  return order.find(next => next >= 0 && next < COLUMNS && !board[next]) ?? column;
}

function stepFrom(board, column, direction) {
  for (let next = column + direction; next >= 0 && next < COLUMNS; next += direction) {
    if (!board[next]) return next;
  }
  return -1;
}

const statusText = state => (state.outcome ? RESULTS[state.outcome].status : "Your move");
const scoreLine = state => `You ${state.score.won}, Bot ${state.score.lost}`;
const statusColor = state => (state.outcome === "won" ? ui.accent.text : palette.label);

function cellView(state, cell, size, picked) {
  const owner = state.board[cell];
  if (owner === "you") return Circle({ fill: palette.label, width: size, height: size });
  if (owner === "bot") {
    const lineWidth = Math.max(3, Math.round(size * 0.24));
    return Circle({
      stroke: ui.accent.fill,
      lineWidth,
      width: size - lineWidth,
      height: size - lineWidth,
      accentable: true,
    });
  }
  return Circle({
    fill:
      cell === picked
        ? { color: ui.accent.fill, opacity: 0.35 }
        : { color: palette.label, opacity: 0.08 },
    width: size,
    height: size,
  });
}

// The board, with a line through the winning run when a game ends. `pickedColumn` shows
// where the next disc lands on small and medium.
function boardView(state, size, gap, pickedColumn = -1) {
  const width = COLUMNS * size + (COLUMNS - 1) * gap;
  const height = ROWS * size + (ROWS - 1) * gap;
  const picked = state.outcome || pickedColumn < 0 ? -1 : landingCell(state.board, pickedColumn);
  const centre = cell => [
    ((cell % COLUMNS) * (size + gap) + size / 2) / width,
    (Math.floor(cell / COLUMNS) * (size + gap) + size / 2) / height,
  ];
  const run = state.outcome ? state.run : null;
  return ZStack(
    { width, height, label: `Board, ${statusText(state)}` },
    VStack(
      { spacing: gap },
      Array.from({ length: ROWS }, (_, row) =>
        HStack(
          { spacing: gap },
          columnList.map(column =>
            ZStack(
              { width: size, height: size },
              cellView(state, row * COLUMNS + column, size, picked),
            ),
          ),
        ),
      ),
    ),
    run
      ? Path({
          d: [
            ["M", ...centre(run[0])],
            ["L", ...centre(run.at(-1))],
          ],
          stroke: state.outcome === "won" ? ui.accent.fill : palette.label,
          lineWidth: Math.max(3, Math.round(size * 0.2)),
          lineCap: "round",
          width,
          height,
        })
      : null,
  );
}

// A drop button over each column, as wide as the column.
const dropRow = (state, size, gap) =>
  HStack(
    { spacing: gap },
    columnList.map(column =>
      Button(
        {
          action: "drop",
          args: { column },
          hidden: Boolean(state.outcome) || Boolean(state.board[column]),
        },
        Icon("arrow-down", {
          label: `Drop in column ${column + 1}`,
          font: fontSize.title,
          weight: "bold",
          color: palette.label,
          width: size,
          height: 32,
          border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
          clip: "capsule",
        }),
      ),
    ),
  );

// Left, drop and right for small and medium. When a game ends it turns into New game.
function picker(state) {
  if (state.outcome) {
    return ui.primaryButton("newGame", {
      icon: "arrow-counter-clockwise",
      title: "New game",
      label: "New game",
    });
  }
  const column = state.picked;
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("step", {
      icon: "caret-left",
      label: "Move left",
      enabled: stepFrom(state.board, column, -1) >= 0,
    }),
    Button(
      { action: "drop", args: { column } },
      HStack(
        { height: 40, maxWidth: "infinity", background: palette.label, clip: "capsule" },
        Icon("arrow-down", {
          font: fontSize.title,
          weight: "semibold",
          color: palette.background,
          label: `Drop in column ${column + 1}`,
        }),
      ),
    ),
    Button(
      { action: "step", args: { direction: 1 }, hidden: stepFrom(state.board, column, 1) < 0 },
      Icon("caret-right", {
        label: "Move right",
        font: fontSize.title,
        weight: "semibold",
        color: palette.label,
        width: 40,
        height: 40,
        border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
        clip: "circle",
      }),
    ),
  );
}

const statusBlock = (state, label) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label, fontSize.body, { minScale: 0.8 }),
    ui.text(statusText(state), 20, "bold", { color: statusColor(state), accentable: true }),
  );

const newGameButton = () =>
  ui.quietButton("newGame", { icon: "arrow-counter-clockwise", title: "New game" });

const scores = state =>
  HStack(
    { spacing: 8, ...fullWidth },
    [
      ["You", state.score.won],
      ["Bot", state.score.lost],
      ["Draw", state.score.draw],
    ].map(([label, count]) =>
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(label),
        ui.text(count, fontSize.hero, "bold", plain),
      ),
    ),
  );

const history = state =>
  VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text(state.games.length ? "Last games" : "How to play", fontSize.title, "semibold"),
    state.games.length
      ? HStack(
          { spacing: 8, ...fullWidth },
          state.games
            .slice(0, 8)
            .map(outcome =>
              ui.badge(RESULTS[outcome].icon, RESULTS[outcome].word, { done: outcome !== "won" }),
            ),
        )
      : ui.secondary("Line up four discs to win.", fontSize.body),
  );

function renderSmall(state) {
  if (state.outcome) {
    return VStack(
      { ...ui.root, spacing: 0 },
      statusBlock(state, "Stack Four"),
      ui.secondary(scoreLine(state), fontSize.body, { padding: { top: 4 } }),
      ui.space(8),
      picker(state),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    boardView(state, 10, 2, state.picked),
    ui.space(8),
    picker(state),
  );
}

function renderMedium(state) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    boardView(state, 17, 3, state.picked),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      statusBlock(state, "Stack Four"),
      ui.secondary(scoreLine(state), fontSize.body, { padding: { top: 6 } }),
      ui.space(8),
      picker(state),
    ),
  );
}

function renderLarge(ctx, state) {
  const extraLarge = ctx.family === "extraLarge";
  const gap = 4;
  const room = ctx.height - 40 - 44 - 12 - 32 - 6 - (extraLarge ? 200 : 0);
  const size = Math.floor(
    Math.min((ctx.width - 40 - gap * (COLUMNS - 1)) / COLUMNS, (room - gap * (ROWS - 1)) / ROWS),
  );
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, ...fullWidth },
      statusBlock(
        state,
        extraLarge ? "Stack Four" : `${scoreLine(state)}, Draw ${state.score.draw}`,
      ),
      newGameButton(),
    ),
    ui.gap(12),
    dropRow(state, size, gap),
    ui.gap(6),
    boardView(state, size, gap),
    extraLarge ? [ui.gap(16), scores(state), ui.gap(16), history(state)] : null,
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: {
    board: emptyBoard(),
    outcome: "",
    run: null,
    score: { won: 0, lost: 0, draw: 0 },
    games: [],
    played: 0,
    seed: 11,
    picked: 3,
  },

  actions: {
    drop(ctx, args) {
      const state = ctx.state;
      const column = args?.column;
      if (state.outcome || !Number.isInteger(column) || column < 0 || column >= COLUMNS) return;
      const cell = landingCell(state.board, column);
      if (cell < 0) return;
      state.board[cell] = "you";
      if (!settle(state, cell)) {
        const reply = botColumn(state);
        if (reply >= 0) {
          const botCell = landingCell(state.board, reply);
          state.board[botCell] = "bot";
          settle(state, botCell);
        }
      }
      state.picked = nearestOpen(state.board, state.picked);
    },
    // Small and medium move the picked column; the left arrow passes no direction.
    step(ctx, args) {
      const state = ctx.state;
      const next = stepFrom(state.board, state.picked, args?.direction === 1 ? 1 : -1);
      if (next >= 0) state.picked = next;
    },
    newGame(ctx) {
      const state = ctx.state;
      state.board = emptyBoard();
      state.outcome = "";
      state.run = null;
      state.played += 1;
      // The bot opens every second game.
      if (state.played % 2) state.board[landingCell(state.board, botColumn(state))] = "bot";
      state.picked = nearestOpen(state.board, 3);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx, ctx.state);
  },
};
