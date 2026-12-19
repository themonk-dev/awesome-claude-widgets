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

// Step Snake: a snake on a 10 by 10 board that moves one step per tap. Eat the dot to grow.

const WALLS = true; // true: the edge ends the game; false: the snake wraps round
const SIZE = 10;
const STEPS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };
const TURN_LEFT = { up: "left", left: "down", down: "right", right: "up" };
const TURN_RIGHT = { up: "right", right: "down", down: "left", left: "up" };
const ARROWS = ["left", "up", "down", "right"];
const NAMES = { up: "Up", down: "Down", left: "Left", right: "Right" };
const ENDINGS = { wall: "Hit the wall", tail: "Bit its tail", full: "Board full, you win" };

const ui = designSystem("green");

const freshGame = () => ({
  snake: [
    [4, 5],
    [3, 5],
    [2, 5],
  ],
  heading: "right",
  food: [7, 5],
  score: 0,
  over: "",
});

const cellIndex = ([x, y]) => y * SIZE + x;

function randomFreeCell(snake) {
  const taken = new Set(snake.map(cellIndex));
  const free = Array.from({ length: SIZE * SIZE }, (_, index) => index).filter(
    index => !taken.has(index),
  );
  if (free.length === 0) return null;
  const pick = free[Math.floor(Math.random() * free.length)];
  return [pick % SIZE, Math.floor(pick / SIZE)];
}

const statusLine = game => ENDINGS[game.over] ?? `Length ${game.snake.length}`;

// The board as one grid of dots: the head full, the body softer, the food ringed.
function board(game, side) {
  const cells = Array(SIZE * SIZE).fill(0);
  game.snake.forEach((cell, index) => {
    cells[cellIndex(cell)] = index === 0 ? 1 : 0.55;
  });
  return Dots({
    data: cells,
    columns: SIZE,
    gap: 0.18,
    shape: "rounded",
    color: ui.accent.fill,
    ...(game.food ? { today: cellIndex(game.food) } : {}),
    width: side,
    height: side,
    opacity: game.over ? 0.45 : 1,
    label: `Snake board, ${statusLine(game)}, score ${game.score}`,
  });
}

// An outlined key. The way back is hidden: the snake can't turn round on itself.
const key = (action, args, icon, label, height, hidden = false) =>
  Button(
    { action, args, hidden },
    Icon(icon, {
      label,
      font: 20,
      weight: "semibold",
      color: palette.label,
      height,
      maxWidth: "infinity",
      border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
      clip: "capsule",
    }),
  );

const newGameButton = () =>
  ui.primaryButton("newGame", {
    icon: "arrow-counter-clockwise",
    title: "New game",
    label: "New game",
  });

// Four arrows, or New game once the game is over.
function arrowPad(game, height) {
  if (game.over) return newGameButton();
  return HStack(
    { spacing: 8, ...fullWidth },
    ARROWS.map(direction =>
      key(
        "move",
        { direction },
        `arrow-${direction}`,
        NAMES[direction],
        height,
        direction === OPPOSITE[game.heading],
      ),
    ),
  );
}

// Small has room for three keys, seen from the snake's head: turn left, ahead, turn right.
function turnPad(game) {
  if (game.over) return newGameButton();
  return HStack(
    { spacing: 8, ...fullWidth },
    key("turn", { to: "left" }, "arrow-bend-up-left", "Turn left", 36),
    key("turn", { to: "ahead" }, "arrow-up", "Ahead", 36),
    key("turn", { to: "right" }, "arrow-bend-up-right", "Turn right", 36),
  );
}

const restart = game =>
  game.over
    ? null
    : ui.iconButton("newGame", { icon: "arrow-counter-clockwise", label: "New game" });

const stat = (label, value, size = fontSize.number) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    ui.text(value, size, "bold", { contentTransition: "numericText", minScale: 0.7 }),
  );

const statusText = game =>
  ui.text(statusLine(game), fontSize.title, "semibold", {
    color: game.over ? ui.accent.text : palette.label,
    ...fullWidth,
  });

function renderSmall(game) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      board(game, 74),
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        ui.tertiary("Score"),
        ui.text(game.score, fontSize.number, "bold", {
          accentable: true,
          contentTransition: "numericText",
        }),
      ),
    ),
    ui.space(8),
    turnPad(game),
  );
}

function renderMedium(game) {
  return HStack(
    { ...ui.root, spacing: 16 },
    board(game, 122),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      HStack(
        { spacing: 8, align: "top", ...fullWidth },
        ui.hero("Score", String(game.score), game.over ? statusLine(game) : `Best ${game.best}`),
        restart(game),
      ),
      ui.space(8),
      arrowPad(game, 40),
    ),
  );
}

function renderLarge(ctx, game) {
  if (ctx.family === "large") {
    return VStack(
      { ...ui.root, spacing: 0 },
      HStack(
        { spacing: 12, align: "top", ...fullWidth },
        board(game, 210),
        VStack(
          { align: "leading", spacing: 12, maxWidth: "infinity", height: 210 },
          stat("Score", String(game.score)),
          stat("Best", String(game.best)),
          ui.space(),
          restart(game),
        ),
      ),
      ui.gap(12),
      statusText(game),
      ui.space(12),
      arrowPad(game, 44),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, align: "top", ...fullWidth },
      stat("Score", String(game.score), fontSize.hero),
      stat("Best", String(game.best), fontSize.hero),
      stat("Length", String(game.snake.length), fontSize.hero),
      restart(game),
    ),
    ui.gap(16),
    board(game, Math.min(ctx.width - 40, ctx.height - 220)),
    ui.gap(16),
    statusText(game),
    ui.space(12),
    arrowPad(game, 44),
  );
}

widget = {
  layout: 2,
  initialState: { ...freshGame(), best: 0, games: 1 },

  actions: {
    move(ctx, args) {
      const game = ctx.state;
      const direction = args?.direction;
      if (game.over || !STEPS[direction] || direction === OPPOSITE[game.heading]) return;
      const [headX, headY] = game.snake[0];
      let x = headX + STEPS[direction][0];
      let y = headY + STEPS[direction][1];
      game.heading = direction;
      const outside = x < 0 || y < 0 || x >= SIZE || y >= SIZE;
      if (outside && WALLS) {
        game.over = "wall";
        return;
      }
      x = (x + SIZE) % SIZE;
      y = (y + SIZE) % SIZE;
      const eats = Boolean(game.food) && game.food[0] === x && game.food[1] === y;
      const body = eats ? game.snake : game.snake.slice(0, -1);
      if (body.some(([bodyX, bodyY]) => bodyX === x && bodyY === y)) {
        game.over = "tail";
        return;
      }
      game.snake = [[x, y], ...body];
      if (eats) {
        game.score += 1;
        game.best = Math.max(game.best, game.score);
        game.food = randomFreeCell(game.snake);
        if (!game.food) game.over = "full";
      }
    },
    turn(ctx, args) {
      const { heading } = ctx.state;
      let direction = heading;
      if (args?.to === "left") direction = TURN_LEFT[heading];
      if (args?.to === "right") direction = TURN_RIGHT[heading];
      widget.actions.move(ctx, { direction });
    },
    newGame(ctx) {
      Object.assign(ctx.state, freshGame());
      ctx.state.games += 1;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx, ctx.state);
  },
};
