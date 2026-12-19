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

// NBA Tonight: tonight's NBA games with tip-off times, live scores and finals.

const KEEP = 20;
const HOUR = 3600000;
const SLATE_ZONE = "America/New_York"; // tonight is the US night, counted from 6 AM there

const ui = designSystem("red");
const API = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=";
const ORDER = { in: 0, pre: 1, post: 2 };
const well = { color: palette.label, opacity: 0.06 };

// The date of tonight's slate, as ESPN takes it: "20261218".
function slateOf(now) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SLATE_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now - 6 * HOUR);
  const part = type => parts.find(item => item.type === type).value;
  return `${part("year")}${part("month")}${part("day")}`;
}

const tipOff = (ctx, at) =>
  new Date(at).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });

function readGame(event) {
  const match = event?.competitions?.[0];
  const sideOf = where => match?.competitors?.find(item => item.homeAway === where) ?? {};
  const team = side => ({
    name: String(side.team?.shortDisplayName ?? side.team?.name ?? "TBD"),
    short: String(side.team?.abbreviation ?? ""),
    points: String(side.score ?? "0"),
    won: side.winner === true,
  });
  const status = event?.status ?? {};
  const link = (event?.links ?? []).find(
    item => item.rel?.includes("summary") && item.rel?.includes("desktop"),
  )?.href;
  return {
    id: String(event?.id ?? ""),
    at: Date.parse(event?.date ?? ""),
    away: team(sideOf("away")),
    home: team(sideOf("home")),
    state: status.type?.state ?? "pre",
    detail: String(status.type?.shortDetail ?? ""),
    period: Number(status.period) || 0,
    clock: String(status.displayClock ?? ""),
    url: /^https:\/\/www\.espn\.com\//.test(link ?? "")
      ? link
      : `https://www.espn.com/nba/game/_/gameId/${encodeURIComponent(event?.id ?? "")}`,
  };
}

// Live games first, then the ones to come, then finals.
const games = ctx =>
  (ctx.state.slate === slateOf(ctx.now) ? ctx.state.games : [])
    .slice()
    .sort((a, b) => (ORDER[a.state] ?? 1) - (ORDER[b.state] ?? 1) || a.at - b.at);

const isOff = game => /postp|cancel|susp|delay/i.test(game.detail);
const quarter = game => {
  if (game.period <= 4) return `Q${game.period}`;
  return game.period > 5 ? `OT${game.period - 4}` : "OT";
};

// What the chip says: tip-off in your own time, the quarter and clock while live, Final after.
function stateText(ctx, game) {
  if (isOff(game)) return "Off";
  if (game.state === "pre") return tipOff(ctx, game.at);
  if (game.state === "post") return /OT/.test(game.detail) ? "Final OT" : "Final";
  if (/half/i.test(game.detail)) return "Half";
  if (/^end/i.test(game.detail)) return `End ${quarter(game)}`;
  return `${quarter(game)} ${game.clock}`;
}

const spoken = (ctx, game) =>
  game.state === "pre"
    ? `${game.away.name} at ${game.home.name}, tip-off ${tipOff(ctx, game.at)}`
    : `${game.away.name} at ${game.home.name}, ${game.away.points} to ${game.home.points}, ${stateText(ctx, game)}`;

function stateChip(ctx, game) {
  const live = game.state === "in";
  return ui.chip(stateText(ctx, game), {
    width: ctx.units.hours === 12 ? 84 : 72,
    minScale: 0.8,
    color: live ? palette.background : palette.secondaryLabel,
    background: live ? ui.accent.fill : well,
  });
}

// A team's line: name and points. After the game the loser goes grey.
function teamLine(game, team, size, short = false) {
  const dim = game.state === "post" && !team.won;
  const color = dim ? palette.tertiaryLabel : palette.label;
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.text(short ? team.short || team.name : team.name, size, "semibold", { color }),
    ui.space(4),
    game.state === "pre" ? null : ui.text(team.points, size, "bold", { color, ...plain }),
  );
}

const gameRow = (ctx, game, height) =>
  Link(
    game.url,
    HStack(
      { spacing: 12, height, ...fullWidth, label: spoken(ctx, game) },
      stateChip(ctx, game),
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        teamLine(game, game.away, fontSize.body),
        teamLine(game, game.home, fontSize.body),
      ),
    ),
  );

const counts = list => ({
  live: list.filter(game => game.state === "in").length,
  later: list.filter(game => game.state === "pre").length,
  final: list.filter(game => game.state === "post").length,
});

const titleOf = list => {
  const live = counts(list).live;
  if (live) return `${live} live now`;
  return `${list.length} ${list.length === 1 ? "game" : "games"} tonight`;
};

// Refresh: a small glyph in a 32 pt tap target.
const refreshButton = Button(
  { action: "refresh" },
  Icon("arrow-clockwise", {
    font: fontSize.caption,
    weight: "semibold",
    color: palette.secondaryLabel,
    width: 32,
    height: 32,
    label: "Refresh",
  }),
);

function noGames(ctx) {
  if (ctx.loadError && ctx.state.slate !== slateOf(ctx.now)) {
    return ui.empty("basketball", "No scores now", "ESPN didn't answer");
  }
  if (ctx.state.slate !== slateOf(ctx.now)) return ui.empty("basketball", "Loading tonight", "NBA");
  return ui.empty("basketball", "No games tonight", "NBA");
}

const tally = (name, value, hot) =>
  ui.panel(
    { spacing: 2 },
    ui.secondary(name, fontSize.caption),
    ui.text(value, fontSize.number, "bold", {
      color: hot && value > 0 ? ui.accent.text : palette.label,
      contentTransition: "numericText",
    }),
  );

// How close each started game is: the points between the teams, as columns.
function pointsApart(list) {
  const started = list.filter(game => game.state !== "pre" && !isOff(game));
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Points apart", fontSize.title, "semibold", fullWidth),
    started.length
      ? ui.columns(
          started.map(game =>
            Math.abs((Number(game.home.points) || 0) - (Number(game.away.points) || 0)),
          ),
          {
            max: 20,
            height: 40,
            labels: started.map(game => game.home.short || "–"),
            names: started.map(game => `${game.away.name} at ${game.home.name}, points apart`),
          },
        )
      : ui.secondary("No game has started yet", fontSize.body, fullWidth),
  );
}

function renderSmall(ctx, list) {
  const game = list[0];
  const live = counts(list).live;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(live ? `${live} live` : "Tonight", { icon: "basketball" }),
    ui.gap(8),
    stateChip(ctx, game),
    ui.gap(6),
    teamLine(game, game.away, fontSize.title, true),
    ui.gap(2),
    teamLine(game, game.home, fontSize.title, true),
    ui.space(0),
    list.length > 1 ? ui.tertiary(`${list.length - 1} more`, fontSize.caption) : null,
  );
}

function renderList(ctx, list) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 36 - (extraLarge ? 76 + 100 : 0);
  const rowHeight = ctx.family === "medium" ? 42 : 52;
  const shown = list.slice(0, ui.rowsThatFit(room, rowHeight, list.length));
  return VStack(
    { ...ui.root, spacing: 0 },
    extraLarge
      ? [
          HStack(
            { spacing: 8, ...fullWidth },
            tally("Live", counts(list).live, true),
            tally("Later", counts(list).later, false),
            tally("Final", counts(list).final, false),
          ),
          ui.gap(12),
        ]
      : null,
    HStack(
      { height: 32, ...fullWidth },
      ui.header(`NBA, ${titleOf(list)}`, { icon: "basketball", trailing: refreshButton }),
    ),
    ui.gap(4),
    shown.map(game => gameRow(ctx, game, rowHeight)),
    ui.space(0),
    extraLarge ? [ui.gap(12), pointsApart(list)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { games: [], slate: "" },
  refreshMinutes: 15,

  async load(ctx) {
    const slate = slateOf(ctx.now);
    const reply = await fetch(API + slate);
    if (!reply.ok) throw new Error(`ESPN answered ${reply.status}`);
    const body = await reply.json();
    if (!Array.isArray(body?.events)) throw new Error("No game list in the reply");
    ctx.state.games = body.events
      .slice(0, KEEP)
      .map(readGame)
      .filter(game => game.id && !Number.isNaN(game.at));
    ctx.state.slate = slate;
  },

  // Ask to be shown while a game is live.
  relevantNow(ctx) {
    return games(ctx).some(game => game.state === "in");
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const list = games(ctx);
    if (list.length === 0) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ctx.family === "small"
          ? null
          : ui.header("NBA", { icon: "basketball", trailing: refreshButton }),
        noGames(ctx),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, list);
    return renderList(ctx, list);
  },

  lockScreen: {
    circular: ctx => {
      const list = games(ctx);
      return VStack(
        { spacing: 0 },
        Icon("basketball", { font: 17, label: "NBA games" }),
        Text(String(counts(list).live || list.length), {
          font: 20,
          weight: "semibold",
          lineLimit: 1,
        }),
      );
    },
    rectangular: ctx => {
      const game = games(ctx)[0];
      let score = "No games tonight";
      if (game) {
        const away = game.away.short || game.away.name;
        const home = game.home.short || game.home.name;
        score =
          game.state === "pre"
            ? `${away} at ${home}`
            : `${away} ${game.away.points} – ${game.home.points} ${home}`;
      }
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("NBA tonight", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(score, { font: 15, lineLimit: 1, minScale: 0.6 }),
        game
          ? Text(`${game.state === "pre" ? "Tip-off " : ""}${stateText(ctx, game)}`, {
              font: 15,
              lineLimit: 1,
              minScale: 0.6,
            })
          : null,
      );
    },
    inline: ctx => {
      const game = games(ctx)[0];
      if (!game) return Text("No NBA games tonight");
      const away = game.away.short || game.away.name;
      const home = game.home.short || game.home.name;
      const middle = game.state === "pre" ? "at" : `${game.away.points}–${game.home.points}`;
      return Text(`${away} ${middle} ${home} ${stateText(ctx, game)}`, {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
