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

// Fresh CVEs: the newest CVEs for one product from CIRCL's Vulnerability-Lookup, with score,
// short summary and date. A tap on a CVE opens its page there.

const VENDOR = "openssl"; // vendor as the CVE list writes it
const PRODUCT = "openssl"; // product as the CVE list writes it
const NAME = "OpenSSL"; // name to show
const NEW_DAYS = 30; // days that count as new
const DAY = 86400000;

const ui = designSystem("red");

const API =
  "https://cve.circl.lu/api/vulnerability/" +
  `?vendor=${encodeURIComponent(VENDOR)}&product=${encodeURIComponent(PRODUCT)}` +
  "&source=cvelistv5&per_page=8";

const LEVELS = [
  ["Critical", 9],
  ["High", 7],
  ["Medium", 4],
  ["Low", 0.1],
];

const levelOf = score =>
  score === null ? "No score" : (LEVELS.find(([, min]) => score >= min)?.[0] ?? "None");

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

const dateOf = (ctx, ms) =>
  new Date(ms).toLocaleDateString(ctx.locale, {
    timeZone: ctx.timeZone,
    day: "numeric",
    month: "short",
  });

const isNew = (ctx, cve) => ctx.now - cve.at < NEW_DAYS * DAY;
const newOnes = ctx => ctx.state.list.filter(cve => isNew(ctx, cve));

// The first CVSS base score in the record, from the CNA or an ADP, newest CVSS version first.
function scoreOf(record) {
  const containers = record.containers ?? {};
  const metrics = [
    ...(containers.cna?.metrics ?? []),
    ...(containers.adp ?? []).flatMap(adp => adp.metrics ?? []),
  ];
  for (const metric of metrics) {
    for (const version of ["cvssV4_0", "cvssV3_1", "cvssV3_0"]) {
      const score = metric?.[version]?.baseScore;
      if (typeof score === "number") return score;
    }
  }
  return null;
}

// The first sentence of the English description.
function summaryOf(record) {
  const descriptions = record.containers?.cna?.descriptions ?? [];
  const english = descriptions.find(item => String(item.lang).startsWith("en")) ?? descriptions[0];
  const words = String(english?.value ?? "")
    .replace(/\s+/g, " ")
    .trim();
  const end = words.search(/\.\s/);
  return (end > 0 ? words.slice(0, end + 1) : words) || "No description yet.";
}

function readCve(record) {
  const meta = record.cveMetadata;
  return {
    id: meta.cveId,
    at: Date.parse(meta.datePublished ?? meta.dateUpdated ?? "") || 0,
    score: scoreOf(record),
    summary: summaryOf(record),
    url: `https://cve.circl.lu/vuln/${encodeURIComponent(meta.cveId)}`,
  };
}

// The score in a capsule: in the accent from 7 up, grey below, a dash with no score.
function scoreChip(cve) {
  const high = cve.score !== null && cve.score >= 7;
  return ui.chip(cve.score === null ? "None" : cve.score.toFixed(1), {
    width: 48,
    ...(high ? {} : { color: palette.label, background: { color: palette.label, opacity: 0.08 } }),
  });
}

const levelLine = (ctx, cve) => `${levelOf(cve.score)}, ${dateOf(ctx, cve.at)}`;

const shortRow = (ctx, cve) =>
  Link(cve.url, ui.row(cve.id, { lead: scoreChip(cve), detail: levelLine(ctx, cve) }));

const longRow = (ctx, cve) =>
  Link(
    cve.url,
    VStack(
      { align: "leading", spacing: 4, height: 64, ...fullWidth },
      HStack(
        { spacing: 8, ...fullWidth },
        scoreChip(cve),
        ui.text(cve.id, fontSize.caption, "semibold", fullWidth),
        ui.tertiary(dateOf(ctx, cve.at)),
      ),
      ui.secondary(cve.summary, fontSize.caption, { lineLimit: 2, ...fullWidth }),
    ),
  );

const refreshButton = () =>
  ui.iconButton("refresh", { icon: "arrows-clockwise", label: "Refresh" });

const titleRow = title =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.header(title, { icon: "shield-warning" }),
    refreshButton(),
  );

// How many new CVEs fall in each level.
const tally = ctx =>
  HStack(
    { spacing: 8, ...fullWidth },
    LEVELS.map(([level]) => {
      const count = newOnes(ctx).filter(cve => levelOf(cve.score) === level).length;
      const loud = count > 0 && (level === "Critical" || level === "High");
      return ui.panel(
        { padding: 8 },
        ui.secondary(level, fontSize.caption),
        ui.text(count, fontSize.title, "bold", { color: loud ? ui.accent.text : palette.label }),
      );
    }),
  );

function renderSmall(ctx, list) {
  const newest = list[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.hero(NAME, plural(newOnes(ctx).length, "new CVE")),
    ui.space(8),
    Link(
      newest.url,
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        HStack(
          { spacing: 6, ...fullWidth },
          scoreChip(newest),
          ui.secondary(levelOf(newest.score), fontSize.caption),
        ),
        ui.text(newest.id, fontSize.caption, "semibold", { minScale: 0.7, ...fullWidth }),
      ),
    ),
  );
}

function renderMedium(ctx, list) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    titleRow(`${NAME} CVEs`),
    ui.gap(4),
    list.slice(0, 2).map(cve => shortRow(ctx, cve)),
    ui.space(),
  );
}

function renderLarge(ctx, list) {
  const extraLarge = ctx.family === "extraLarge";
  const top = extraLarge ? 44 + 90 + 70 : 44;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    titleRow(`${NAME} CVEs`),
    extraLarge
      ? [
          ui.gap(8),
          ui.hero(`Last ${NEW_DAYS} days`, plural(newOnes(ctx).length, "new CVE")),
          ui.gap(12),
          tally(ctx),
          ui.gap(12),
        ]
      : ui.gap(8),
    list
      .slice(0, ui.rowsThatFit(ctx.height - 40 - top, 72))
      .map(cve => [longRow(ctx, cve), ui.gap(8)]),
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { list: [], checked: false },
  refreshMinutes: 360,

  async load(ctx) {
    const reply = await fetch(API);
    if (!reply.ok) throw new Error(`CVE list failed (${reply.status})`);
    const records = await reply.json();
    if (!Array.isArray(records)) throw new Error("The CVE list reply isn't a list");
    ctx.state.list = records
      .filter(record => record?.cveMetadata?.cveId)
      .map(readCve)
      .sort((a, b) => b.at - a.at)
      .slice(0, 8);
    ctx.state.checked = true;
  },

  // The count of new CVEs drops as old ones age out, so draw again at the next midnights.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const part = type => Number(parts.find(item => item.type === type).value);
    const sinceMidnight = ((part("hour") * 60 + part("minute")) * 60 + part("second")) * 1000;
    const midnight = ctx.now - (ctx.now % 1000) - sinceMidnight + DAY;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY + 1000, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const list = ctx.state.list;
    if (list.length === 0) {
      let note = "Loading";
      if (ctx.loadError) note = "No CVE list right now";
      else if (ctx.state.checked) note = "None listed yet";
      return VStack(ui.root, ui.empty("shield-check", `${NAME} CVEs`, note));
    }
    if (ctx.family === "small") return renderSmall(ctx, list);
    if (ctx.family === "medium") return renderMedium(ctx, list);
    return renderLarge(ctx, list);
  },

  lockScreen: {
    circular: ctx => {
      const newest = ctx.state.list[0];
      return VStack(
        { spacing: 0 },
        Icon("shield-warning", { font: 20, weight: "bold", label: "Newest CVE" }),
        Text(typeof newest?.score === "number" ? newest.score.toFixed(1) : "None", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const newest = ctx.state.list[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${NAME} CVEs`, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(newest ? newest.id : "Not checked yet", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(newest ? levelLine(ctx, newest) : "", { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => Text(`${NAME}: ${plural(newOnes(ctx).length, "new CVE")}`),
  },
};
