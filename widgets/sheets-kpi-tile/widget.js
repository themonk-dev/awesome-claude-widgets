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

// Sheets KPI Tile: one number from your Google Sheet, big, with a line of the values before it.
// Buttons switch between up to 3 numbers; a tap on the number opens the sheet.

// The sheet's id: the long part of its address after /d/. This one is made up.
const SHEET = "1KpiSampleSheetIdForTheWidgetCatalog00000000";
// A top row of names, then one row a period: a label in the first column, then up to 3 numbers.
// Newest at the bottom. Keep it a fixed range, like the last 12 periods.
const RANGE = "KPI!A1:D13";
const MOST_POINTS = 24;
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(SHEET)}/edit`;

const ui = designSystem("blue");

const trimmed = value => (typeof value === "string" ? value.trim() : "");
// A cell may come as a plain value or as { numberValue } or { stringValue }.
const cellValue = cell =>
  cell && typeof cell === "object" ? (cell.numberValue ?? cell.stringValue ?? null) : cell;

function numberOf(value) {
  if (typeof value === "number") return value;
  const text = trimmed(value)
    .replace(/[\s,£$€¥]/g, "")
    .replace(/%$/, "");
  return text && Number.isFinite(Number(text)) ? Number(text) : NaN;
}

// The rows of the range. Google leaves `values` out when the range is empty.
function rowsOf(reply) {
  const result = reply?.data ?? reply;
  if (
    !result ||
    typeof result !== "object" ||
    (result.values !== undefined && !Array.isArray(result.values))
  ) {
    throw new Error("The sheet gave an unexpected reply");
  }
  return (result.values ?? []).map(row =>
    (Array.isArray(row) ? row : (row?.values ?? [])).map(cellValue),
  );
}

// Up to 3 numbers, each with its name, sign (money or percent) and points, oldest first.
function numbersOf(rows) {
  const names = rows[0] ?? [];
  return [1, 2, 3]
    .map(column => {
      const cells = rows.slice(1).map(row => row[column]);
      const text = cells.filter(cell => typeof cell === "string").join(" ");
      const points = rows
        .slice(1)
        .map(row => ({
          label: trimmed(String(row[0] ?? "")).slice(0, 12),
          value: numberOf(row[column]),
        }))
        .filter(point => !Number.isNaN(point.value))
        .slice(-MOST_POINTS);
      return {
        name: trimmed(String(names[column] ?? "")).slice(0, 24) || `Number ${column}`,
        currency: (/[£$€¥]/.exec(text) ?? [""])[0],
        percent: text.includes("%"),
        points,
      };
    })
    .filter(number => number.points.length > 0);
}

// At most about 4 digits that count: 9,876, 48.2K, 2.35.
function valueText(ctx, number, value) {
  const size = Math.abs(value);
  const digits = size >= 100 ? 0 : size >= 10 ? 1 : 2;
  const body =
    size >= 10000
      ? size.toLocaleString(ctx.locale, { notation: "compact", maximumSignificantDigits: 3 })
      : size.toLocaleString(ctx.locale, { maximumFractionDigits: digits });
  return `${value < 0 ? "-" : ""}${number.currency}${body}${number.percent ? "%" : ""}`;
}

// The change on the period before: in points for a percentage, else in percent.
function change(ctx, number) {
  const points = number.points;
  const last = points.at(-1);
  const before = points.at(-2);
  if (!before) return { words: "First value", short: "First value", up: null };
  const difference = last.value - before.value;
  const up = difference > 0 ? true : difference < 0 ? false : null;
  const oneDecimal = value => value.toLocaleString(ctx.locale, { maximumFractionDigits: 1 });
  let size = valueText(ctx, number, Math.abs(difference));
  if (number.percent) size = `${oneDecimal(Math.abs(difference))} pts`;
  else if (before.value) size = `${oneDecimal(Math.abs((difference / before.value) * 100))}%`;
  if (up === null) return { words: `Same as ${before.label || "last"}`, short: "No change", up };
  return {
    words: `${up ? "Up" : "Down"} ${size} on ${before.label || "last"}`,
    short: `${up ? "+" : "-"}${size}`,
    up,
  };
}

const pickedNumber = ctx => {
  const numbers = ctx.state.numbers;
  return numbers[Math.min(numbers.length - 1, ctx.state.picked)] ?? null;
};

const bigValue = (ctx, number, size) =>
  Link(
    SHEET_URL,
    ui.text(valueText(ctx, number, number.points.at(-1).value), size, "bold", {
      accentable: true,
      minScale: 0.6,
      privacy: true,
    }),
  );

function changeLine(ctx, number, short) {
  const moved = change(ctx, number);
  return HStack(
    { spacing: 4, ...fullWidth },
    ui.secondary(short ? moved.short : moved.words, fontSize.body, { privacy: true }),
    moved.up === null
      ? null
      : Icon(moved.up ? "trend-up" : "trend-down", {
          font: fontSize.title,
          color: ui.accent.text,
          label: moved.up ? "Up" : "Down",
        }),
    ui.space(),
  );
}

const line = (number, height) =>
  ui.curve(
    number.points.map(point => point.value),
    { height },
  );
const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
const numberTabs = (ctx, number) =>
  ui.tabs(
    ctx.state.numbers.map((entry, index) => [index, entry.name]),
    ctx.state.numbers.indexOf(number),
    "pick",
  );

function stats(ctx, number) {
  const values = number.points.map(point => point.value);
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  return HStack(
    { spacing: 8, ...fullWidth },
    [
      ["Low", Math.min(...values)],
      ["High", Math.max(...values)],
      ["Average", average],
    ].map(([label, value]) =>
      ui.panel(
        { spacing: 2, maxWidth: "infinity" },
        ui.secondary(label, fontSize.caption),
        ui.text(valueText(ctx, number, value), fontSize.body, "bold", { privacy: true }),
      ),
    ),
  );
}

const periods = (ctx, number) =>
  VStack(
    { spacing: 0, ...fullWidth },
    ui.header("By period"),
    List(
      { id: "periods", spacing: 0 },
      number.points
        .slice()
        .reverse()
        .map(point =>
          HStack(
            { spacing: 8, height: 32, ...fullWidth },
            ui.text(point.label || "–", fontSize.body, "semibold", { privacy: true, ...fullWidth }),
            ui.secondary(valueText(ctx, number, point.value), fontSize.body, {
              ...plain,
              privacy: true,
            }),
          ),
        ),
    ),
  );

function nothing(ctx) {
  if (ctx.loadError && !ctx.state.loaded)
    return ui.empty("cloud-slash", "No number now", "The sheet didn't load");
  if (!ctx.state.loaded) return ui.empty("chart-line", "Sheet number", "One moment");
  return ui.empty("chart-line", "No numbers yet", "The range has none");
}

function renderSmall(ctx, number) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.secondary(number.name, fontSize.caption, fullWidth),
      ctx.state.numbers.length > 1
        ? ui.iconButton("next", { icon: "caret-right", label: "Next number" })
        : null,
    ),
    bigValue(ctx, number, fontSize.hero),
    ui.space(4),
    line(number, 36),
  );
}

function renderMedium(ctx, number) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...stretch },
      VStack(
        { align: "leading", spacing: 2, width: 128 },
        ui.secondary(number.name),
        bigValue(ctx, number, fontSize.hero),
        changeLine(ctx, number, true),
      ),
      line(number, 72),
    ),
    ui.gap(8),
    HStack({ spacing: 8, ...fullWidth }, numberTabs(ctx, number), refreshButton()),
  );
}

function renderLarge(ctx, number) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(number.name),
        bigValue(ctx, number, fontSize.hero),
        changeLine(ctx, number, false),
      ),
      refreshButton(),
    ),
    ui.gap(8),
    numberTabs(ctx, number),
    ui.gap(12),
    Link(SHEET_URL, line(number, 92)),
    ui.gap(4),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.tertiary(number.points[0].label, fontSize.caption, { privacy: true }),
      ui.space(),
      ui.tertiary(number.points.at(-1).label, fontSize.caption, { privacy: true }),
    ),
    ui.gap(12),
    extraLarge ? periods(ctx, number) : stats(ctx, number),
  );
}

widget = {
  layout: 2,
  initialState: { numbers: [], loaded: false, picked: 0 },
  refreshMinutes: 60,

  async load() {
    const reply = await connector.call("get_values", { spreadsheetId: SHEET, range: RANGE });
    return { numbers: numbersOf(rowsOf(reply)), loaded: true };
  },

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
    // Which number to show. Reads nothing new.
    pick(ctx, args) {
      const index = Number(args?.value);
      if (Number.isInteger(index) && index >= 0 && index < ctx.state.numbers.length)
        ctx.state.picked = index;
    },
    next(ctx) {
      ctx.state.picked = (ctx.state.picked + 1) % Math.max(1, ctx.state.numbers.length);
    },
  },

  render(ctx) {
    const number = pickedNumber(ctx);
    if (!number) return VStack({ ...ui.root }, nothing(ctx));
    if (ctx.family === "small") return renderSmall(ctx, number);
    if (ctx.family === "medium") return renderMedium(ctx, number);
    return renderLarge(ctx, number);
  },

  lockScreen: {
    circular(ctx) {
      const number = pickedNumber(ctx);
      return VStack(
        { spacing: 0 },
        Icon("chart-line", { font: 17, label: "Sheet number" }),
        Text(number ? valueText(ctx, number, number.points.at(-1).value) : "–", {
          font: 15,
          weight: "bold",
          minScale: 0.6,
          privacy: true,
        }),
      );
    },
    rectangular(ctx) {
      const number = pickedNumber(ctx);
      if (!number) {
        return VStack(
          { align: "leading", spacing: 0, ...fullWidth },
          Text("Sheet number", { font: 15, weight: "semibold" }),
          Text(ctx.state.loaded ? "No numbers yet" : "Not loaded yet", { font: 15 }),
        );
      }
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(number.name, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(valueText(ctx, number, number.points.at(-1).value), {
          font: 15,
          lineLimit: 1,
          privacy: true,
        }),
        Text(change(ctx, number).words, { font: 15, lineLimit: 1, minScale: 0.7, privacy: true }),
      );
    },
    inline(ctx) {
      const number = pickedNumber(ctx);
      return Text(
        number
          ? `${number.name} ${valueText(ctx, number, number.points.at(-1).value)}`
          : "Sheet number",
        { privacy: Boolean(number) },
      );
    },
  },
};
