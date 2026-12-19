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

// Mini Grid Logic: a daily 4 by 4 number puzzle. Each row, column and 2 by 2 box holds 1 to 4
// once. Tap a cell to cycle its number; Check marks the wrong ones. A new puzzle comes each day,
// and Next gives a bonus one once it is solved.

const GIVENS = 6; // numbers filled in at the start; fewer is harder, 4 is the least that works

const DAY = 86400000;
const CELLS = 16;
const RULE = "Use 1 to 4 once in each row, column and box";
// Small and medium board side: 4 cells of 32 pt and the 2 pt box gap, the room left inside the
// host's 16 pt padding of a 162 pt tall widget.
const BOARD = 130;

const ui = designSystem("purple");

// Today as a whole number of days since 1970, in the widget's time zone.
function dayNumber(ctx) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone })
    .format(ctx.now)
    .split("-")
    .map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY);
}

const dayText = (ctx, day, options) =>
  new Intl.DateTimeFormat(ctx.locale, { ...options, timeZone: "UTC" }).format(day * DAY);

// A small seeded random source, so a day's puzzle is the same all day.
function seeded(seed) {
  let value = (seed * 2654435761) >>> 0 || 1;
  return () => {
    value ^= value << 13;
    value >>>= 0;
    value ^= value >>> 17;
    value ^= value << 5;
    value >>>= 0;
    return value / 4294967296;
  };
}

function shuffle(list, random) {
  const out = list.slice();
  for (let index = out.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [out[index], out[other]] = [out[other], out[index]];
  }
  return out;
}

const rowOf = index => Math.floor(index / 4);
const columnOf = index => index % 4;
const boxOf = index => Math.floor(rowOf(index) / 2) * 2 + Math.floor(columnOf(index) / 2);
const sameGroup = (a, b) =>
  rowOf(a) === rowOf(b) || columnOf(a) === columnOf(b) || boxOf(a) === boxOf(b);

const allowed = (grid, index, digit) =>
  grid.every((value, other) => other === index || value !== digit || !sameGroup(index, other));

// How many answers a grid has, stopping at 2.
function answers(grid) {
  const index = grid.indexOf(0);
  if (index < 0) return 1;
  let found = 0;
  for (let digit = 1; digit <= 4 && found < 2; digit += 1) {
    if (allowed(grid, index, digit)) {
      grid[index] = digit;
      found += answers(grid);
      grid[index] = 0;
    }
  }
  return found;
}

// A solved grid made by shuffling a known one (digits, rows within bands, bands, and the
// same for columns), then numbers taken out while the answer stays the only one.
const made = new Map();
function puzzle(day, round) {
  const key = `${day}:${round}`;
  if (made.has(key)) return made.get(key);
  const random = seeded(day * 31 + round * 7919 + 17);
  const digits = shuffle([1, 2, 3, 4], random);
  const order = () =>
    shuffle([0, 1], random).flatMap(band => shuffle([0, 1], random).map(line => band * 2 + line));
  const rows = order();
  const columns = order();
  const turn = random() < 0.5;
  const known = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
  const solution = Array.from({ length: CELLS }, (_, index) => {
    let row = rows[rowOf(index)];
    let column = columns[columnOf(index)];
    if (turn) [row, column] = [column, row];
    return digits[known[row * 4 + column] - 1];
  });
  const givens = solution.slice();
  for (const index of shuffle([...Array(CELLS).keys()], random)) {
    if (givens.filter(Boolean).length <= Math.max(4, GIVENS)) break;
    const value = givens[index];
    givens[index] = 0;
    if (answers(givens.slice()) !== 1) givens[index] = value;
  }
  const result = { solution, givens };
  made.set(key, result);
  return result;
}

// Today's game: the puzzle and what was entered, or a fresh board on a new day.
function game(ctx) {
  const state = ctx.state;
  const day = dayNumber(ctx);
  const fresh = state.day !== day;
  const round = fresh ? 0 : state.round;
  const { solution, givens } = puzzle(day, round);
  const entered = fresh ? Array(CELLS).fill(0) : state.cells;
  const value = index => givens[index] || entered[index];
  const wrong = givens.map(
    (given, index) => !given && entered[index] > 0 && entered[index] !== solution[index],
  );
  const solved = solution.every((digit, index) => value(index) === digit);
  return {
    day,
    round,
    givens,
    entered,
    value,
    wrong,
    solved,
    open: givens.filter((given, index) => !given && !entered[index]).length,
    blanks: givens.filter(given => !given).length,
    wrongCount: wrong.filter(Boolean).length,
    checked: !fresh && state.checked && !solved,
  };
}

function begin(ctx) {
  const state = ctx.state;
  const day = dayNumber(ctx);
  if (state.day !== day)
    Object.assign(state, { day, round: 0, cells: Array(CELLS).fill(0), checked: false });
  return state;
}

function statusLine(current) {
  if (current.solved) return "Solved";
  if (current.checked && current.wrongCount) {
    return current.wrongCount === 1 ? "1 cell is off" : `${current.wrongCount} cells are off`;
  }
  return current.open ? `${current.open} to fill` : "All filled, check it";
}

// The board: 4 rows of 4 square cells, the 2 by 2 boxes set apart. Given numbers are plain;
// your cells are buttons that cycle 1, 2, 3, 4 and empty.
function drawBoard(current, side, font, { gap = 0, boxGap = 2 } = {}) {
  const tile = (side - 2 * gap - boxGap) / 4;
  const radius = Math.min(10, tile / 4);
  const cell = index => {
    const value = current.value(index);
    const given = Boolean(current.givens[index]);
    const marked = current.checked && current.wrong[index];
    const where = `Row ${rowOf(index) + 1}, column ${columnOf(index) + 1}`;
    let fill = { color: ui.accent.fill, opacity: value ? 0.26 : 0.1 };
    if (given) fill = { color: palette.label, opacity: 0.08 };
    let said = value ? `, ${value}${marked ? ", wrong" : ""}` : ", empty";
    if (given) said = `, given ${value}`;
    const face = ZStack(
      { width: tile, height: tile, label: where + said },
      RoundedRectangle({ radius, width: tile - 3, height: tile - 3, fill }),
      marked
        ? RoundedRectangle({
            radius,
            width: tile - 5,
            height: tile - 5,
            stroke: palette.label,
            lineWidth: 2,
          })
        : null,
      Text(value ? String(value) : "", {
        font,
        weight: given ? "bold" : "semibold",
        color: given ? palette.label : ui.accent.text,
        accentable: !given,
      }),
    );
    return given || current.solved ? face : Button({ action: "tap", args: { index } }, face);
  };
  const line = row =>
    HStack(
      { spacing: boxGap },
      HStack({ spacing: gap }, cell(row * 4), cell(row * 4 + 1)),
      HStack({ spacing: gap }, cell(row * 4 + 2), cell(row * 4 + 3)),
    );
  return VStack(
    { spacing: boxGap, width: side, height: side },
    VStack({ spacing: gap }, line(0), line(1)),
    VStack({ spacing: gap }, line(2), line(3)),
  );
}

const checkButton = current =>
  current.solved
    ? ui.primaryButton("next", { icon: "arrow-right", title: "Next", label: "Next puzzle" })
    : ui.primaryButton("check", { icon: "check", title: "Check", label: "Check" });

const clearButton = current =>
  ui.iconButton("clear", {
    icon: "arrow-counter-clockwise",
    label: "Clear the board",
    enabled: !current.solved && current.entered.some(Boolean),
  });

const verdict = (current, size) =>
  ui.text(statusLine(current), size, "bold", {
    color: current.solved ? ui.accent.text : palette.label,
    accentable: current.solved,
    minScale: 0.8,
    ...fullWidth,
  });

const title = (ctx, current) =>
  ui.secondary(
    `${current.round ? `Bonus ${current.round}` : "Today"}, ${dayText(ctx, current.day, {
      weekday: "short",
      day: "numeric",
      month: "short",
    })}`,
    fontSize.body,
    fullWidth,
  );

// This week, Monday first: a dot per day, filled with a check on each solved day.
function week(ctx, current) {
  const wins = ctx.state.wins ?? [];
  const monday = current.day - ((current.day + 3) % 7);
  const days = Array.from({ length: 7 }, (_, index) => monday + index);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("This week", fontSize.title, "semibold", fullWidth),
    HStack(
      {
        spacing: 0,
        ...fullWidth,
        label: `${days.filter(day => wins.includes(day)).length} of 7 days solved this week`,
      },
      days.map((day, index) => {
        const done = wins.includes(day);
        const today = day === current.day;
        return [
          index > 0 ? Spacer({ minLength: 4 }) : null,
          VStack(
            { spacing: 6 },
            ui.tertiary(dayText(ctx, day, { weekday: "narrow" }), fontSize.caption, {
              color: today ? palette.label : palette.tertiaryLabel,
            }),
            ZStack(
              { width: 28, height: 28 },
              Circle({ fill: done ? ui.accent.fill : ui.track, accentable: done }),
              done
                ? Icon("check", {
                    font: fontSize.caption,
                    weight: "bold",
                    color: "#FFFFFF",
                    label: "Solved",
                  })
                : null,
              today && !done
                ? Circle({ stroke: palette.label, lineWidth: 2, width: 28, height: 28 })
                : null,
            ),
          ),
        ];
      }),
    ),
  );
}

const controls = current =>
  HStack({ spacing: 8, ...fullWidth }, checkButton(current), clearButton(current));

function renderSmall(current) {
  if (current.solved) {
    return VStack(
      { ...ui.root, align: "leading", spacing: 4 },
      ui.icon("check-circle", fontSize.number, "Solved"),
      ui.space(4),
      ui.text("Solved", fontSize.title, "bold", fullWidth),
      ui.secondary("New one at midnight", fontSize.caption, { lineLimit: 2, ...fullWidth }),
      ui.gap(6),
      checkButton(current),
    );
  }
  // No extra margin past the host's 16 pt, so each cell is a 32 pt tap target.
  return VStack({ ...ui.root, padding: 0, spacing: 0 }, drawBoard(current, BOARD, fontSize.body));
}

function renderMedium(current) {
  return HStack(
    { ...ui.root, padding: { horizontal: 4, vertical: 0 }, spacing: 16 },
    drawBoard(current, BOARD, fontSize.body),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.text("Mini grid", fontSize.title, "semibold", fullWidth),
      ui.gap(6),
      verdict(current, fontSize.body),
      ui.gap(8),
      ui.bar(1 - current.open / Math.max(1, current.blanks)),
      ui.space(8),
      controls(current),
    ),
  );
}

function renderLarge(ctx, current) {
  if (ctx.family === "extraLarge") {
    return VStack(
      { ...ui.root, spacing: 0 },
      title(ctx, current),
      ui.gap(2),
      verdict(current, fontSize.number),
      ui.gap(16),
      drawBoard(current, 290, 44, { gap: 6, boxGap: 12 }),
      ui.space(16),
      week(ctx, current),
      ui.space(16),
      controls(current),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    title(ctx, current),
    ui.gap(2),
    verdict(current, fontSize.number),
    ui.space(12),
    HStack(
      { spacing: 16, align: "top", ...fullWidth },
      drawBoard(current, 190, 32, { gap: 4, boxGap: 10 }),
      VStack(
        { align: "leading", spacing: 8, height: 190, maxWidth: "infinity" },
        ui.secondary(RULE, fontSize.caption, { lineLimit: 5, ...fullWidth }),
        ui.space(8),
        clearButton(current),
      ),
    ),
    ui.space(12),
    checkButton(current),
  );
}

widget = {
  layout: 2,
  initialState: { day: 0, round: 0, cells: [], checked: false, wins: [] },
  refreshMinutes: 720,

  // Draw again just after each of the next three midnights, for the new puzzle.
  timeline(ctx) {
    const [hour, minute, second] = new Intl.DateTimeFormat("en-GB", {
      timeZone: ctx.timeZone,
      timeStyle: "medium",
      hourCycle: "h23",
    })
      .format(ctx.now)
      .split(":")
      .map(Number);
    const midnight = ctx.now - (ctx.now % 1000) - ((hour * 60 + minute) * 60 + second) * 1000 + DAY;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY + 1000, state: {} }));
  },

  actions: {
    tap(ctx, args) {
      const state = begin(ctx);
      const current = game(ctx);
      const index = Number(args?.index);
      if (
        current.solved ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= CELLS ||
        current.givens[index]
      )
        return;
      state.cells = state.cells.map((value, other) => (other === index ? (value + 1) % 5 : value));
      if (game(ctx).solved) {
        state.checked = false;
        state.wins = [
          ...(state.wins ?? []).filter(day => day !== state.day && day > state.day - 40),
          state.day,
        ];
      }
    },
    check(ctx) {
      begin(ctx).checked = true;
    },
    clear(ctx) {
      Object.assign(begin(ctx), { cells: Array(CELLS).fill(0), checked: false });
    },
    next(ctx) {
      const state = begin(ctx);
      Object.assign(state, { round: state.round + 1, cells: Array(CELLS).fill(0), checked: false });
    },
  },

  render(ctx) {
    const current = game(ctx);
    if (ctx.family === "small") return renderSmall(current);
    if (ctx.family === "medium") return renderMedium(current);
    return renderLarge(ctx, current);
  },
};
