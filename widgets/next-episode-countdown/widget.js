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

// Next Episode Countdown: days to the next episode of one TV show, with its air time.

const SHOW = "The Simpsons"; // the show's name as written on tvmaze.com
const API =
  "https://api.tvmaze.com/singlesearch/shows?q=" +
  encodeURIComponent(SHOW) +
  "&embed%5B%5D=nextepisode&embed%5B%5D=previousepisode";
const SITE = "https://www.tvmaze.com/";
const CREDIT = "Data by TVmaze"; // TVmaze data is CC BY-SA and asks for credit
const MINUTE = 60000;
const DAY = 86400000;

const ui = designSystem("blue");

function zoneParts(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const out = {};
  for (const { type, value } of format.formatToParts(ms)) {
    if (type !== "literal") out[type] = Number(value);
  }
  return out;
}

// Whole days since 1970 for the calendar day a moment falls on in the zone.
const dayIndex = (ms, timeZone) => {
  const { year, month, day } = zoneParts(ms, timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
};
const dayText = (ctx, day, options) =>
  new Date(day * DAY).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });
const clockText = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });
const days = count => `${count} ${count === 1 ? "day" : "days"}`;
const siteLink = value =>
  typeof value === "string" && value.startsWith(SITE) && !/[\s\\]/.test(value) ? value : null;

function readEpisode(episode) {
  const at = Date.parse(episode?.airstamp ?? "");
  if (Number.isNaN(at)) return null;
  return {
    name: String(episode.name ?? "Episode").slice(0, 80),
    season: Number.isInteger(episode.season) ? episode.season : null,
    number: Number.isInteger(episode.number) ? episode.number : null,
    at,
    minutes: Number(episode.runtime) || 30,
  };
}

const show = ctx => ctx.state.show;
// The next episode, until it has finished airing.
const upcoming = ctx => {
  const next = show(ctx)?.next;
  return next && next.at + next.minutes * MINUTE > ctx.now ? next : null;
};
const code = episode =>
  episode.season !== null && episode.number !== null
    ? `S${episode.season} E${episode.number}`
    : "Special";
const onAir = (ctx, episode) => episode.at <= ctx.now;
const daysAway = (ctx, episode) =>
  dayIndex(episode.at, ctx.timeZone) - dayIndex(ctx.now, ctx.timeZone);
const showPage = ctx => show(ctx)?.url ?? SITE;
const airTime = (ctx, episode, options = { weekday: "short", month: "short", day: "numeric" }) =>
  `${dayText(ctx, dayIndex(episode.at, ctx.timeZone), options)}, ${clockText(ctx, episode.at)}`;

function whenText(ctx, episode) {
  if (onAir(ctx, episode)) return "On air now";
  const away = daysAway(ctx, episode);
  if (away === 0) return "Tonight";
  if (away === 1) return "Tomorrow";
  return days(away);
}

// Under a day to go, a live countdown; otherwise the days in words.
function countdown(ctx, episode, size) {
  if (onAir(ctx, episode) || episode.at - ctx.now >= DAY) {
    return ui.text(whenText(ctx, episode), size, "bold", {
      color: ui.accent.text,
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.7,
    });
  }
  return ui.timer(episode.at, { size });
}

// The ring fills over the week before the episode.
const weekRing = (ctx, episode, diameter) =>
  ui.ring(
    diameter,
    onAir(ctx, episode) ? 1 : 1 - Math.min(daysAway(ctx, episode), 7) / 7,
    ui.icon(
      "television-simple",
      diameter >= 100 ? fontSize.hero : fontSize.number,
      "Week before the episode",
    ),
  );

// A 32 pt round target, so the small glyph is easy to tap.
const refreshButton = Button(
  { action: "refresh" },
  ZStack(
    { width: 32, height: 32 },
    Circle({ fill: palette.label, opacity: 0.06 }),
    Icon("arrow-clockwise", {
      font: fontSize.caption,
      weight: "semibold",
      color: palette.secondaryLabel,
      label: "Refresh",
    }),
  ),
);

function waiting(ctx) {
  const found = show(ctx);
  if (!found && ctx.loadError) return ui.empty("cloud-slash", SHOW, "TVmaze didn't answer");
  if (!found) return ui.empty("television-simple", SHOW, "Loading the show");
  return ui.empty(
    "television-simple",
    found.name,
    found.status === "Ended" ? "The show has ended" : "No new episode date yet",
  );
}

const lastAired = (ctx, previous) =>
  previous
    ? VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.secondary("Last aired"),
        ui.text(previous.name, fontSize.body, "semibold", { minScale: 0.8 }),
        ui.secondary(
          `${code(previous)}, ${dayText(ctx, dayIndex(previous.at, ctx.timeZone), { month: "short", day: "numeric" })}`,
        ),
      )
    : null;

// The 7 days from today, the air day filled.
function weekStrip(ctx, episode) {
  const first = dayIndex(ctx.now, ctx.timeZone);
  const airDay = dayIndex(episode.at, ctx.timeZone);
  return HStack(
    { spacing: 0, ...fullWidth },
    Array.from({ length: 7 }, (_, index) => {
      const day = first + index;
      const air = day === airDay;
      return [
        index > 0 ? ui.space(4) : null,
        VStack(
          { spacing: 6 },
          ui.tertiary(dayText(ctx, day, { weekday: "short" }), fontSize.caption, {
            color: air ? palette.label : palette.tertiaryLabel,
          }),
          ZStack(
            { width: 32, height: 32 },
            Circle({ fill: air ? ui.accent.fill : ui.track, accentable: air }),
            ui.text(dayText(ctx, day, { day: "numeric" }), fontSize.body, "semibold", {
              color: air ? palette.background : palette.label,
              label: air ? "Air day" : dayText(ctx, day, { weekday: "long" }),
            }),
          ),
        ),
      ];
    }),
  );
}

const info = (ctx, episode, size) =>
  Link(
    showPage(ctx),
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      ui.secondary(`${show(ctx).name}, ${code(episode)}`, fontSize.body, { minScale: 0.8 }),
      countdown(ctx, episode, size),
      ui.text(episode.name, fontSize.body, "semibold", { minScale: 0.8 }),
      ui.text(airTime(ctx, episode), fontSize.body, "regular", { color: ui.accent.text }),
    ),
  );

function renderSmall(ctx, episode) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    Link(showPage(ctx), ui.text(show(ctx).name, fontSize.body, "semibold", { minScale: 0.8 })),
    ui.gap(4),
    countdown(ctx, episode, fontSize.number),
    ui.space(4),
    ui.secondary(episode.name, fontSize.body, { minScale: 0.8 }),
    ui.text(airTime(ctx, episode, { weekday: "short" }), fontSize.body, "regular", {
      color: ui.accent.text,
    }),
  );
}

function renderMedium(ctx, episode) {
  return HStack(
    { ...ui.root, spacing: 12 },
    info(ctx, episode, fontSize.number),
    VStack(
      { spacing: 4, align: "trailing", maxHeight: "infinity" },
      refreshButton,
      ui.space(0),
      weekRing(ctx, episode, 80),
    ),
  );
}

function renderLarge(ctx, episode) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      info(ctx, episode, fontSize.hero),
      refreshButton,
    ),
    ui.space(16),
    HStack(
      { spacing: 16, ...fullWidth },
      weekRing(ctx, episode, extraLarge ? 112 : 88),
      lastAired(ctx, show(ctx).previous),
    ),
    ui.space(16),
    extraLarge
      ? [
          ui.text("Next 7 days", fontSize.body, "semibold", fullWidth),
          ui.gap(8),
          weekStrip(ctx, episode),
          ui.space(16),
        ]
      : null,
    HStack(
      { spacing: 8, ...fullWidth },
      ui.linkButton(showPage(ctx), "Open the show page", { icon: "television-simple" }),
      ui.space(4),
      ui.tertiary(CREDIT),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { show: null },
  refreshMinutes: 360,

  async load(ctx) {
    const reply = await fetch(API);
    if (!reply.ok) throw new Error(`TVmaze answered ${reply.status}`);
    const found = await reply.json();
    if (!found?.name) throw new Error("TVmaze sent no show");
    ctx.state.show = {
      name: String(found.name).slice(0, 60),
      url: siteLink(found.url),
      status: String(found.status ?? ""),
      next: readEpisode(found._embedded?.nextepisode),
      previous: readEpisode(found._embedded?.previousepisode),
    };
  },

  // Redraw after midnight, a day before, as it starts and once it ends.
  timeline(ctx) {
    const { hour, minute, second } = zoneParts(ctx.now, ctx.timeZone);
    const midnight = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 - (ctx.now % 1000) + DAY;
    const episode = upcoming(ctx);
    const around = episode
      ? [episode.at - DAY, episode.at, episode.at + episode.minutes * MINUTE]
      : [];
    return [midnight + 1000, midnight + DAY + 1000, ...around]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const episode = upcoming(ctx);
    if (!episode) return VStack({ ...ui.root, spacing: 0 }, waiting(ctx));
    if (ctx.family === "small") return renderSmall(ctx, episode);
    if (ctx.family === "medium") return renderMedium(ctx, episode);
    return renderLarge(ctx, episode);
  },

  lockScreen: {
    circular: ctx => {
      const episode = upcoming(ctx);
      let value = "-";
      if (episode) value = onAir(ctx, episode) ? "Now" : `${daysAway(ctx, episode)}d`;
      return VStack(
        { spacing: 0 },
        Icon("television-simple", { font: 17, label: SHOW }),
        Text(value, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      );
    },
    rectangular: ctx => {
      const episode = upcoming(ctx);
      let when = "-";
      if (episode)
        when = onAir(ctx, episode) ? "On air now" : airTime(ctx, episode, { weekday: "short" });
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("television-simple", { font: 14 }),
          Text(show(ctx)?.name ?? SHOW, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(episode ? `${code(episode)}, ${episode.name}` : "No new episode yet", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(when, { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => {
      const episode = upcoming(ctx);
      if (!episode) return Text(SHOW);
      if (onAir(ctx, episode)) return Text("New episode on now");
      const away = daysAway(ctx, episode);
      let when = `in ${days(away)}`;
      if (away === 0) when = "tonight";
      if (away === 1) when = "tomorrow";
      return Text(`New episode ${when}`);
    },
  },
};
