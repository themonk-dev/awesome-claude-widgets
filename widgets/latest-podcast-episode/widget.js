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

// Latest Podcast Episode: the newest episode of one show, when it came out and how long it runs.
// A tap opens it in Apple Podcasts.

// The show's Apple Podcasts id: the number after "id" in its podcasts.apple.com link.
const SHOW_ID = 1200361736;
const SHOW_NAME = "The Daily"; // shown before the first load
const DAY = 86400000;

const ui = designSystem("purple");

const API = `https://itunes.apple.com/lookup?id=${SHOW_ID}&entity=podcastEpisode&limit=5`;
const SHOW_URL = `https://podcasts.apple.com/podcast/id${SHOW_ID}`;

// A calendar day in the time zone as a whole number, to count days between two moments.
function dayNumber(ms, timeZone) {
  const [year, month, day] = new Date(ms)
    .toLocaleDateString("en-CA", { timeZone })
    .split("-")
    .map(Number);
  return Date.UTC(year, month - 1, day) / DAY;
}

const daysOld = (ctx, episode) =>
  dayNumber(ctx.now, ctx.timeZone) - dayNumber(episode.at, ctx.timeZone);

const dateOf = (ctx, ms) =>
  new Date(ms).toLocaleDateString(ctx.locale, {
    timeZone: ctx.timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  });

// Today, Yesterday, 3 days ago, or the date after a week.
function ageOf(ctx, episode) {
  const days = daysOld(ctx, episode);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return days < 7 ? `${days} days ago` : dateOf(ctx, episode.at);
}

function lengthOf(episode) {
  const minutes = episode.minutes;
  if (!minutes) return "";
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
}

const metaLine = (ctx, episode) =>
  [ageOf(ctx, episode), lengthOf(episode)].filter(Boolean).join(", ");

const plainText = value =>
  String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Whole sentences from the start of a text, up to about `limit` characters.
function opening(value, limit) {
  const sentences = value.match(/[^.!?]+[.!?]+["')]*\s*/g) ?? [value];
  let kept = "";
  for (const sentence of sentences) {
    if ((kept + sentence).length > limit) break;
    kept += sentence;
  }
  return kept.trim();
}

// Only open links on Apple Podcasts; anything else opens the show.
const safeLink = url => (/^https:\/\/podcasts\.apple\.com\//.test(url ?? "") ? url : SHOW_URL);

function readEpisodes(results) {
  return results
    .filter(item => item.wrapperType === "podcastEpisode" && item.trackName && item.releaseDate)
    .sort((a, b) => Date.parse(b.releaseDate) - Date.parse(a.releaseDate))
    .slice(0, 5)
    .map(item => ({
      title: plainText(item.trackName).slice(0, 120),
      at: Date.parse(item.releaseDate),
      minutes: Math.round((Number(item.trackTimeMillis) || 0) / 60000),
      url: safeLink(item.trackViewUrl),
      about: plainText(item.shortDescription || item.description).slice(0, 600),
    }));
}

const showName = ctx => ctx.state.show || SHOW_NAME;

const showRow = (ctx, trailing) =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.badge("microphone", "Podcast"),
    ui.secondary(showName(ctx), fontSize.body, { minScale: 0.8, ...fullWidth }),
    trailing ?? null,
  );

const refreshButton = () =>
  ui.iconButton("refresh", { icon: "arrows-clockwise", label: "Refresh" });

// The title over its age and length. A tap opens the episode.
const titleBlock = (ctx, episode, size, lines) =>
  Link(
    episode.url,
    VStack(
      { align: "leading", spacing: 6, ...fullWidth },
      ui.text(episode.title, size, "bold", { lineLimit: lines, minScale: 0.7, ...fullWidth }),
      ui.secondary(metaLine(ctx, episode), fontSize.body, { minScale: 0.8 }),
    ),
  );

// One capsule per recent episode, as tall as it is long, the newest in full colour.
function lengths(ctx, episodes, height, width) {
  const oldestFirst = episodes.slice(0, 5).reverse();
  return ui.columns(
    oldestFirst.map(episode => episode.minutes),
    {
      max: Math.max(1, ...oldestFirst.map(episode => episode.minutes)),
      height,
      width,
      current: oldestFirst.length - 1,
      labels: oldestFirst.map(episode =>
        new Date(episode.at).toLocaleDateString(ctx.locale, {
          timeZone: ctx.timeZone,
          weekday: "narrow",
        }),
      ),
      names: oldestFirst.map(
        episode => `${dateOf(ctx, episode.at)}, ${lengthOf(episode) || "no length"}`,
      ),
    },
  );
}

function aboutPanel(episode, lines) {
  const words = opening(episode.about, lines * 40);
  if (!words) return null;
  return ui.panel(
    { padding: 12 },
    ui.secondary("About this episode"),
    ui.text(words, fontSize.body, "regular", { lineLimit: lines, ...fullWidth }),
  );
}

const playButton = episode => ui.linkButton(episode.url, "Play episode", { icon: "play" });

function renderSmall(ctx, episode) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      Link(
        episode.url,
        Icon("play", {
          label: "Play episode",
          font: fontSize.body,
          style: "fill",
          color: palette.background,
          width: 32,
          height: 32,
          background: palette.label,
          clip: "circle",
        }),
      ),
      ui.secondary(showName(ctx), fontSize.body, { minScale: 0.8, ...fullWidth }),
    ),
    ui.space(8),
    titleBlock(ctx, episode, fontSize.title, 3),
  );
}

function renderMedium(ctx, episodes) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    showRow(ctx, refreshButton()),
    ui.space(8),
    HStack(
      { spacing: 16, align: "bottom", ...fullWidth },
      titleBlock(ctx, episodes[0], 20, 2),
      VStack({ width: 120 }, lengths(ctx, episodes, 50, 16)),
    ),
  );
}

function renderLarge(ctx, episodes) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    showRow(ctx, refreshButton()),
    ui.gap(12),
    titleBlock(ctx, episodes[0], extraLarge ? fontSize.hero : fontSize.number, 3),
    ui.gap(16),
    extraLarge
      ? [ui.text("Recent lengths", fontSize.title, "semibold", fullWidth), ui.gap(8)]
      : null,
    lengths(ctx, episodes, extraLarge ? 64 : 44, 12),
    extraLarge ? [ui.gap(16), aboutPanel(episodes[0], 5)] : null,
    ui.space(12),
    playButton(episodes[0]),
  );
}

widget = {
  layout: 2,
  initialState: { show: null, episodes: [] },
  refreshMinutes: 120,

  async load(ctx) {
    const reply = await fetch(API);
    if (!reply.ok) throw new Error(`Episode lookup failed (${reply.status})`);
    const results = (await reply.json())?.results;
    const list = Array.isArray(results) ? results : [];
    const show = list.find(item => item.kind === "podcast");
    ctx.state.show = plainText(show?.collectionName).slice(0, 60) || null;
    ctx.state.episodes = readEpisodes(list);
  },

  // The age line moves on at midnight, so draw the next few midnights ahead.
  timeline(ctx) {
    const today = dayNumber(ctx.now, ctx.timeZone);
    const entries = [];
    for (let at = ctx.now - (ctx.now % 3600000) + 3600000; entries.length < 3; at += 3600000) {
      if (dayNumber(at, ctx.timeZone) > today + entries.length)
        entries.push({ at: at + 1000, state: {} });
    }
    return entries;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const episodes = ctx.state.episodes;
    if (episodes.length === 0) {
      return VStack(
        ui.root,
        ui.empty(
          "microphone",
          ctx.loadError ? "Couldn't load episodes" : "No episode yet",
          ctx.loadError ? "Tries again soon" : showName(ctx),
        ),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, episodes[0]);
    if (ctx.family === "medium") return renderMedium(ctx, episodes);
    return renderLarge(ctx, episodes);
  },

  lockScreen: {
    circular: ctx => {
      const episode = ctx.state.episodes[0];
      const days = episode ? daysOld(ctx, episode) : null;
      return VStack(
        { spacing: 0 },
        Icon("microphone", { font: 17, label: "Newest episode" }),
        Text(episode ? (days <= 0 ? "Today" : `${days}d`) : "None", {
          font: 13,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.5,
        }),
      );
    },
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("microphone", { font: 14, style: "fill" }),
          Text(showName(ctx), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        ),
        Text(ctx.state.episodes[0]?.title ?? "No episode yet", {
          font: 15,
          lineLimit: 2,
          minScale: 0.6,
        }),
      ),
    inline: ctx => {
      const episode = ctx.state.episodes[0];
      return Text(episode ? `${showName(ctx)}, ${ageOf(ctx, episode)}` : showName(ctx));
    },
  },
};
