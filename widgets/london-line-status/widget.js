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

// London Line Status: Tube lines with problems first, from TfL's open API.

const STATUS = "https://api.tfl.gov.uk/Line/Mode/tube/Status";
const linePage = id => `https://tfl.gov.uk/tube/route/${encodeURIComponent(id)}/`;
const STALE_MINUTES = 30; // after this, show when the status was last checked

// Each line's own colour, for the short mark that leads its row.
const LINE_COLORS = {
  bakerloo: "#B36305",
  central: "#E32017",
  circle: "#FFD300",
  district: "#00782A",
  "hammersmith-city": "#F3A9BB",
  jubilee: "#A0A5A9",
  metropolitan: "#9B0056",
  northern: both("#000000", "#8E8E93"),
  piccadilly: both("#003688", "#3A63C7"),
  victoria: "#0098D4",
  "waterloo-city": "#95CDBA",
};

// TfL severities: 10 good service, 18 no issues, 19 information, 20 closed for the night.
// The rest are problems, and a lower number is worse.
const GOOD_SEVERITIES = [10, 18, 19];
const CLOSED = 20;

const ui = designSystem("orange");

const severityRank = severity =>
  GOOD_SEVERITIES.includes(severity) ? 100 : severity === CLOSED ? 50 : Math.min(severity, 9.5);
const hasProblem = line => severityRank(line.severity) < 50;
const sentenceCase = text =>
  text ? text[0].toUpperCase() + text.slice(1).toLowerCase() : "Good service";
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

function overview(lines) {
  const problems = lines.filter(hasProblem);
  const first = problems[0];
  return {
    problems: problems.length,
    title: first ? `${plural(problems.length, "line")} disrupted` : "Good service",
    short: first ? plural(problems.length, "issue") : "All good",
    line: first ? `${first.name}: ${first.status.toLowerCase()}` : `On all ${lines.length} lines`,
  };
}

const lineMark = (line, height) =>
  Capsule({ fill: LINE_COLORS[line.id] ?? palette.tertiaryLabel, width: 6, height });

const statusText = (line, size = fontSize.body) =>
  hasProblem(line)
    ? ui.text(line.status, size, "semibold", { color: ui.accent.text, minScale: 0.8 })
    : ui.secondary(line.status, size, { minScale: 0.8 });

const lineRow = (line, height, size = fontSize.body) =>
  Link(
    line.url,
    HStack(
      { spacing: 12, height, ...fullWidth },
      lineMark(line, Math.min(32, height - 10)),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(line.name, size, "semibold"),
        statusText(line, size),
      ),
      size > fontSize.caption
        ? Icon("caret-right", {
            font: fontSize.caption,
            weight: "semibold",
            color: palette.tertiaryLabel,
            label: `Open ${line.name}`,
          })
        : null,
    ),
  );

function lineList(lines, room, height, size, withMore = true) {
  let count = ui.rowsThatFit(room, height, lines.length);
  if (withMore && count < lines.length) count = ui.rowsThatFit(room - 18, height, lines.length);
  const more = lines.length - count;
  return VStack(
    { spacing: 0, ...fullWidth },
    lines.slice(0, count).map(line => lineRow(line, height, size)),
    withMore && more > 0
      ? ui.tertiary(`${more} more lines with good service`, fontSize.caption, fullWidth)
      : null,
  );
}

// The first problem and TfL's reason for it.
function reasonPanel(lines) {
  const first = lines.find(hasProblem);
  return ui.panel(
    { spacing: 4 },
    ui.text(
      first ? `${first.name}, ${first.status.toLowerCase()}` : "No disruptions",
      fontSize.body,
      "semibold",
      {
        minScale: 0.8,
      },
    ),
    ui.secondary(
      first
        ? first.reason || "TfL gives no detail yet."
        : `Good service on all ${lines.length} lines.`,
      fontSize.body,
      { lineLimit: 3, minScale: 0.8 },
    ),
  );
}

const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const checkedLine = ctx =>
  ctx.now - ctx.state.checkedAt > STALE_MINUTES * 60000
    ? HStack(
        { spacing: 4, ...fullWidth },
        ui.tertiary("Checked"),
        Text(
          { date: ctx.state.checkedAt, style: "relative" },
          {
            font: fontSize.caption,
            color: palette.tertiaryLabel,
            lineLimit: 1,
          },
        ),
      )
    : null;

function renderSmall(lines, sum) {
  const shown = lines[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header("Tube", { icon: "train", trailing: sum.short }),
    ui.space(6),
    Capsule({ fill: LINE_COLORS[shown.id] ?? palette.tertiaryLabel, width: 32, height: 6 }),
    ui.gap(6),
    Link(
      shown.url,
      ui.text(shown.name, fontSize.title, "semibold", { lineLimit: 2, minScale: 0.8 }),
    ),
    statusText(shown),
    ui.space(4),
    ui.tertiary(
      sum.problems > 1
        ? `${sum.problems - 1} more disrupted`
        : sum.problems
          ? "Others good"
          : sum.line,
    ),
  );
}

function renderMedium(ctx, lines, sum) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 4 },
    HStack({ spacing: 8, ...fullWidth }, ui.header(sum.title, { icon: "train" }), refresh()),
    lineList(lines, ctx.height - 40 - 44, 38, fontSize.caption, false),
  );
}

function renderLarge(ctx, lines, sum) {
  const extraLarge = ctx.family === "extraLarge";
  const top = extraLarge ? 64 + 12 + 110 + 12 : 0;
  const checked = checkedLine(ctx);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    extraLarge
      ? [
          HStack(
            { spacing: 8, align: "top", ...fullWidth },
            ui.hero("Tube lines", sum.title),
            refresh(),
          ),
          ui.gap(12),
          reasonPanel(lines),
          ui.gap(12),
          ui.header(`All ${lines.length} lines`),
        ]
      : HStack({ spacing: 8, ...fullWidth }, ui.header(sum.title, { icon: "train" }), refresh()),
    ui.gap(4),
    lineList(lines, ctx.height - 40 - 44 - top - (checked ? 20 : 0), 52, fontSize.body),
    ui.space(0),
    checked,
  );
}

widget = {
  layout: 2,
  initialState: { lines: [], checkedAt: 0 },
  refreshMinutes: 15,

  async load(ctx) {
    const reply = await fetch(STATUS);
    if (!reply.ok) throw new Error(`TfL answered ${reply.status}`);
    const data = await reply.json();
    if (!Array.isArray(data) || data.length === 0)
      throw new Error("No lines in the Tube status reply");
    const lines = data
      .filter(item => typeof item?.id === "string")
      .map(item => {
        // A line can have several statuses; the worst one leads.
        const worst =
          (item.lineStatuses ?? [])
            .slice()
            .sort(
              (a, b) => severityRank(a.statusSeverity ?? 10) - severityRank(b.statusSeverity ?? 10),
            )[0] ?? {};
        return {
          id: item.id,
          name: String(item.name ?? item.id),
          severity: worst.statusSeverity ?? 10,
          status: sentenceCase(worst.statusSeverityDescription),
          reason: String(worst.reason ?? "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 240),
          url: linePage(item.id),
        };
      })
      .sort(
        (a, b) =>
          severityRank(a.severity) - severityRank(b.severity) || a.name.localeCompare(b.name),
      )
      .slice(0, 40);
    return { lines, checkedAt: ctx.now };
  },

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const lines = ctx.state.lines;
    if (lines.length === 0) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ui.empty(
          "train",
          ctx.loadError ? "No Tube status right now" : "Tube lines",
          ctx.loadError ? "Try again soon." : "Loading",
        ),
      );
    }
    const sum = overview(lines);
    if (ctx.family === "small") return renderSmall(lines, sum);
    if (ctx.family === "medium") return renderMedium(ctx, lines, sum);
    return renderLarge(ctx, lines, sum);
  },

  lockScreen: {
    circular: ctx => {
      const sum = overview(ctx.state.lines);
      return VStack(
        { spacing: 0 },
        Icon(sum.problems ? "warning" : "train", {
          font: 20,
          weight: "bold",
          label: sum.problems ? "Tube problems" : "Tube",
        }),
        Text(ctx.state.lines.length === 0 ? "-" : sum.problems ? String(sum.problems) : "OK", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
      );
    },
    rectangular: ctx => {
      const lines = ctx.state.lines;
      const sum = overview(lines);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Tube", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(lines.length ? sum.title : "Not checked yet", { font: 15, lineLimit: 1 }),
        lines.length ? Text(sum.line, { font: 15, lineLimit: 1, minScale: 0.7 }) : null,
      );
    },
    inline: ctx => {
      const lines = ctx.state.lines;
      const sum = overview(lines);
      return Text(
        lines.length === 0
          ? "Tube status"
          : sum.problems
            ? `Tube: ${plural(sum.problems, "line")} disrupted`
            : "Tube: good service",
      );
    },
  },
};
