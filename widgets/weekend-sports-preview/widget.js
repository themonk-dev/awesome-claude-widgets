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

// Weekend Sports Preview: a scheduled task writes this weekend's games for your teams each
// Friday; the widget only draws them. A tap on a game opens its preview page.
// Your teams are named in task.txt, the scheduled task's instructions.

// Sites a game's link may open. The task is asked to link only to these. Add a site to
// widget.json's hosts too.
const LINK_HOSTS = ["www.bbc.co.uk", "www.espn.com", "www.skysports.com"];
const MOST_GAMES = 8;
const HOUR = 3600000;
const DAY = 24 * HOUR;
const STALE_AFTER = 2 * 7 * DAY + HOUR; // a run each Friday: old after two missed runs
const GAME_HOURS = 2.5; // a game counts as on for this long after kick-off

const ui = designSystem("green");

const trimmed = (value, most = 30) =>
  typeof value === "string" ? value.trim().slice(0, most) : "";
const safeLink = value =>
  typeof value === "string" &&
  value.length <= 600 &&
  !/[\s\\"]/.test(value) &&
  LINK_HOSTS.some(host => value.startsWith(`https://${host}/`))
    ? value
    : "";
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// The task can write less than asked, so each field is checked before it's kept.
function readPreview(data) {
  const at = Date.parse(data?.at);
  const games = (Array.isArray(data?.games) ? data.games : [])
    .filter(
      game =>
        trimmed(game?.team) && trimmed(game?.opponent) && !Number.isNaN(Date.parse(game.start)),
    )
    .slice(0, MOST_GAMES)
    .map(game => ({
      team: trimmed(game.team),
      opponent: trimmed(game.opponent),
      home: game.home !== false,
      start: Date.parse(game.start),
      competition: trimmed(game.comp),
      link: safeLink(game.link),
    }));
  return { at: Number.isNaN(at) ? 0 : at, games };
}

const isPlayed = (ctx, game) => game.start + GAME_HOURS * HOUR < ctx.now;
const matchName = game =>
  game.home ? `${game.team} v ${game.opponent}` : `${game.opponent} v ${game.team}`;
const versus = game => `${game.home ? "v" : "at"} ${game.opponent}`;

const format = (ctx, ms, options) =>
  new Intl.DateTimeFormat(ctx.locale, {
    timeZone: ctx.timeZone,
    hour12: ctx.units.hours === 12,
    ...options,
  }).format(ms);
const weekday = (ctx, ms, width = "short") => format(ctx, ms, { weekday: width });
const kickOff = (ctx, ms) => format(ctx, ms, { hour: "numeric", minute: "2-digit" });
const dayKey = (ctx, ms) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);

function dayWord(ctx, ms) {
  if (dayKey(ctx, ms) === dayKey(ctx, ctx.now)) return "Today";
  if (dayKey(ctx, ms) === dayKey(ctx, ctx.now + DAY)) return "Tomorrow";
  return weekday(ctx, ms, "long");
}

// Games to come first, by kick-off; games played after them.
const orderedGames = ctx =>
  [...ctx.state.games].sort((a, b) => isPlayed(ctx, a) - isPlayed(ctx, b) || a.start - b.start);
const nextGame = ctx => orderedGames(ctx).find(game => !isPlayed(ctx, game));
const isStale = ctx => ctx.state.at > 0 && ctx.now - ctx.state.at >= STALE_AFTER;

const openGame = (game, child) => (game.link ? Link(game.link, child) : child);

function nothing(ctx) {
  if (!ctx.state.at) return ui.empty("soccer-ball", "Weekend games", "First preview on Friday");
  if (!ctx.state.games.length)
    return ui.empty("coffee", "No games", isStale(ctx) ? "Old preview" : "A rest weekend");
  return ui.empty(
    "flag-checkered",
    "Weekend over",
    isStale(ctx) ? "Old preview" : "Next preview on Friday",
  );
}

const listTitle = ctx =>
  isStale(ctx) ? "Old preview" : `${plural(ctx.state.games.length, "game")} this weekend`;

// A game: its day on a badge (grey once played), the match over kick-off and competition.
function gameRow(ctx, game, height, size) {
  const played = isPlayed(ctx, game);
  return openGame(
    game,
    HStack(
      { spacing: 12, height, ...fullWidth },
      ui.letter(weekday(ctx, game.start).slice(0, 2), {
        done: played,
        label: weekday(ctx, game.start, "long"),
      }),
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.text(matchName(game), size, "semibold", {
          color: played ? palette.tertiaryLabel : palette.label,
        }),
        ui.text(
          `${kickOff(ctx, game.start)}, ${played ? "Played" : game.competition || "Game"}`,
          size,
          "regular",
          {
            color: played ? palette.tertiaryLabel : palette.secondaryLabel,
          },
        ),
      ),
    ),
  );
}

const gameList = (ctx, height, size) =>
  VStack(
    { spacing: 0, ...stretch },
    ui.header(listTitle(ctx), { icon: "calendar-check" }),
    List(
      { id: "games", spacing: 0 },
      orderedGames(ctx).map(game => gameRow(ctx, game, height, size)),
    ),
  );

function nextBlock(ctx, game, big) {
  const when = `${dayWord(ctx, game.start)}${big ? "" : ` ${kickOff(ctx, game.start)}`}`;
  return openGame(
    game,
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      ui.secondary("Next game"),
      big
        ? ui.text(kickOff(ctx, game.start), fontSize.hero, "bold", {
            color: ui.accent.text,
            accentable: true,
          })
        : null,
      ui.text(matchName(game), 20, "semibold", { minScale: 0.8 }),
      ui.text(game.competition ? `${when}, ${game.competition}` : when, fontSize.body, "regular", {
        color: big ? palette.secondaryLabel : ui.accent.text,
      }),
    ),
  );
}

// Games by team, up to three teams.
function byTeam(ctx) {
  const counts = new Map();
  for (const game of ctx.state.games) counts.set(game.team, (counts.get(game.team) ?? 0) + 1);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("By team", fontSize.title, "semibold", fullWidth),
    HStack(
      { spacing: 8, ...fullWidth },
      [...counts]
        .slice(0, 3)
        .map(([team, count]) =>
          ui.panel(
            { spacing: 2 },
            ui.text(team, fontSize.caption, "semibold", { lineLimit: 2, ...fullWidth }),
            ui.secondary(plural(count, "game"), fontSize.caption),
          ),
        ),
    ),
  );
}

function renderSmall(ctx) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(isStale(ctx) ? "Old preview" : "Weekend", { icon: "soccer-ball" }),
    List(
      { id: "games", spacing: 0 },
      orderedGames(ctx).map(game =>
        VStack(
          { align: "leading", spacing: 4, height: ctx.height - 40 - 24, ...fullWidth },
          ui.gap(4),
          ui.text(
            `${weekday(ctx, game.start)} ${kickOff(ctx, game.start)}`,
            fontSize.title,
            "bold",
            {
              color: isPlayed(ctx, game) ? palette.tertiaryLabel : ui.accent.text,
            },
          ),
          ui.space(0),
          openGame(
            game,
            VStack(
              { align: "leading", spacing: 2, ...fullWidth },
              ui.text(game.team, fontSize.caption, "semibold", { lineLimit: 2 }),
              ui.secondary(versus(game), fontSize.caption, { lineLimit: 2 }),
            ),
          ),
        ),
      ),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { at: 0, games: [] },
  refreshMinutes: 60,

  // The iPhone keeps the task's newest data under "data".
  async load() {
    return readPreview(storage.get("data", null));
  },

  // Redraw as each game ends, as the preview gets old, and after the next three midnights.
  timeline(ctx) {
    if (!ctx.state.at) return [];
    const midnights = [];
    let day = dayKey(ctx, ctx.now);
    for (
      let at = ctx.now - (ctx.now % 900000) + 900000;
      midnights.length < 3 && at < ctx.now + 4 * DAY;
      at += 900000
    ) {
      if (dayKey(ctx, at) !== day) {
        midnights.push(at + 1000);
        day = dayKey(ctx, at);
      }
    }
    const ends = ctx.state.games.map(game => game.start + GAME_HOURS * HOUR);
    return [ctx.state.at + STALE_AFTER, ...ends, ...midnights]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 12)
      .map(at => ({ at, state: {} }));
  },

  render(ctx) {
    const next = nextGame(ctx);
    if (!next) return VStack({ ...ui.root }, nothing(ctx));
    const room = ctx.height - 40;
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") {
      return VStack(
        { ...ui.root, spacing: 0 },
        gameList(ctx, Math.floor((room - 24) / 2), fontSize.caption),
      );
    }
    if (ctx.family === "large") {
      return VStack(
        { ...ui.root, spacing: 0 },
        nextBlock(ctx, next, false),
        ui.gap(12),
        gameList(ctx, 52, fontSize.body),
      );
    }
    return VStack(
      { ...ui.root, spacing: 0 },
      nextBlock(ctx, next, true),
      ui.gap(16),
      gameList(ctx, 60, fontSize.body),
      ui.gap(16),
      byTeam(ctx),
    );
  },

  lockScreen: {
    circular(ctx) {
      const game = nextGame(ctx);
      return VStack(
        { spacing: 0 },
        Text(game ? weekday(ctx, game.start) : "Next", { font: 13, lineLimit: 1 }),
        Text(game ? kickOff(ctx, game.start) : "Fri", {
          font: 15,
          weight: "semibold",
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const game = nextGame(ctx);
      let line = ctx.state.at ? "None this weekend" : "Preview on Friday";
      if (game) line = versus(game);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(game ? game.team : "Next game", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1 }),
        game
          ? Text(`${weekday(ctx, game.start)} ${kickOff(ctx, game.start)}`, {
              font: 15,
              lineLimit: 1,
            })
          : null,
      );
    },
    inline(ctx) {
      const game = nextGame(ctx);
      return Text(
        game
          ? `Next game ${weekday(ctx, game.start)} ${kickOff(ctx, game.start)}`
          : "Weekend games",
      );
    },
  },
};
