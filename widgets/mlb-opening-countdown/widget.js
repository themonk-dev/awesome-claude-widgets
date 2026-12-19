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

// MLB Opening Countdown: days to Opening Day for one team, then today's game once the season runs.

// Your team: id is its MLB Stats API team id, slug the part of its mlb.com address.
const TEAM = { id: 147, name: "Yankees", slug: "yankees" };
const API = "https://statsapi.mlb.com/api/v1/";
const SCHEDULE = `https://www.mlb.com/${TEAM.slug}/schedule`;
const DAY = 86400000;
const HOUR = 3600000;

const ui = designSystem("red");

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

// Days are whole days since 1970, from a date or from a moment in the zone.
const isDate = text => /^\d{4}-\d{2}-\d{2}$/.test(text ?? "");
const dayOfDate = text =>
  Date.UTC(+text.slice(0, 4), +text.slice(5, 7) - 1, +text.slice(8, 10)) / DAY;
const today = ctx => {
  const { year, month, day } = zoneParts(ctx.now, ctx.timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
};
const dateOfDay = day => new Date(day * DAY).toISOString().slice(0, 10);
const dayText = (ctx, day, options) =>
  new Date(day * DAY).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });
const days = count => `${count} ${count === 1 ? "day" : "days"}`;
const clockText = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });

async function getJson(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`MLB answered ${reply.status}`);
  return reply.json();
}

function readGame(game) {
  const teams = game?.teams ?? {};
  const mine = teams.home?.team?.id === TEAM.id ? "home" : "away";
  const theirs = mine === "home" ? "away" : "home";
  return {
    id: Number(game?.gamePk) || 0,
    at: Date.parse(game?.gameDate ?? ""),
    home: mine === "home",
    opponent: String(teams[theirs]?.team?.name ?? "TBC").slice(0, 40),
    state: String(game?.status?.abstractGameState ?? "Preview"),
    timeLater: Boolean(game?.status?.startTimeTBD),
    us: typeof teams[mine]?.score === "number" ? teams[mine].score : null,
    them: typeof teams[theirs]?.score === "number" ? teams[theirs].score : null,
  };
}

const season = ctx => ctx.state.season;
const openingDay = ctx => dayOfDate(season(ctx).open);
const daysLeft = ctx => openingDay(ctx) - today(ctx);
const beforeSeason = ctx => Boolean(season(ctx)) && daysLeft(ctx) > 0;

// Today's game: the first not yet final, or the last one.
function gameToday(ctx) {
  if (ctx.state.gameDay !== dateOfDay(today(ctx))) return null;
  const { games } = ctx.state;
  return games.find(game => game.state !== "Final") ?? games.at(-1) ?? null;
}

const versus = game => `${game.home ? "vs" : "at"} ${game.opponent}`;

function gameLine(ctx, game) {
  if (game.state === "Final") {
    let result = "";
    if (game.us > game.them) result = ", won";
    if (game.us < game.them) result = ", lost";
    return `Final ${game.us}-${game.them}${result}`;
  }
  if (game.state === "Live") return `Live ${game.us ?? 0}-${game.them ?? 0}`;
  if (game.timeLater || Number.isNaN(game.at)) return "Time to be set";
  return clockText(ctx, game.at);
}

const gameLink = game => (game?.id ? `https://www.mlb.com/gameday/${game.id}` : SCHEDULE);
const mainLink = ctx => (beforeSeason(ctx) ? SCHEDULE : gameLink(gameToday(ctx)));

// The season's key dates, as rows.
function keyDates(ctx) {
  const dates = season(ctx);
  return [
    ["Spring games begin", dates.spring],
    ["Opening Day", dates.open],
    ["All-Star Game", dates.allStar],
    ["Last regular game", dates.end],
  ]
    .filter(([, date]) => isDate(date))
    .map(([name, date]) => ({ name, day: dayOfDate(date) }));
}

// The span the bar shows: November 1 to Opening Day, then Opening Day to the last game.
function seasonSpan(ctx) {
  const dates = season(ctx);
  if (beforeSeason(ctx)) {
    return {
      from: Date.UTC(dates.year - 1, 10, 1) / DAY,
      to: openingDay(ctx),
      start: "Nov 1",
      end: "Opening Day",
    };
  }
  const last = isDate(dates.end) ? dayOfDate(dates.end) : openingDay(ctx) + 186;
  return { from: openingDay(ctx), to: last, start: "Opening Day", end: "Last game" };
}

function seasonBar(ctx) {
  const span = seasonSpan(ctx);
  const share = (today(ctx) - span.from) / Math.max(1, span.to - span.from);
  return VStack(
    { spacing: 6, ...fullWidth },
    ui.bar(share, { height: 10 }),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.tertiary(span.start),
      ui.space(4),
      ui.tertiary(span.end),
    ),
  );
}

// One dot a day across the same span, the days gone filled.
function seasonDots(ctx) {
  const span = seasonSpan(ctx);
  const length = Math.max(1, span.to - span.from);
  const gone = today(ctx) - span.from;
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text(
      beforeSeason(ctx) ? "Off-season, a dot a day" : "Season, a dot a day",
      fontSize.title,
      "semibold",
      fullWidth,
    ),
    Dots({
      data: Array.from({ length }, (_, index) => (index < gone ? 1 : 0)),
      rows: 7,
      gap: 0.3,
      color: ui.accent.fill,
      today: gone >= 0 && gone < length ? gone : null,
      height: 90,
      maxWidth: "infinity",
      label: `${days(Math.max(0, gone))} gone of ${length}`,
    }),
  );
}

function dateRows(ctx, room) {
  const rows = keyDates(ctx);
  const height = Math.min(44, Math.max(30, Math.floor(room / Math.max(1, rows.length))));
  return rows.map(({ name, day }) => {
    const away = day - today(ctx);
    const past = away < 0;
    let label = `In ${days(away)}`;
    if (past) label = "Passed";
    if (away === 0) label = "Today";
    return HStack(
      { spacing: 12, height, ...fullWidth },
      ui.badge(past ? "check" : name === "Opening Day" ? "baseball" : "calendar", label, {
        size: 28,
        done: past,
      }),
      ui.text(name, fontSize.body, "semibold", {
        color: past ? palette.tertiaryLabel : palette.label,
        ...fullWidth,
      }),
      ui.text(dayText(ctx, day, { month: "short", day: "numeric" }), fontSize.body, "semibold", {
        color: past
          ? palette.tertiaryLabel
          : name === "Opening Day"
            ? ui.accent.text
            : palette.label,
        ...plain,
      }),
    );
  });
}

// The big line: days to Opening Day, or today's game.
function headline(ctx, small) {
  const game = gameToday(ctx);
  if (beforeSeason(ctx)) {
    return ui.hero(
      small ? TEAM.name : `${TEAM.name} Opening Day`,
      days(daysLeft(ctx)),
      small
        ? "to Opening Day"
        : dayText(ctx, openingDay(ctx), {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
    );
  }
  if (!game) return ui.hero(`${TEAM.name} today`, "No game", "Off day");
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(`${TEAM.name} today`),
    ui.text(versus(game), small ? fontSize.title : fontSize.number, "bold", {
      accentable: true,
      minScale: 0.7,
      lineLimit: small ? 2 : 1,
    }),
    ui.text(gameLine(ctx, game), fontSize.body, "semibold", { color: ui.accent.text }),
  );
}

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

function chipText(ctx) {
  if (beforeSeason(ctx)) return dayText(ctx, openingDay(ctx), { month: "short", day: "numeric" });
  return gameToday(ctx) ? "Open game" : "Schedule";
}

function emptyState(ctx) {
  if (ctx.loadError) return ui.empty("cloud-slash", "No schedule now", "MLB didn't answer");
  return ui.empty("baseball", TEAM.name, "Waits for the schedule");
}

function renderSmall(ctx) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    headline(ctx, true),
    ui.space(8),
    Link(mainLink(ctx), ui.chip(chipText(ctx))),
  );
}

function renderMedium(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    Link(
      mainLink(ctx),
      HStack(
        { spacing: 12, align: "top", ...fullWidth },
        headline(ctx, false),
        ui.icon("baseball", 40, "Baseball"),
      ),
    ),
    ui.space(8),
    seasonBar(ctx),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 80 - 16 - 38 - 16 - 24 - (extraLarge ? 130 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      Link(mainLink(ctx), headline(ctx, false)),
      VStack({ spacing: 8, align: "trailing" }, refreshButton, ui.icon("baseball", 40, "Baseball")),
    ),
    ui.gap(16),
    seasonBar(ctx),
    ui.gap(16),
    extraLarge ? [seasonDots(ctx), ui.gap(16)] : null,
    ui.header(`${season(ctx).year} season`),
    dateRows(ctx, room),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { season: null, games: [], gameDay: "" },
  refreshMinutes: 180,

  async load(ctx) {
    const { year, month } = zoneParts(ctx.now, ctx.timeZone);
    const seasonYear = month >= 11 ? year + 1 : year;
    const reply = await getJson(`${API}seasons/${seasonYear}?sportId=1`);
    const found = reply?.seasons?.[0];
    if (!isDate(found?.regularSeasonStartDate)) throw new Error("MLB sent no Opening Day");
    const optional = value => (isDate(value) ? value : null);
    ctx.state.season = {
      year: seasonYear,
      open: found.regularSeasonStartDate,
      spring: optional(found.springStartDate),
      allStar: optional(found.allStarDate),
      end: optional(found.regularSeasonEndDate),
    };
    const date = dateOfDay(today(ctx));
    ctx.state.games = [];
    if (date >= found.regularSeasonStartDate) {
      const schedule = await getJson(`${API}schedule?sportId=1&teamId=${TEAM.id}&date=${date}`);
      ctx.state.games = (schedule?.dates?.[0]?.games ?? []).slice(0, 3).map(readGame);
    }
    ctx.state.gameDay = date;
  },

  // Redraw after midnight, and around today's game.
  timeline(ctx) {
    const { hour, minute, second } = zoneParts(ctx.now, ctx.timeZone);
    const midnight = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 - (ctx.now % 1000) + DAY;
    const game = gameToday(ctx);
    const around =
      game && !Number.isNaN(game.at) ? [game.at - 3 * HOUR, game.at, game.at + 3 * HOUR] : [];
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
    if (!season(ctx)) return VStack({ ...ui.root, spacing: 0 }, emptyState(ctx));
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx => {
      let value = "-";
      if (season(ctx))
        value = beforeSeason(ctx) ? `${daysLeft(ctx)}d` : gameToday(ctx) ? "Game" : "Off";
      return VStack(
        { spacing: 0 },
        Icon("baseball", { font: 17, label: "Baseball" }),
        Text(value, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      );
    },
    rectangular: ctx => {
      const game = gameToday(ctx);
      let first = "No schedule yet";
      let second = "-";
      if (season(ctx) && beforeSeason(ctx)) {
        first = `${days(daysLeft(ctx))} to Opening Day`;
        second = dayText(ctx, openingDay(ctx), {
          weekday: "short",
          month: "short",
          day: "numeric",
        });
      } else if (season(ctx)) {
        first = game ? versus(game) : "No game today";
        second = game ? gameLine(ctx, game) : "Off day";
      }
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("baseball", { font: 14, style: "fill" }),
          Text(TEAM.name, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(first, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(second, { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => {
      const game = gameToday(ctx);
      if (!season(ctx)) return Text(`${TEAM.name} Opening Day`);
      if (beforeSeason(ctx)) return Text(`${days(daysLeft(ctx))} to Opening Day`);
      return Text(game ? `${versus(game)}, ${gameLine(ctx, game)}` : `${TEAM.name} off today`);
    },
  },
};
