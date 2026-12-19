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

// Team Next Game: your team's next opponent, the kick-off in your time zone and a countdown.
// Buttons switch between two teams; a tap opens the match page.

// Two teams by ESPN team id (the number in the team's espn.com address), with a short name.
const TEAMS = [
  { id: "359", name: "Arsenal", short: "ARS" },
  { id: "364", name: "Liverpool", short: "LIV" },
];
const LEAGUE = "eng.1"; // the ESPN league code of both teams; eng.1 is the Premier League
const API = `https://site.api.espn.com/apis/site/v2/sports/soccer/${LEAGUE}/teams/`;
const HOUR = 3600000;
const DAY = 24 * HOUR;
const MATCH_LENGTH = 2.5 * HOUR;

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

const timeText = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    timeZone: ctx.timeZone,
  }).format(ms);

const daysAway = (ctx, ms) => dayNumber(ms, ctx.timeZone) - dayNumber(ctx.now, ctx.timeZone);

function dayText(ctx, ms, long) {
  const days = daysAway(ctx, ms);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return new Intl.DateTimeFormat(ctx.locale, {
    weekday: "short",
    ...(long ? { month: "short", day: "numeric" } : {}),
    timeZone: ctx.timeZone,
  }).format(ms);
}

// A team's next game from the reply, or { none: true } when none is listed.
function readGame(reply, team) {
  const event = reply?.team?.nextEvent?.[0];
  const match = event?.competitions?.[0];
  const teamName = String(reply?.team?.shortDisplayName ?? team.name).slice(0, 30);
  const at = Date.parse(event?.date ?? "");
  if (!match || Number.isNaN(at)) return { team: teamName, none: true };
  const side = homeAway => match.competitors?.find(entry => entry.homeAway === homeAway) ?? {};
  const nameOf = entry =>
    String(entry.team?.shortDisplayName ?? entry.team?.displayName ?? "TBC").slice(0, 30);
  const link =
    event.links?.find(entry => entry.rel?.includes("summary") && entry.rel?.includes("desktop"))
      ?.href ?? "";
  return {
    team: teamName,
    at,
    home: nameOf(side("home")),
    away: nameOf(side("away")),
    homeShort: String(side("home").team?.abbreviation ?? ""),
    awayShort: String(side("away").team?.abbreviation ?? ""),
    isHome: String(side("home").id ?? side("home").team?.id) === team.id,
    league: String(event.league?.name ?? reply.team.defaultLeague?.name ?? ""),
    venue: String(match.venue?.fullName ?? ""),
    city: String(match.venue?.address?.city ?? ""),
    // Only espn.com match pages, whatever the reply says.
    url: /^https:\/\/www\.espn\.com\//.test(link)
      ? link
      : `https://www.espn.com/soccer/match/_/gameId/${encodeURIComponent(String(event.id ?? ""))}`,
  };
}

const picked = ctx => Math.min(TEAMS.length - 1, Math.max(0, ctx.state.picked));
const otherIndex = ctx => (picked(ctx) + 1) % TEAMS.length;
const gameOf = (ctx, index = picked(ctx)) => ctx.state.games?.[index] ?? null;
const isListed = game => Boolean(game && !game.none);
const opponent = game => (game.isHome ? game.away : game.home);
const versus = game => `${game.isHome ? "vs" : "at"} ${opponent(game)}`;

// "In 2 days", a live countdown in the last day, then "Playing now".
function countdown(ctx, game, size = fontSize.caption) {
  const left = game.at - ctx.now;
  const words = value => ui.text(value, size, "semibold", { color: ui.accent.text, ...plain });
  if (left <= 0) return words(left > -MATCH_LENGTH ? "Playing now" : "Kicked off");
  if (left < DAY) return HStack({ spacing: 4 }, words("In"), ui.timer(game.at, { size }));
  const days = daysAway(ctx, game.at);
  return words(`In ${days} ${days === 1 ? "day" : "days"}`);
}

const teamTabs = ctx =>
  ui.tabs(
    TEAMS.map((team, index) => [index, team.name]),
    picked(ctx),
    "pickTeam",
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// The ticket: home over away with your team in the accent, a dashed tear line, the kick-off.
function ticket(ctx, game, big) {
  return Link(
    game.url,
    HStack(
      {
        spacing: 12,
        padding: { horizontal: 16, vertical: big ? 12 : 8 },
        background: { color: palette.label, opacity: 0.06 },
        cornerRadius: 16,
        maxWidth: "infinity",
      },
      VStack(
        { align: "leading", spacing: 10, ...fullWidth },
        [
          [game.home, game.isHome],
          [game.away, !game.isHome],
        ].map(([name, isOurs]) =>
          ui.text(name, fontSize.title, "bold", {
            color: isOurs ? ui.accent.text : palette.label,
            minScale: 0.8,
          }),
        ),
      ),
      Path({
        d: [
          ["M", 0.5, 0],
          ["L", 0.5, 1],
        ],
        stroke: { color: palette.label, opacity: 0.3 },
        lineWidth: 1.5,
        dash: [3, 4],
        width: 2,
        height: big ? 72 : 56,
      }),
      VStack(
        { align: "leading", spacing: 4 },
        ui.secondary(dayText(ctx, game.at)),
        ui.text(timeText(ctx, game.at), big ? fontSize.number : 20, "bold", plain),
        countdown(ctx, game, fontSize.body),
      ),
    ),
  );
}

function otherTeamRow(ctx) {
  const game = gameOf(ctx, otherIndex(ctx));
  const row = ui.row(
    isListed(game) ? `${game.team} ${versus(game)}` : TEAMS[otherIndex(ctx)].name,
    {
      lead: ui.badge("soccer-ball", "Other team"),
      detail: isListed(game)
        ? `${dayText(ctx, game.at, true)}, ${timeText(ctx, game.at)}`
        : "No game listed",
    },
  );
  return isListed(game) ? Link(game.url, row) : row;
}

// The next 7 days, with a ball on each match day: the accent for this team, grey for the other.
function nextWeek(ctx) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  const ours = gameOf(ctx);
  const theirs = gameOf(ctx, otherIndex(ctx));
  const playsOn = (game, day) => isListed(game) && dayNumber(game.at, ctx.timeZone) === day;
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.header("Next 7 days"),
    HStack(
      { spacing: 0, ...fullWidth },
      Array.from({ length: 7 }, (_, offset) => {
        const day = today + offset;
        const ourGame = playsOn(ours, day);
        const theirGame = playsOn(theirs, day);
        let color = { color: palette.label, opacity: 0.15 };
        if (ourGame) color = ui.accent.text;
        else if (theirGame) color = palette.secondaryLabel;
        return [
          offset ? ui.space(4) : null,
          VStack(
            { spacing: 6, width: 32 },
            ui.text(
              new Intl.DateTimeFormat(ctx.locale, { weekday: "short", timeZone: "UTC" }).format(
                day * DAY,
              ),
              fontSize.caption,
              offset ? "regular" : "semibold",
              { color: offset ? palette.tertiaryLabel : palette.label },
            ),
            Icon(ourGame || theirGame ? "soccer-ball" : "circle", {
              font: fontSize.title,
              style: "fill",
              color,
              label: ourGame
                ? `${ours.team} plays`
                : theirGame
                  ? `${theirs.team} plays`
                  : "No game",
            }),
          ),
        ];
      }),
    ),
  );
}

const facts = game =>
  HStack(
    { spacing: 12, align: "top", ...fullWidth },
    [
      ["Competition", game.league || "–"],
      ["Stadium", [game.venue, game.city].filter(Boolean).join(", ") || "–"],
    ].map(([label, value]) =>
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.tertiary(label),
        ui.text(value, fontSize.body, "semibold", { lineLimit: 2 }),
      ),
    ),
  );

function nothing(ctx) {
  const name = gameOf(ctx)?.team ?? TEAMS[picked(ctx)].name;
  if (ctx.loadError && !ctx.state.games) return ui.empty("wifi-slash", name, "Games didn't load");
  return ui.empty("soccer-ball", name, ctx.state.games ? "No game listed" : "Loading games");
}

function renderSmall(ctx, game) {
  const other = TEAMS[otherIndex(ctx)];
  return VStack(
    { ...ui.root, spacing: 0 },
    isListed(game)
      ? VStack(
          { align: "leading", spacing: 2, ...fullWidth },
          ui.secondary(`${game.team} next`),
          ui.text(versus(game), fontSize.title, "bold", { minScale: 0.8, accentable: true }),
          ui.text(`${dayText(ctx, game.at)} ${timeText(ctx, game.at)}`, fontSize.body, "semibold", {
            minScale: 0.8,
          }),
          countdown(ctx, game),
        )
      : nothing(ctx),
    ui.space(8),
    ui.quietButton("pickTeam", {
      icon: "arrows-left-right",
      title: other.name,
      args: { value: otherIndex(ctx) },
    }),
  );
}

function renderMedium(ctx, game) {
  return VStack(
    { ...ui.root, spacing: 0 },
    isListed(game) ? ticket(ctx, game, false) : nothing(ctx),
    ui.space(8),
    teamTabs(ctx),
  );
}

function renderLarge(ctx, game) {
  const extraLarge = ctx.family === "extraLarge";
  const listed = isListed(game);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      listed
        ? ui.hero(`${game.team} play next`, opponent(game), game.isHome ? "At home" : "Away")
        : nothing(ctx),
      refreshButton(),
    ),
    ui.gap(12),
    listed ? [ticket(ctx, game, true), ui.gap(12)] : null,
    otherTeamRow(ctx),
    extraLarge ? [ui.gap(16), nextWeek(ctx), ui.gap(16), listed ? facts(game) : null] : null,
    ui.space(12),
    teamTabs(ctx),
  );
}

widget = {
  layout: 2,
  initialState: { picked: 0, games: null },
  refreshMinutes: 60,

  // Both teams load together, so a switch needs no new call.
  async load() {
    const replies = await Promise.all(
      TEAMS.map(async team => {
        const response = await fetch(API + encodeURIComponent(team.id));
        if (!response.ok) throw new Error(`ESPN answered ${response.status} for ${team.name}`);
        return response.json();
      }),
    );
    if (!replies.some(reply => reply?.team)) throw new Error("No team in the reply");
    return { games: replies.map((reply, index) => readGame(reply, TEAMS[index])) };
  },

  // Draw again after the next midnights, and a day before, 3 hours before, at and after kick-off.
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
    const game = gameOf(ctx);
    const times = [midnight, midnight + DAY, midnight + 2 * DAY];
    if (isListed(game))
      times.push(game.at - DAY, game.at - 3 * HOUR, game.at, game.at + MATCH_LENGTH);
    return times
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    pickTeam(ctx, args) {
      const index = Number(args?.value);
      if (Number.isInteger(index) && index >= 0 && index < TEAMS.length) ctx.state.picked = index;
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const game = gameOf(ctx);
    if (ctx.family === "small") return renderSmall(ctx, game);
    if (ctx.family === "medium") return renderMedium(ctx, game);
    return renderLarge(ctx, game);
  },

  lockScreen: {
    circular(ctx) {
      const game = gameOf(ctx);
      return VStack(
        { spacing: 0 },
        Icon("soccer-ball", { font: 17, label: "Next game" }),
        Text(isListed(game) ? dayText(ctx, game.at).slice(0, 3) : "–", {
          font: 15,
          weight: "semibold",
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const game = gameOf(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("soccer-ball", { font: 14, style: "fill" }),
          Text(`${game?.team ?? TEAMS[picked(ctx)].name} next`, {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
          }),
        ),
        Text(isListed(game) ? versus(game) : "No game listed", {
          font: 15,
          lineLimit: 1,
          minScale: 0.7,
        }),
        isListed(game)
          ? Text(`${dayText(ctx, game.at)} ${timeText(ctx, game.at)}`, { font: 15, lineLimit: 1 })
          : null,
      );
    },
    inline(ctx) {
      const game = gameOf(ctx);
      if (!isListed(game)) return Text(`${TEAMS[picked(ctx)].name} next game`);
      return Text(
        `${game.homeShort} v ${game.awayShort} ${dayText(ctx, game.at).slice(0, 3)} ${timeText(ctx, game.at)}`,
      );
    },
  },
};
