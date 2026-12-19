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

// Latest Release Watch: the newest release of one GitHub project, its date, and which part of
// the version moved. A tap opens the release notes.

const REPO = "nodejs/node"; // the project to follow, as owner/repo, with at least one release
const API = `https://api.github.com/repos/${REPO}/releases/latest`;
const PROJECT = REPO.split("/")[1];
const DAY = 86400000;

const ui = designSystem("blue");

const dayNumber = (ms, timeZone) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(ms);
  const value = type => Number(parts.find(part => part.type === type).value);
  return Date.UTC(value("year"), value("month") - 1, value("day")) / DAY;
};

function ageText(ctx, release) {
  if (release.at === null) return "Date unknown";
  const days = dayNumber(ctx.now, ctx.timeZone) - dayNumber(release.at, ctx.timeZone);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

const dateText = (ctx, release) =>
  release.at === null
    ? ""
    : new Intl.DateTimeFormat(ctx.locale, {
        weekday: "short",
        month: "short",
        day: "numeric",
        timeZone: ctx.timeZone,
      }).format(release.at);

// Markdown links, bold and code marks out, spaces squeezed.
const plainText = text =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*`\\#]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// The first paragraph of the notes that reads as prose, not a heading or a list.
const firstParagraph = body =>
  body
    .split(/\r?\n\s*\r?\n/)
    .map(paragraph => paragraph.trim())
    .find(paragraph => paragraph.length > 20 && !/^[#*\-|<>]/.test(paragraph)) ?? "";

// [major, minor, patch] from a tag like v25.3.0, and which of them moved.
function version(release) {
  const match = release.tag.match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!match) return null;
  const numbers = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
  const moved = numbers[2] !== 0 ? 2 : numbers[1] !== 0 ? 1 : 0;
  return { numbers, moved };
}

function kindText(release) {
  const parts = version(release);
  const kind = parts ? `${["Major", "Minor", "Patch"][parts.moved]} release` : "Release";
  return release.prerelease ? `Pre-release, ${kind.toLowerCase()}` : kind;
}

const changesText = count => `${count} ${count === 1 ? "change" : "changes"}`;

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// The tag as a link to the release, over its age and date.
const tagBlock = (ctx, release, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    Link(
      release.url,
      ui.text(release.tag, size, "bold", {
        color: ui.accent.text,
        accentable: true,
        minScale: 0.6,
      }),
    ),
    ui.secondary(ageText(ctx, release)),
    ui.tertiary(dateText(ctx, release)),
  );

// The version as three tiles. The part that moved is filled and outlined, so it doesn't rest
// on colour alone.
function versionTiles(release, height) {
  const parts = version(release);
  if (!parts) return null;
  return HStack(
    { spacing: 8, ...fullWidth },
    ["Major", "Minor", "Patch"].map((name, index) => {
      const isMoved = index === parts.moved;
      return VStack(
        {
          align: "leading",
          spacing: 2,
          padding: 12,
          height,
          maxWidth: "infinity",
          cornerRadius: 12,
          background: isMoved
            ? { color: ui.accent.fill, opacity: 0.18 }
            : { color: palette.label, opacity: 0.06 },
          ...(isMoved ? { border: { color: ui.accent.fill, width: 2 } } : {}),
          label: `${name} ${parts.numbers[index]}${isMoved ? ", new" : ""}`,
        },
        ui.secondary(name, fontSize.caption),
        ui.space(),
        ui.text(parts.numbers[index], fontSize.number, "bold", {
          color: isMoved ? ui.accent.text : palette.label,
        }),
      );
    }),
  );
}

const facts = release =>
  HStack(
    { spacing: 8, ...fullWidth },
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.tertiary("Kind"),
      ui.text(kindText(release), fontSize.body, "semibold"),
    ),
    VStack(
      { align: "trailing", spacing: 2 },
      ui.tertiary("Notes"),
      ui.text(changesText(release.changes), fontSize.body, "semibold"),
    ),
  );

const notes = release =>
  release.summary
    ? ui.panel(
        { maxHeight: "infinity", frameAlign: "topLeading" },
        ui.secondary("From the notes", fontSize.caption),
        ui.text(release.summary, fontSize.body, "regular", { lineLimit: 6 }),
      )
    : ui.space();

const top = (title, withRefresh) =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.header(title, { icon: "tag" }),
    withRefresh ? refreshButton() : null,
  );

function renderLarge(ctx, release) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    top(REPO, true),
    ui.gap(4),
    tagBlock(ctx, release, fontSize.hero),
    ui.gap(12),
    versionTiles(release, extraLarge ? 120 : 72),
    ui.gap(12),
    facts(release),
    extraLarge ? [ui.gap(12), notes(release)] : null,
    ui.space(12),
    ui.linkButton(release.url, "Release notes", { icon: "arrow-square-out" }),
  );
}

widget = {
  layout: 2,
  initialState: { release: null },
  refreshMinutes: 60,

  async load() {
    const response = await fetch(API, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const reply = await response.json();
    if (!reply?.tag_name) throw new Error("No release in the reply");
    const body = String(reply.body ?? "");
    const at = Date.parse(reply.published_at ?? reply.created_at);
    // Only open github.com pages, whatever the reply says.
    const url = /^https:\/\/github\.com\//.test(reply.html_url ?? "")
      ? reply.html_url
      : `https://github.com/${REPO}/releases`;
    return {
      release: {
        tag: String(reply.tag_name).slice(0, 40),
        at: Number.isNaN(at) ? null : at,
        prerelease: Boolean(reply.prerelease),
        changes: body.split(/\r?\n/).filter(line => /^\s*[*-]\s+\S/.test(line)).length,
        summary: plainText(firstParagraph(body)).slice(0, 400),
        url,
      },
    };
  },

  // Draw again after each of the next midnights, so the age moves on.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const value = type => Number(parts.find(part => part.type === type).value);
    const sinceMidnight = (value("hour") * 3600 + value("minute") * 60 + value("second")) * 1000;
    const midnight = ctx.now - (ctx.now % 1000) - sinceMidnight + DAY + 1000;
    return [0, 1, 2].map(days => ({ at: midnight + days * DAY, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const release = ctx.state.release;
    if (!release) {
      return VStack(
        { ...ui.root, spacing: 0 },
        top(ctx.family === "small" ? PROJECT : REPO, ctx.family !== "small"),
        ctx.loadError
          ? ui.empty("wifi-slash", "Not loaded", "It tries again soon")
          : ui.empty("tag", "Newest release", "One moment"),
      );
    }
    if (ctx.family === "small") {
      return VStack(
        { ...ui.root, spacing: 0 },
        top(PROJECT, false),
        ui.space(8),
        tagBlock(ctx, release, fontSize.number),
      );
    }
    if (ctx.family === "medium") {
      return VStack(
        { ...ui.root, spacing: 0 },
        top(REPO, true),
        ui.space(6),
        HStack(
          { spacing: 16, align: "bottom", ...fullWidth },
          tagBlock(ctx, release, fontSize.number),
          VStack(
            { align: "trailing", spacing: 6 },
            ui.chip(kindText(release)),
            ui.tertiary(changesText(release.changes)),
          ),
        ),
      );
    }
    return renderLarge(ctx, release);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("tag", { font: 17, label: "Newest release" }),
        Text(ctx.state.release?.tag ?? "–", { font: 13, weight: "semibold", minScale: 0.5 }),
      ),
    rectangular(ctx) {
      const release = ctx.state.release;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("tag", { font: 14, style: "fill" }),
          Text(PROJECT, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(release ? release.tag : "No release yet", { font: 15, lineLimit: 1 }),
        Text(release ? ageText(ctx, release) : "Newest release", { font: 15, lineLimit: 1 }),
      );
    },
    inline: ctx =>
      Text(ctx.state.release ? `${PROJECT} ${ctx.state.release.tag}` : `${PROJECT} release`),
  },
};
