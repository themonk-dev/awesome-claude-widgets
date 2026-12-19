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

// Daily Chess Puzzle: Lichess's puzzle of the day, its rating and the side to move.
// Reveal marks the best first move on a board of squares; a tap opens the puzzle on Lichess.

const API = "https://lichess.org/api/puzzle/daily";

const ui = designSystem("green");
const lightSquare = both("#EEF0F3", "#202226");

// The square a move in algebraic notation lands on: "Nxe5+" lands on e5, and castling on the g
// or c file of the mover's first rank.
function landingSquare(move, white) {
  const clean = String(move).replace(/[+#!?]/g, "");
  const rank = white ? 1 : 8;
  if (clean.startsWith("O-O-O")) return `c${rank}`;
  if (clean.startsWith("O-O")) return `g${rank}`;
  return /([a-h][1-8])(=?[QRBN])?$/.exec(clean)?.[1] ?? null;
}

// "mateIn2" becomes "Mate in 2".
function mateName(themes) {
  const mate = (themes ?? []).find(theme => /^mateIn\d$/.test(theme));
  return mate ? `Mate in ${mate.slice(-1)}` : "";
}

const isResult = word => /^(1-0|0-1|1\/2-1\/2|\*)$/.test(word);

function readPuzzle(reply) {
  const puzzle = reply?.puzzle;
  if (!puzzle?.id || !Array.isArray(puzzle.solution) || puzzle.solution.length === 0) return null;
  const moves = String(reply.game?.pgn ?? "")
    .split(/\s+/)
    .filter(word => word && !/^\d+\.+$/.test(word) && !isResult(word));
  const played = moves.length || Number(puzzle.initialPly) + 1 || 0;
  const white = played % 2 === 0;
  const last = moves.at(-1) ?? null;
  const best = String(puzzle.solution[0]);
  return {
    id: String(puzzle.id),
    rating: Number(puzzle.rating) || null,
    plays: Number(puzzle.plays) || null,
    mate: mateName(puzzle.themes),
    white,
    last,
    lastSquare: last ? landingSquare(last, !white) : null,
    from: best.slice(0, 2),
    to: best.slice(2, 4),
    moves: Math.ceil(puzzle.solution.length / 2),
  };
}

const sideToMove = puzzle => (puzzle.white ? "White" : "Black");
const bestMove = puzzle => `${puzzle.from} to ${puzzle.to}`;
const puzzleLink = puzzle => `https://lichess.org/training/${encodeURIComponent(puzzle.id)}`;
const number = (ctx, value) => (value === null ? "None" : value.toLocaleString(ctx.locale));
const goal = puzzle =>
  puzzle.mate || `${puzzle.moves} ${puzzle.moves === 1 ? "move" : "moves"} to find`;

// The board as plain squares from the mover's side. Before Reveal the opponent's last square is
// marked; after it the best move's from square is half filled and its to square full.
function board(puzzle, shown, square, { files = false } = {}) {
  const fileNames = puzzle.white ? "abcdefgh" : "hgfedcba";
  const ranks = puzzle.white ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const strength = name => {
    if (shown && name === puzzle.to) return 1;
    if (shown && name === puzzle.from) return 0.55;
    if (!shown && name === puzzle.lastSquare) return 0.55;
    const dark = (name.charCodeAt(0) - 97 + Number(name[1])) % 2 === 1; // a1 is dark
    return dark ? 0.14 : 0;
  };
  const squares = Dots({
    data: ranks.flatMap(rank => [...fileNames].map(file => strength(`${file}${rank}`))),
    columns: 8,
    gap: 0.04,
    shape: "square",
    color: ui.accent.fill,
    empty: lightSquare,
    width: square * 8,
    height: square * 8,
    label: shown
      ? `Board, best move ${bestMove(puzzle)}`
      : `Board, ${sideToMove(puzzle)} to move, best move hidden`,
  });
  if (!files) return squares;
  return VStack(
    { spacing: 4 },
    squares,
    HStack(
      { spacing: 0 },
      [...fileNames].map(file =>
        ui.tertiary(file, fontSize.caption, { width: square, textAlign: "center" }),
      ),
    ),
  );
}

const summary = (ctx, puzzle, shown, status) =>
  shown
    ? ui.hero("Best move", bestMove(puzzle), status)
    : ui.hero("Puzzle rating", number(ctx, puzzle.rating), status);

const revealButton = shown =>
  ui.primaryButton("reveal", {
    icon: shown ? "eye-slash" : "eye",
    title: shown ? "Hide" : "Reveal",
    label: shown ? "Hide the best move" : "Reveal the best move",
  });

const openButton = puzzle =>
  Link(
    puzzleLink(puzzle),
    Icon("arrow-square-out", {
      label: "Open on Lichess",
      font: fontSize.title,
      weight: "semibold",
      color: palette.label,
      width: 40,
      height: 40,
      border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
      clip: "circle",
    }),
  );

const buttons = (puzzle, shown) =>
  HStack({ spacing: 8, ...fullWidth }, revealButton(shown), openButton(puzzle));

const refreshButton = () =>
  ui.iconButton("refresh", { icon: "arrows-clockwise", label: "Refresh" });

const fact = (name, value, highlight) =>
  VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.secondary(name, fontSize.caption),
    ui.text(value, fontSize.body, "semibold", {
      color: highlight ? ui.accent.text : palette.label,
      minScale: 0.8,
    }),
  );

const facts = (puzzle, shown, Stack) =>
  Stack(
    { spacing: 12, align: Stack === HStack ? "top" : "leading", ...fullWidth },
    fact("To move", sideToMove(puzzle)),
    fact("Last move", puzzle.last ?? "None"),
    fact("Best move", shown ? bestMove(puzzle) : "Hidden", shown),
  );

function renderSmall(ctx, puzzle, shown) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    Link(
      puzzleLink(puzzle),
      summary(
        ctx,
        puzzle,
        shown,
        shown ? `Rating ${number(ctx, puzzle.rating)}` : `${sideToMove(puzzle)} to move`,
      ),
    ),
    ui.space(8),
    revealButton(shown),
  );
}

function renderMedium(ctx, puzzle, shown) {
  return HStack(
    { ...ui.root, spacing: 16 },
    board(puzzle, shown, 15),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      HStack(
        { spacing: 4, align: "top", ...fullWidth },
        summary(ctx, puzzle, shown, `${sideToMove(puzzle)}, ${goal(puzzle)}`),
        refreshButton(),
      ),
      ui.space(8),
      buttons(puzzle, shown),
    ),
  );
}

function renderLarge(ctx, puzzle, shown) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 4, align: "top", ...fullWidth },
      summary(ctx, puzzle, shown, extraLarge ? goal(puzzle) : null),
      refreshButton(),
    ),
    ui.space(12),
    extraLarge
      ? [
          HStack({ ...fullWidth, frameAlign: "center" }, board(puzzle, shown, 30, { files: true })),
          ui.space(16),
          facts(puzzle, shown, HStack),
          ui.gap(8),
          ui.secondary(
            `${number(ctx, puzzle.plays)} plays on Lichess`,
            fontSize.caption,
            fullWidth,
          ),
        ]
      : HStack(
          { spacing: 16, align: "top", ...fullWidth },
          board(puzzle, shown, 20, { files: true }),
          facts(puzzle, shown, VStack),
        ),
    ui.space(12),
    buttons(puzzle, shown),
  );
}

widget = {
  layout: 2,
  initialState: { puzzle: null, shown: false },
  refreshMinutes: 180,

  async load(ctx) {
    const reply = await fetch(API);
    if (!reply.ok) throw new Error(`Daily puzzle failed (${reply.status})`);
    const puzzle = readPuzzle(await reply.json());
    if (!puzzle) throw new Error("No puzzle in the reply");
    // A new day's puzzle starts hidden again.
    if (ctx.state.puzzle?.id !== puzzle.id) ctx.state.shown = false;
    ctx.state.puzzle = puzzle;
  },

  actions: {
    reveal(ctx) {
      if (ctx.state.puzzle) ctx.state.shown = !ctx.state.shown;
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const { puzzle, shown } = ctx.state;
    if (!puzzle) {
      return VStack(
        ui.root,
        ui.empty(
          "horse",
          ctx.loadError ? "No puzzle right now" : "Daily puzzle",
          ctx.loadError ? "Lichess didn't answer" : "Loading from Lichess",
        ),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, puzzle, shown);
    if (ctx.family === "medium") return renderMedium(ctx, puzzle, shown);
    return renderLarge(ctx, puzzle, shown);
  },
};
