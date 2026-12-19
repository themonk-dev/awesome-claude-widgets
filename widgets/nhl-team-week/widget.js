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

// NHL Team Week: one team's games this week, with results and scores for the games played and
// day and time for the rest. A tap on a game opens it on nhl.com.

const TEAM = "TOR"; // the team's three-letter code, like BOS, NYR or EDM
const TEAM_NAME = "Maple Leafs";
const API = `https://api-web.nhle.com/v1/club-schedule/${TEAM}/week/now`;
const HOUR = 3600000;
const DAY = 86400000;

const ui = designSystem("red");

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

const weekdayName = (ctx, day, width = "short") =>
  new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: "UTC" }).format(day * DAY);

const timeText = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    timeZone: ctx.timeZone,
  }).format(ms);

function dayWord(ctx, ms) {
  const day = dayNumber(ms, ctx.timeZone);
  const from = day - dayNumber(ctx.now, ctx.timeZone);
  if (from === 0) return "Today";
  if (from === 1) return "Tomorrow";
  if (from === -1) return "Yesterday";
  return weekdayName(ctx, day);
}

// One game from the reply, from our team's side.
function readGame(game) {
  const at = Date.parse(game?.startTimeUTC ?? "");
  if (Number.isNaN(at)) return null;
  const home = game.homeTeam ?? {};
  const away = game.awayTeam ?? {};
  const isHome = home.abbrev === TEAM;
  const us = isHome ? home : away;
  const them = isHome ? away : home;
  // Only nhl.com game pages, whatever the reply says.
  const path = /^\/gamecenter\/[\w/-]+$/.test(game.gameCenterLink ?? "")
    ? game.gameCenterLink
    : `/gamecenter/${Number(game.id) || ""}`;
  return {
    at,
    isHome,
    opponent: String(them.commonName?.default ?? them.abbrev ?? "TBD").slice(0, 30),
    state: game.gameState ?? "FUT",
    ours: typeof us.score === "number" ? us.score : null,
    theirs: typeof them.score === "number" ? them.score : null,
    ending: game.gameOutcome?.lastPeriodType ?? "",
    period: game.periodDescriptor?.number ?? null,
    url: `https://www.nhl.com${path}`,
  };
}

const isOver = game => (game.state === "OFF" || game.state === "FINAL") && game.ours !== null;
const isLive = game => game.state === "LIVE" || game.state === "CRIT";
const isExtraTime = game => game.ending === "OT" || game.ending === "SO";

function result(game) {
  if (!isOver(game)) return "";
  if (game.ours > game.theirs) return "W";
  return isExtraTime(game) ? "OT" : "L";
}

// Live first, then games to come, then results, newest first.
function ordered(ctx) {
  const games = ctx.state.games ?? [];
  const ahead = games
    .filter(game => !isOver(game))
    .sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || a.at - b.at);
  const played = games.filter(isOver).sort((a, b) => b.at - a.at);
  return [...ahead, ...played];
}

const matchup = game => `${game.isHome ? "vs" : "at"} ${game.opponent}`;
const scoreText = game => `${game.ours}–${game.theirs}`;

function statusText(ctx, game) {
  if (isLive(game)) return game.period ? `Live, period ${game.period}` : "Live";
  if (isOver(game))
    return `${dayWord(ctx, game.at)}, final${isExtraTime(game) ? ` ${game.ending}` : ""}`;
  return `${dayWord(ctx, game.at)}, ${timeText(ctx, game.at)}`;
}

function resultMark(game, size = 30) {
  const outcome = result(game);
  if (outcome) {
    const label = { W: "Won", OT: "Lost in overtime", L: "Lost" }[outcome];
    return ui.letter(outcome, { size, done: outcome !== "W", label });
  }
  if (isLive(game)) return ui.badge("broadcast", "Live", { size });
  return ui.badge("hockey", "Coming up", { size, done: true });
}

function recordText(ctx) {
  const played = (ctx.state.games ?? []).filter(isOver);
  if (!played.length) return "No results yet";
  const wins = played.filter(game => result(game) === "W").length;
  const losses = played.length - wins;
  return `${wins} ${wins === 1 ? "win" : "wins"}, ${losses} ${losses === 1 ? "loss" : "losses"}`;
}

const gameRow = (ctx, game, height) =>
  Link(
    game.url,
    ui.row(matchup(game), {
      lead: resultMark(game),
      detail: statusText(ctx, game),
      value: isOver(game) || isLive(game) ? scoreText(game) : null,
      height,
    }),
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const gameList = (ctx, title, rowHeight) =>
  VStack(
    { spacing: 0, ...stretch },
    HStack({ spacing: 8, ...fullWidth }, ui.header(title, { icon: "hockey" }), refreshButton()),
    List(
      { id: "games", spacing: 0 },
      ordered(ctx).map(game => gameRow(ctx, game, rowHeight)),
    ),
  );

function nextGame(ctx, game) {
  let label = `${TEAM_NAME} play next`;
  if (isLive(game)) label = `${TEAM_NAME} are playing`;
  else if (isOver(game)) label = `${TEAM_NAME}, last game`;
  const status = statusText(ctx, game) + (isOver(game) ? `, ${scoreText(game)}` : "");
  return Link(game.url, ui.hero(label, matchup(game), status));
}

// Monday to Sunday of this week, with a mark on each game day.
function weekStrip(ctx) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  const monday = today - ((new Date(today * DAY).getUTCDay() + 6) % 7);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.header("This week", { trailing: recordText(ctx) }),
    HStack(
      { spacing: 0, ...fullWidth },
      Array.from({ length: 7 }, (_, index) => {
        const day = monday + index;
        const game = (ctx.state.games ?? []).find(
          entry => dayNumber(entry.at, ctx.timeZone) === day,
        );
        return [
          index ? ui.space(4) : null,
          VStack(
            { spacing: 6, width: 32 },
            ui.text(
              weekdayName(ctx, day, "narrow"),
              fontSize.caption,
              day === today ? "semibold" : "regular",
              {
                color: day === today ? palette.label : palette.tertiaryLabel,
                label: weekdayName(ctx, day, "long"),
              },
            ),
            game
              ? resultMark(game, 28)
              : ZStack({ width: 28, height: 28 }, Circle({ fill: ui.track, width: 6, height: 6 })),
          ),
        ];
      }),
    ),
  );
}

function nothing(ctx) {
  if (ctx.loadError && !ctx.state.games)
    return ui.empty("wifi-slash", TEAM_NAME, "The schedule didn't load");
  return ui.empty("hockey", TEAM_NAME, ctx.state.games ? "No games this week" : "Loading the week");
}

function renderSmall(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(TEAM, { icon: "hockey" }),
    ui.gap(4),
    List(
      { id: "games", spacing: 0 },
      ordered(ctx).map(game =>
        VStack(
          { align: "leading", spacing: 4, height: 94, ...fullWidth },
          HStack(
            { spacing: 8 },
            resultMark(game),
            ui.text(
              isOver(game) || isLive(game) ? scoreText(game) : timeText(ctx, game.at),
              20,
              "bold",
              {
                ...plain,
                minScale: 0.8,
              },
            ),
          ),
          ui.space(),
          ui.text(matchup(game), fontSize.body, "semibold", { minScale: 0.8 }),
          ui.secondary(isLive(game) ? "Live" : dayWord(ctx, game.at), fontSize.caption),
        ),
      ),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { games: null },
  refreshMinutes: 30,

  async load() {
    const response = await fetch(API);
    if (!response.ok) throw new Error(`The NHL schedule answered ${response.status}`);
    const reply = await response.json();
    if (!Array.isArray(reply?.games)) throw new Error("No games in the reply");
    return { games: reply.games.map(readGame).filter(Boolean).slice(0, 12) };
  },

  // Draw again when a game starts, when it should be over, and after the next midnights.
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
    const times = [midnight, midnight + DAY];
    for (const game of ctx.state.games ?? []) times.push(game.at, game.at + 3 * HOUR);
    return times
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 12)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const game = ordered(ctx)[0];
    if (!game) return VStack({ ...ui.root }, nothing(ctx));
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium")
      return VStack({ ...ui.root, spacing: 0 }, gameList(ctx, TEAM_NAME, 44));
    const extraLarge = ctx.family === "extraLarge";
    return VStack(
      { ...ui.root, spacing: 0 },
      nextGame(ctx, game),
      ui.gap(16),
      extraLarge ? [weekStrip(ctx), ui.gap(16)] : null,
      gameList(ctx, extraLarge ? "Games" : "This week", 48),
    );
  },

  lockScreen: {
    circular(ctx) {
      const game = ordered(ctx)[0];
      let text = "–";
      if (game && isOver(game)) text = `${result(game)} ${scoreText(game)}`;
      else if (game && isLive(game)) text = scoreText(game);
      else if (game) text = dayWord(ctx, game.at).slice(0, 3);
      return VStack(
        { spacing: 0 },
        Icon("hockey", { font: 17, label: "Hockey" }),
        Text(text, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      );
    },
    rectangular(ctx) {
      const game = ordered(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("hockey", { font: 14 }),
          Text(TEAM_NAME, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(game ? matchup(game) : "No games this week", { font: 15, lineLimit: 1 }),
        game
          ? Text(statusText(ctx, game) + (isOver(game) ? `, ${scoreText(game)}` : ""), {
              font: 15,
              lineLimit: 1,
              minScale: 0.7,
            })
          : null,
      );
    },
    inline(ctx) {
      const game = ordered(ctx)[0];
      return Text(game ? `${TEAM} ${matchup(game)}` : `${TEAM_NAME} week`);
    },
  },
};
