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

// Series Watch Tracker: how far you are through one series. Watched ticks the next episode and
// Undo takes it back. Episodes and air dates come from TVmaze.

const SHOW = "Fawlty Towers"; // the series as tvmaze.com names it; the count restarts on a change
const MOST_EPISODES = 250;
const CREDIT = "Data by TVmaze"; // TVmaze data is CC BY-SA and asks for credit

const ui = designSystem("blue");

const API = `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(SHOW)}&embed=episodes`;
const DAY = 86400000;

const todayKey = ctx => new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });
const code = episode => `S${episode.season} E${episode.number}`;
const total = state => state.episodes.length;
const nextEpisode = state => state.episodes[state.ticks.length] ?? null;
const leftCount = state => total(state) - state.ticks.length;
const share = state => (total(state) ? state.ticks.length / total(state) : 0);
const seenText = state => `${state.ticks.length} of ${total(state) || "–"}`;
const isOver = state => total(state) > 0 && !nextEpisode(state);

const hasAired = (ctx, episode) =>
  Boolean(episode) &&
  (episode.at ? episode.at <= ctx.now : Boolean(episode.date) && episode.date <= todayKey(ctx));
const canWatch = ctx => hasAired(ctx, nextEpisode(ctx.state));

// A TVmaze air date like "1975-10-17", for people.
function airDate(ctx, date, withYear = true) {
  const [year, month, day] = String(date || "")
    .split("-")
    .map(Number);
  if (!year || !month || !day) return "date to come";
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(ctx.locale, {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}

function nextLine(ctx) {
  const episode = nextEpisode(ctx.state);
  if (!total(ctx.state)) return "Finding episodes";
  if (!episode) return "All caught up";
  return hasAired(ctx, episode)
    ? `Next ${code(episode)}`
    : `${code(episode)} airs ${airDate(ctx, episode.date, false)}`;
}

// Milliseconds to the next midnight in the widget's time zone.
function untilMidnight(ctx) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(ctx.now)
      .map(part => [part.type, Number(part.value)]),
  );
  return DAY - ((parts.hour * 60 + parts.minute) * 60 + parts.second) * 1000 - (ctx.now % 1000);
}

// Parts

// Watched, or Watch again at the end, with Undo beside it.
function controls(ctx, short = false) {
  const state = ctx.state;
  const episode = nextEpisode(state);
  let main;
  if (isOver(state)) {
    main = ui.primaryButton("restart", {
      icon: "arrow-counter-clockwise",
      title: short ? "Again" : "Watch again",
      label: "Watch again",
    });
  } else if (canWatch(ctx)) {
    main = ui.primaryButton("watch", { icon: "check", title: "Watched", label: "Mark watched" });
  } else {
    main = ui.secondary(
      episode ? `Airs ${airDate(ctx, episode.date, false)}` : "Loading",
      fontSize.body,
      { ...fullWidth, frameAlign: "center" },
    );
  }
  return HStack(
    { spacing: 8, ...fullWidth },
    main,
    ui.iconButton("undo", {
      icon: "arrow-bend-up-left",
      label: "Undo",
      enabled: state.ticks.length > 0,
    }),
  );
}

const ringCenter = state =>
  VStack(
    { spacing: 0 },
    ui.text(state.ticks.length, fontSize.number, "bold", { contentTransition: "numericText" }),
    ui.tertiary(`of ${total(state) || "–"}`, fontSize.body),
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const seasonCount = state => new Set(state.episodes.map(episode => episode.season)).size;

function summary(state) {
  let value = "–";
  if (leftCount(state)) value = `${leftCount(state)} to go`;
  else if (total(state)) value = "All seen";
  const status = total(state)
    ? `${seasonCount(state)} seasons, ${total(state)} episodes`
    : "Finding episodes";
  return ui.hero(SHOW, value, status);
}

// The next episode on a panel: its code, name and air date. Opens its page on TVmaze.
function nextCard(ctx) {
  const state = ctx.state;
  const episode = nextEpisode(state);
  let title = "Finding episodes";
  let detail = "–";
  if (episode) {
    title = episode.name;
    detail = `${hasAired(ctx, episode) ? "Aired" : "Airs"} ${airDate(ctx, episode.date)}`;
  } else if (isOver(state)) {
    title = "You have seen them all";
    detail = `${total(state)} episodes watched`;
  }
  const card = ui.panel(
    { spacing: 6 },
    ui.secondary(
      episode ? `${hasAired(ctx, episode) ? "Up next" : "Coming"}, ${code(episode)}` : "Up next",
      fontSize.body,
      fullWidth,
    ),
    ui.text(title, 20, "bold", { lineLimit: 2, minScale: 0.8, ...fullWidth }),
    ui.secondary(detail, fontSize.body, fullWidth),
  );
  return episode?.link ? Link(episode.link, card) : card;
}

// The seasons near the one you are in, each a bar of episodes watched. Four at most.
function seasonBars(state) {
  const bySeason = new Map();
  state.episodes.forEach((episode, index) => {
    const counts = bySeason.get(episode.season) ?? { seen: 0, all: 0 };
    counts.all += 1;
    if (index < state.ticks.length) counts.seen += 1;
    bySeason.set(episode.season, counts);
  });
  const seasons = [...bySeason.keys()];
  const current = (nextEpisode(state) ?? state.episodes.at(-1))?.season;
  const at = Math.max(0, seasons.indexOf(current));
  const from = Math.max(0, Math.min(at - 1, seasons.length - 4));
  return VStack(
    { spacing: 12, ...fullWidth },
    seasons.slice(from, from + 4).map(season => {
      const { seen, all } = bySeason.get(season);
      return ui.barRow(`Season ${season}`, `${seen} of ${all}`, seen / all);
    }),
  );
}

// Episodes ticked on each of the last 14 days, today at the right.
function lastTwoWeeks(ctx) {
  const [year, month, day] = todayKey(ctx).split("-").map(Number);
  const days = Array.from(
    { length: 14 },
    (_, index) => new Date(Date.UTC(year, month - 1, day - 13 + index)),
  );
  const counts = days.map(date => {
    const key = date.toISOString().slice(0, 10);
    return ctx.state.ticks.filter(tick => tick === key).length;
  });
  const dayName = options => date =>
    date.toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last 2 weeks", fontSize.title, "semibold", fullWidth),
      ui.secondary(
        `${counts.reduce((sum, count) => sum + count, 0)} watched`,
        fontSize.body,
        plain,
      ),
    ),
    ui.columns(counts, {
      max: Math.max(3, ...counts),
      height: 40,
      current: 13,
      labels: days.map(dayName({ weekday: "narrow" })),
      names: days.map(dayName({ weekday: "long", day: "numeric", month: "long" })),
    }),
  );
}

function renderSmall(ctx) {
  const state = ctx.state;
  const episode = nextEpisode(state);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(SHOW, fontSize.caption, { minScale: 0.8, ...fullWidth }),
    ui.text(seenText(state), fontSize.number, "bold", {
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.7,
      ...fullWidth,
    }),
    ui.text(
      episode ? episode.name : total(state) ? "All seen" : "–",
      fontSize.caption,
      "semibold",
      {
        color: ui.accent.text,
        lineLimit: 2,
        ...fullWidth,
      },
    ),
    ui.space(2),
    controls(ctx, true),
  );
}

function renderMedium(ctx) {
  const state = ctx.state;
  const episode = nextEpisode(state);
  return HStack(
    { ...ui.root, spacing: 16 },
    ui.ring(100, share(state), ringCenter(state)),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      HStack(
        { spacing: 8, align: "top", ...fullWidth },
        VStack(
          { align: "leading", spacing: 2, ...fullWidth },
          ui.secondary(SHOW, fontSize.body, { minScale: 0.8 }),
          ui.text(nextLine(ctx), fontSize.title, "bold", { color: ui.accent.text, minScale: 0.8 }),
        ),
        refreshButton(),
      ),
      ui.gap(4),
      ui.secondary(
        episode ? episode.name : isOver(state) ? "Every episode watched" : "–",
        fontSize.body,
        { minScale: 0.8, ...fullWidth },
      ),
      ui.space(8),
      controls(ctx),
    ),
  );
}

function renderLarge(ctx) {
  const state = ctx.state;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, align: "top", ...fullWidth },
      ui.ring(96, share(state), ringCenter(state)),
      summary(state),
      refreshButton(),
    ),
    ui.gap(16),
    nextCard(ctx),
    ui.gap(16),
    ctx.family === "extraLarge"
      ? [seasonBars(state), ui.gap(16), lastTwoWeeks(ctx), ui.gap(16)]
      : null,
    ui.space(),
    ui.tertiary(CREDIT, fontSize.caption, fullWidth),
    ui.gap(8),
    controls(ctx),
  );
}

widget = {
  layout: 2,
  initialState: { show: "", episodes: [], ticks: [] },
  refreshMinutes: 720,

  async load(ctx) {
    const response = await fetch(API);
    if (!response.ok) throw new Error(`TVmaze answered ${response.status}`);
    const reply = await response.json();
    const list = reply?._embedded?.episodes;
    if (!Array.isArray(list)) throw new Error("No episodes in the reply");
    const episodes = list
      .filter(episode => Number.isInteger(episode?.season) && Number.isInteger(episode?.number))
      .slice(0, MOST_EPISODES)
      .map(episode => ({
        season: episode.season,
        number: episode.number,
        name: String(episode.name || `Episode ${episode.number}`).slice(0, 60),
        date: /^\d{4}-\d{2}-\d{2}$/.test(episode.airdate ?? "") ? episode.airdate : "",
        at: Date.parse(episode.airstamp ?? "") || null,
        link: Number.isInteger(episode.id) ? `https://www.tvmaze.com/episodes/${episode.id}` : "",
      }));
    // A new show starts the count again.
    const ticks = ctx.state.show === SHOW ? ctx.state.ticks.slice(0, episodes.length) : [];
    return { show: SHOW, episodes, ticks };
  },

  // A new picture at each midnight for the two week strip, and when the next episode airs.
  timeline(ctx) {
    const midnight = ctx.now + untilMidnight(ctx) + 1000;
    const episode = nextEpisode(ctx.state);
    const airs =
      episode?.at && episode.at > ctx.now && episode.at < ctx.now + 3 * DAY
        ? [episode.at + 1000]
        : [];
    return [midnight, midnight + DAY, midnight + 2 * DAY, ...airs]
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    watch(ctx) {
      if (canWatch(ctx)) ctx.state.ticks.push(todayKey(ctx));
    },
    undo(ctx) {
      ctx.state.ticks.pop();
    },
    restart(ctx) {
      ctx.state.ticks = [];
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    if (!total(ctx.state)) {
      return VStack(
        ui.root,
        ctx.loadError
          ? ui.empty("wifi-slash", "No episodes now", "They load again soon")
          : ui.empty("television-simple", SHOW, "Finding episodes"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: ctx.state.ticks.length,
        max: Math.max(1, total(ctx.state)),
        valueLabel: String(ctx.state.ticks.length),
        label: "Seen",
        style: "circularCapacity",
      }),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(SHOW, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(nextLine(ctx), { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: ctx.state.ticks.length, total: Math.max(1, total(ctx.state)) }),
      ),
    inline(ctx) {
      const episode = nextEpisode(ctx.state);
      return Text(
        episode
          ? `Next ${code(episode)}, ${seenText(ctx.state)}`
          : `Episodes: ${seenText(ctx.state)}`,
        { lineLimit: 1, minScale: 0.6 },
      );
    },
  },

  control: ctx => ({
    title: "Mark watched",
    value: `${seenText(ctx.state)} seen`,
    icon: "check",
    action: "watch",
  }),
};
