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

// Service Status Board: the status of the services you rely on, from their Statuspage pages.
// Services with issues come first; a tap opens a service's status page.

// A name and the host of each Statuspage page. Add each host to widget.json's hosts too.
const PAGES = [
  { name: "GitHub", host: "www.githubstatus.com" },
  { name: "Cloudflare", host: "www.cloudflarestatus.com" },
  { name: "npm", host: "status.npmjs.org" },
  { name: "Vercel", host: "www.vercel-status.com" },
  { name: "Discord", host: "discordstatus.com" },
];
const REFRESH_MINUTES = 15;
const CHECKS_KEPT = 24;

const ui = designSystem("orange");
// Statuspage's indicator, worst first, in short words.
const LEVELS = {
  critical: { order: 0, words: "Critical outage" },
  major: { order: 1, words: "Major outage" },
  minor: { order: 2, words: "Minor issue" },
  maintenance: { order: 3, words: "Maintenance" },
  unknown: { order: 4, words: "Not checked" },
  none: { order: 5, words: "Normal" },
};

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const hasIssue = service => ["critical", "major", "minor"].includes(service.level);

async function checkPage(page) {
  try {
    const response = await fetch(`https://${page.host}/api/v2/status.json`);
    if (!response.ok) throw new Error(`${page.name} answered ${response.status}`);
    const indicator = (await response.json())?.status?.indicator;
    return { ...page, level: LEVELS[indicator] && indicator !== "unknown" ? indicator : "none" };
  } catch {
    return { ...page, level: "unknown" };
  }
}

function summaryOf(services) {
  const issues = services.filter(hasIssue).length;
  const upkeep = services.filter(service => service.level === "maintenance").length;
  let line = `All ${services.length} services up`;
  if (issues) line = `${services.length - issues} of ${services.length} up`;
  else if (upkeep) line = `${plural(upkeep, "service")} in maintenance`;
  return { issues, title: issues ? plural(issues, "issue") : "All normal", line };
}

function statusBadge(service) {
  if (hasIssue(service)) return ui.badge("warning", `${service.name}, issue`);
  if (service.level === "maintenance") return ui.badge("wrench", `${service.name}, maintenance`);
  if (service.level === "unknown")
    return ui.badge("question", `${service.name}, not checked`, { done: true });
  return ui.badge("check", `${service.name}, normal`, { done: true });
}

const levelWords = (service, size = fontSize.body) =>
  ui.text(LEVELS[service.level].words, size, hasIssue(service) ? "semibold" : "regular", {
    color: hasIssue(service) ? ui.accent.text : palette.secondaryLabel,
    fixedSize: true,
  });

const pageLink = service => `https://${service.host}`;

const serviceRow = (service, height) =>
  Link(
    pageLink(service),
    HStack(
      { spacing: 12, height, ...fullWidth },
      statusBadge(service),
      ui.text(service.name, fontSize.body, "semibold", fullWidth),
      levelWords(service),
    ),
  );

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

// The last checks, oldest at the left: a full dot where a check found an issue.
function checkStrip(ctx) {
  const history = ctx.state.history ?? [];
  const withIssues = history.filter(count => count > 0).length;
  const data = Array.from({ length: CHECKS_KEPT }, (_, index) => {
    const count = history[index - (CHECKS_KEPT - history.length)];
    if (count === undefined) return null;
    return count > 0 ? 1 : 0.2;
  });
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(`Last ${plural(history.length, "check")}`, fontSize.title, "semibold", fullWidth),
      ui.secondary(`${withIssues} with issues`, fontSize.body, plain),
    ),
    Dots({
      data,
      columns: CHECKS_KEPT,
      gap: 0.3,
      color: ui.accent.fill,
      maxWidth: "infinity",
      height: Math.ceil((ctx.width - 40) / CHECKS_KEPT),
      label: `${plural(withIssues, "check")} with issues of the last ${history.length}`,
    }),
    ui.tertiary("Oldest at the left, newest at the right", fontSize.caption, fullWidth),
  );
}

function headline(ctx, summary) {
  const stale = ctx.now - ctx.state.loadedAt > 2 * REFRESH_MINUTES * 60000;
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary("Services", fontSize.body, fullWidth),
      refreshButton,
    ),
    ui.text(summary.title, fontSize.hero, "bold", {
      color: summary.issues ? ui.accent.text : palette.label,
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.8,
    }),
    stale
      ? HStack(
          { spacing: 4, ...fullWidth },
          ui.secondary("Checked", fontSize.body, plain),
          Text(
            { date: ctx.state.loadedAt, style: "relative" },
            { font: fontSize.body, color: palette.secondaryLabel, lineLimit: 1 },
          ),
        )
      : ui.secondary(summary.line, fontSize.body, { padding: { top: 2 } }),
  );
}

function renderSmall(ctx, services, summary) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(summary.issues ? summary.title : "All OK", { icon: "pulse" }),
    List(
      { id: "services", spacing: 0 },
      services.map(service =>
        VStack(
          { align: "leading", spacing: 4, height: ctx.height - 40 - 24, ...fullWidth },
          ui.gap(4),
          statusBadge(service),
          ui.space(0),
          Link(
            pageLink(service),
            ui.text(service.name, 20, "bold", { minScale: 0.8, ...fullWidth }),
          ),
          levelWords(service),
        ),
      ),
    ),
  );
}

function renderTall(ctx, services, summary) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 95 - 16 - (extraLarge ? 97 : 0) - 24;
  const rowHeight = Math.min(
    56,
    Math.floor(room / Math.max(1, Math.min(services.length, Math.floor(room / 36)))),
  );
  return VStack(
    { ...ui.root, spacing: 0 },
    headline(ctx, summary),
    ui.gap(16),
    extraLarge ? [checkStrip(ctx), ui.gap(16)] : null,
    ui.header("By service", { icon: "list" }),
    List(
      { id: "services", spacing: 0 },
      services.map(service => serviceRow(service, rowHeight)),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { services: [], history: [], loadedAt: 0 },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const services = await Promise.all(PAGES.map(checkPage));
    if (services.every(service => service.level === "unknown"))
      throw new Error("No status page answered");
    services.sort((a, b) => LEVELS[a.level].order - LEVELS[b.level].order);
    ctx.state.services = services;
    ctx.state.history = [...(ctx.state.history ?? []), services.filter(hasIssue).length].slice(
      -CHECKS_KEPT,
    );
    ctx.state.loadedAt = ctx.now;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const services = ctx.state.services ?? [];
    if (!services.length) {
      return VStack(
        { ...ui.root, spacing: 8 },
        ctx.loadError
          ? ui.empty("cloud-slash", "No status now", "The status pages didn't answer")
          : ui.empty("pulse", "Service status", "One moment"),
        ctx.family === "small" ? null : refreshButton,
      );
    }
    const summary = summaryOf(services);
    if (ctx.family === "small") return renderSmall(ctx, services, summary);
    if (ctx.family === "medium") {
      return VStack(
        { ...ui.root, spacing: 0 },
        ui.header(summary.title, { icon: "pulse", trailing: refreshButton }),
        List(
          { id: "services", spacing: 0 },
          services.map(service => serviceRow(service, Math.floor((ctx.height - 40 - 40) / 2))),
        ),
      );
    }
    return renderTall(ctx, services, summary);
  },

  lockScreen: {
    circular(ctx) {
      const services = ctx.state.services ?? [];
      const { issues } = summaryOf(services);
      let value = issues ? String(issues) : "OK";
      if (!services.length) value = "-";
      return VStack(
        { spacing: 0 },
        Icon(issues ? "warning" : "check", {
          font: 20,
          weight: "bold",
          label: issues ? "Issues" : "All normal",
        }),
        Text(value, { font: 15, weight: "semibold", minScale: 0.6 }),
      );
    },
    rectangular(ctx) {
      const services = ctx.state.services ?? [];
      const summary = summaryOf(services);
      const first = services.find(hasIssue);
      let line = services.length ? summary.line : "-";
      if (first) line = `${first.name}: ${LEVELS[first.level].words}`;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Services", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(services.length ? summary.title : "Not checked yet", { font: 15, lineLimit: 1 }),
        Text(line, { font: 15, color: palette.secondaryLabel, lineLimit: 1 }),
      );
    },
    inline(ctx) {
      const services = ctx.state.services ?? [];
      const { issues } = summaryOf(services);
      if (!services.length) return Text("Services");
      return Text(issues ? `Services: ${plural(issues, "issue")}` : "Services all normal");
    },
  },
};
