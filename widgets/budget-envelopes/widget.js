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

// Budget Envelopes: a bar per budget category from your own Google Sheet, spent against
// budget, with Month and Week. A tap on a bar opens that row of the sheet.

// The sheet's id: the long part of its address after /d/. This one is made up.
const SHEET = "1BudgetSampleSheetIdForTheWidgetCatalog00000";
// A top row of names, then one row a category: name, month budget, month spent, week budget,
// week spent.
const RANGE = "Budget!A1:E21";
const TAB_GID = 0; // the tab's gid, after #gid= in its address
const CURRENCY = "GBP";
const REFRESH_MINUTES = 60;
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(SHEET)}/edit`;
const FIRST_ROW = Number(/(\d+):/.exec(RANGE)?.[1] ?? 1);

const ui = designSystem("green");
const over = designSystem("red"); // words and bars of an envelope that is over budget
const SPANS = [
  ["month", "Month"],
  ["week", "Week"],
];

const trimmed = value => (typeof value === "string" ? value.trim() : "");
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const rowLink = row => `${SHEET_URL}#gid=${TAB_GID}&range=A${row}`;

// A cell may come as a plain value or as { numberValue } or { stringValue }.
const cellValue = cell =>
  cell && typeof cell === "object" ? (cell.numberValue ?? cell.stringValue ?? null) : cell;

function amount(value) {
  if (typeof value === "number") return value;
  const text = trimmed(value).replace(/[\s,£$€¥]/g, "");
  return text && Number.isFinite(Number(text)) ? Number(text) : NaN;
}

// The rows of the range. Google leaves `values` out when the range is empty.
function rowsOf(reply) {
  const result = reply?.data ?? reply;
  if (!result || typeof result !== "object" || (result.values && !Array.isArray(result.values))) {
    throw new Error("The sheet gave an unexpected reply");
  }
  return (result.values ?? []).map(row =>
    (Array.isArray(row) ? row : (row?.values ?? [])).map(cellValue),
  );
}

const readEnvelopes = rows =>
  rows
    .slice(1)
    .map((cells, index) => ({
      name: trimmed(String(cells[0] ?? "")).slice(0, 30),
      row: FIRST_ROW + 1 + index,
      month: { budget: amount(cells[1]), spent: amount(cells[2]) || 0 },
      week: { budget: amount(cells[3]), spent: amount(cells[4]) || 0 },
    }))
    .filter(item => item.name && (item.month.budget > 0 || item.week.budget > 0));

const money = (ctx, value) =>
  new Intl.NumberFormat(ctx.locale, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(Math.round(value));

// The envelopes of a span, the fullest first, with the totals.
function budgetFor(ctx, span) {
  const envelopes = (ctx.state.envelopes ?? [])
    .filter(item => item[span].budget > 0)
    .map(item => ({ ...item, ...item[span], share: item[span].spent / item[span].budget }))
    .sort((a, b) => b.share - a.share);
  const budget = envelopes.reduce((sum, item) => sum + item.budget, 0);
  const spent = envelopes.reduce((sum, item) => sum + item.spent, 0);
  return { envelopes, budget, spent, left: budget - spent };
}

const leftText = (ctx, budget, spent) =>
  spent > budget ? `${money(ctx, spent - budget)} over` : `${money(ctx, budget - spent)} left`;

// Each size keeps its own span. Small always shows the month.
const spanOf = ctx => (ctx.family !== "small" && ctx.state.span?.[ctx.family]) || "month";
const spanName = span => (span === "week" ? "This week" : "This month");

function envelopeRow(ctx, item, height, size) {
  const isOver = item.spent > item.budget;
  return Link(
    rowLink(item.row),
    VStack(
      { spacing: 6, height, ...fullWidth },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.text(item.name, size, "semibold", { privacy: true, ...fullWidth }),
        ui.text(leftText(ctx, item.budget, item.spent), size, isOver ? "semibold" : "regular", {
          color: isOver ? over.accent.text : palette.secondaryLabel,
          privacy: true,
          ...plain,
        }),
      ),
      isOver ? over.bar(1) : ui.bar(item.share),
    ),
  );
}

const total = (ctx, view, size) =>
  ui.text(leftText(ctx, view.budget, view.spent), size, "bold", {
    color: view.left < 0 ? over.accent.text : palette.label,
    contentTransition: "numericText",
    minScale: 0.7,
    privacy: true,
  });

const refreshButton = Button(
  { action: "refresh" },
  Icon("arrow-clockwise", {
    font: fontSize.caption,
    weight: "semibold",
    color: palette.secondaryLabel,
    label: "Refresh",
    width: 32,
    height: 32,
  }),
);

function nothing(ctx) {
  if (ctx.loadError) return ui.empty("cloud-slash", "No budget now", "The sheet didn't answer");
  if (!ctx.state.loadedAt) return ui.empty("wallet", "Budget", "One moment");
  return ui.empty("wallet", "No budget", "The sheet is empty");
}

const tile = (name, value, color = palette.label) =>
  ui.panel(
    { spacing: 2 },
    ui.secondary(name, fontSize.caption),
    ui.text(value, fontSize.title, "bold", { color, privacy: true, minScale: 0.7 }),
  );

function renderSmall(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(spanName("month")),
    total(ctx, view, 20),
    ui.gap(8),
    List(
      { id: "envelopes", spacing: 0 },
      view.envelopes.map(item => envelopeRow(ctx, item, 44, fontSize.caption)),
    ),
  );
}

function renderMedium(ctx, view, span) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 112, maxHeight: "infinity" },
      ui.secondary(spanName(span)),
      total(ctx, view, 20),
      ui.space(8),
      ui.tabs(SPANS.slice(0, 1), span, "show"),
      ui.gap(6),
      ui.tabs(SPANS.slice(1), span, "show"),
    ),
    List(
      { id: "envelopes", spacing: 0 },
      view.envelopes.map(item => envelopeRow(ctx, item, 46, fontSize.caption)),
    ),
  );
}

function renderLarge(ctx, view, span) {
  const extraLarge = ctx.family === "extraLarge";
  const perPage = extraLarge ? 8 : 6;
  const room = ctx.height - 40 - 64 - 40 - (extraLarge ? 76 : 0);
  const isOver = view.envelopes.filter(item => item.spent > item.budget).length;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(spanName(span)),
        total(ctx, view, fontSize.number),
      ),
      ui.tabs(SPANS, span, "show"),
    ),
    ui.gap(8),
    extraLarge
      ? [
          HStack(
            { spacing: 8, ...fullWidth },
            tile("Spent", money(ctx, view.spent)),
            tile("Budget", money(ctx, view.budget)),
            tile("Over", String(isOver), isOver ? over.accent.text : palette.label),
          ),
          ui.gap(12),
        ]
      : null,
    ui.header(plural(view.envelopes.length, "envelope"), {
      icon: "wallet",
      trailing: refreshButton,
    }),
    ui.gap(4),
    List(
      { id: "envelopes", spacing: 0 },
      view.envelopes.map(item => envelopeRow(ctx, item, Math.floor(room / perPage), fontSize.body)),
    ),
  );
}

const monthTotals = ctx => budgetFor({ ...ctx, family: "small" }, "month");

widget = {
  layout: 2,
  initialState: { envelopes: [], loadedAt: 0, span: {} },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const reply = await connector.call("get_values", { spreadsheetId: SHEET, range: RANGE });
    ctx.state.envelopes = readEnvelopes(rowsOf(reply));
    ctx.state.loadedAt = ctx.now;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    // Month or Week for the size that was tapped. The load already has both.
    show(ctx, args) {
      ctx.state.span = {
        ...ctx.state.span,
        [ctx.family]: args?.value === "week" ? "week" : "month",
      };
    },
  },

  render(ctx) {
    const span = spanOf(ctx);
    const view = budgetFor(ctx, span);
    if (view.envelopes.length === 0) return VStack({ ...ui.root }, nothing(ctx));
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view, span);
    return renderLarge(ctx, view, span);
  },

  lockScreen: {
    circular(ctx) {
      const { budget, spent } = monthTotals(ctx);
      return Gauge({
        value: Math.min(spent, budget || 1),
        max: budget || 1,
        label: "Budget",
        valueLabel: budget ? `${Math.round((spent / budget) * 100)}%` : "-",
        style: "circularCapacity",
        privacy: true,
      });
    },
    rectangular(ctx) {
      const { envelopes, budget, spent } = monthTotals(ctx);
      let line = ctx.state.loadedAt ? "No budget" : "Not loaded yet";
      if (envelopes.length) line = leftText(ctx, budget, spent);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Budget this month", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1, minScale: 0.6, privacy: envelopes.length > 0 }),
        envelopes.length
          ? Progress({ value: Math.min(spent, budget), total: budget, privacy: true })
          : null,
      );
    },
    inline(ctx) {
      const { envelopes, budget, spent } = monthTotals(ctx);
      if (!envelopes.length) return Text("Budget");
      return Text(
        spent > budget
          ? `${money(ctx, spent - budget)} over budget`
          : `${money(ctx, budget - spent)} left this month`,
      );
    },
  },
};
