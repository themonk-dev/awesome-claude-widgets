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

// League Fixtures Today: today's matches in one football league, with kick-off times and scores.

// ESPN's code for the league: eng.1 Premier League, esp.1 LaLiga, ger.1 Bundesliga,
// ita.1 Serie A, fra.1 Ligue 1, usa.1 MLS. LEAGUE_NAME is what the widget calls it.
const LEAGUE = "eng.1";
const LEAGUE_NAME = "Premier League";

const ui = designSystem("red");

const API = `https://site.api.espn.com/apis/site/v2/sports/soccer/${LEAGUE}/scoreboard?dates=`;
const ORDER = { in: 0, pre: 1, post: 2 };

const dateKey = ctx =>
  new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone }).replaceAll("-", "");

const timeText = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });

function matchFrom(event) {
  const game = event?.competitions?.[0];
  const side = where => game?.competitors?.find(team => team.homeAway === where) ?? {};
  const home = side("home");
  const away = side("away");
  const status = event?.status?.type ?? {};
  const name = team => team.team?.shortDisplayName ?? team.team?.displayName ?? "TBC";
  const link = (event?.links ?? []).find(
    item => item.rel?.includes("summary") && item.rel?.includes("desktop"),
  )?.href;
  return {
    id: String(event?.id ?? ""),
    at: Date.parse(event?.date ?? ""),
    home: name(home),
    away: name(away),
    homeCode: home.team?.abbreviation ?? "",
    awayCode: away.team?.abbreviation ?? "",
    homeGoals: String(home.score ?? "0"),
    awayGoals: String(away.score ?? "0"),
    state: status.state ?? "pre",
    detail: String(status.shortDetail ?? ""),
    venue: game?.venue?.fullName ?? "",
    url: /^https:\/\/www\.espn\.com\//.test(link ?? "")
      ? link
      : `https://www.espn.com/soccer/match/_/gameId/${encodeURIComponent(event?.id ?? "")}`,
  };
}

// Live first, then the ones to come, then full time; each by kick-off.
const matches = ctx =>
  (ctx.state.day === dateKey(ctx) ? (ctx.state.matches ?? []) : [])
    .slice()
    .sort((a, b) => (ORDER[a.state] ?? 1) - (ORDER[b.state] ?? 1) || a.at - b.at);

const isOff = match => /postp|cancel|abandon|susp|delay/i.test(match.detail);
const score = match => `${match.homeGoals}-${match.awayGoals}`;
const lead = (ctx, match) =>
  isOff(match) ? "Off" : match.state === "pre" ? timeText(ctx, match.at) : score(match);
const statusLine = match => {
  if (isOff(match)) return match.detail || "Off";
  if (match.state === "in") return `Live, ${match.detail || "now"}`;
  if (match.state === "post") return "Full time";
  return match.venue || "Kick-off";
};
const short = match =>
  `${match.homeCode || match.home} ${match.state === "pre" ? "v" : score(match)} ${match.awayCode || match.away}`;

// A row: the score or kick-off on a chip (solid while live), the two teams, the minute or FT.
function matchRow(ctx, match, height) {
  const live = match.state === "in";
  return Link(
    match.url,
    HStack(
      { spacing: 12, height, ...fullWidth },
      ui.chip(lead(ctx, match), {
        width: ctx.units.hours === 12 ? 84 : 64,
        label: live ? `Live, ${score(match)}` : lead(ctx, match),
        ...(live ? { background: ui.accent.fill, color: palette.background } : {}),
      }),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(match.home, fontSize.body, "semibold"),
        ui.text(match.away, fontSize.body, "semibold"),
      ),
      ui.text(
        live ? match.detail : match.state === "post" ? "FT" : "",
        fontSize.caption,
        "semibold",
        {
          color: live ? ui.accent.text : palette.tertiaryLabel,
          ...plain,
        },
      ),
    ),
  );
}

// Small: one match a page, as a scoreboard.
function scoreboard(ctx, match, height) {
  const side = (code, name, goals) =>
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(code || name, 20, "bold", fullWidth),
      match.state === "pre" ? null : ui.text(goals, 20, "bold", plain),
    );
  return Link(
    match.url,
    VStack(
      { align: "leading", spacing: 6, height, ...fullWidth },
      ui.text(
        match.state === "pre" ? timeText(ctx, match.at) : statusLine(match),
        fontSize.body,
        "semibold",
        {
          color: match.state === "in" ? ui.accent.text : palette.tertiaryLabel,
        },
      ),
      side(match.homeCode, match.home, match.homeGoals),
      side(match.awayCode, match.away, match.awayGoals),
    ),
  );
}

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function nothing(ctx) {
  if (ctx.loadError && !ctx.state.day)
    return ui.empty("cloud-slash", "Not loaded", "Try again soon");
  return ui.empty(
    "soccer-ball",
    ctx.state.day === dateKey(ctx) ? "No matches today" : "Loading today",
    LEAGUE_NAME,
  );
}

function totals(all) {
  const number = (name, value, live) =>
    ui.panel(
      {},
      ui.secondary(name),
      ui.text(value, fontSize.number, "bold", {
        contentTransition: "numericText",
        color: live && value > 0 ? ui.accent.text : palette.label,
      }),
    );
  const of = state => all.filter(match => match.state === state).length;
  return HStack(
    { spacing: 8, ...fullWidth },
    number("Live", of("in"), true),
    number("To come", of("pre"), false),
    number("Full time", of("post"), false),
  );
}

function goalsBlock(ctx) {
  const played = matches(ctx).filter(match => match.state !== "pre" && !isOff(match));
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text("Goals per match", fontSize.title, "semibold"),
    played.length > 0
      ? ui.columns(
          played.map(match => (Number(match.homeGoals) || 0) + (Number(match.awayGoals) || 0)),
          {
            max: 6,
            height: 40,
            labels: played.map(match => match.homeCode || "-"),
            names: played.map(match => `${match.home} v ${match.away}`),
          },
        )
      : ui.secondary("No goals yet today", fontSize.body, fullWidth),
  );
}

function renderList(ctx, all) {
  const extraLarge = ctx.family === "extraLarge";
  const medium = ctx.family === "medium";
  const room = ctx.height - 80 - (extraLarge ? 92 + 100 : 0);
  const rows = Math.max(1, ui.rowsThatFit(room, medium ? 40 : 52, 6));
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, height: 40, ...fullWidth },
      ui.header(LEAGUE_NAME, { icon: "soccer-ball" }),
      refreshButton(),
    ),
    extraLarge ? [totals(all), ui.gap(16)] : null,
    all.length > 0
      ? List(
          { id: "matches", spacing: 0 },
          all.map(match => matchRow(ctx, match, Math.floor(room / rows))),
        )
      : nothing(ctx),
    extraLarge ? [ui.gap(16), goalsBlock(ctx)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { matches: [], day: "" },
  refreshMinutes: 15,

  async load(ctx) {
    const day = dateKey(ctx);
    const response = await fetch(API + day);
    if (!response.ok) throw new Error(`Today's matches: HTTP ${response.status}`);
    const json = await response.json();
    if (!Array.isArray(json?.events)) throw new Error("No match list in the reply");
    ctx.state.matches = json.events
      .slice(0, 30)
      .map(matchFrom)
      .filter(match => match.id && !Number.isNaN(match.at));
    ctx.state.day = day;
  },

  timeline(ctx) {
    return [1, 2, 3].map(days => {
      const date = new Date(ctx.now);
      return {
        at: new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime() + 1000,
        state: {},
      };
    });
  },

  relevantNow: ctx => matches(ctx).some(match => match.state === "in"),

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const all = matches(ctx);
    if (ctx.family === "small") {
      return VStack(
        { ...ui.root, spacing: 0 },
        all.length > 0
          ? [
              ui.header("Today", { icon: "soccer-ball" }),
              ui.gap(6),
              List(
                { id: "matches", spacing: 0 },
                all.map(match => scoreboard(ctx, match, ctx.height - 64)),
              ),
            ]
          : nothing(ctx),
      );
    }
    return renderList(ctx, all);
  },

  lockScreen: {
    circular: ctx => {
      const first = matches(ctx)[0];
      return VStack(
        { spacing: 0 },
        Icon("soccer-ball", { font: 17, label: "Football" }),
        Text(first ? lead(ctx, first) : "-", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const first = matches(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(LEAGUE_NAME, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(first ? short(first) : "No matches today", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(
          first
            ? first.state === "pre"
              ? `${timeText(ctx, first.at)} kick-off`
              : statusLine(first)
            : " ",
          {
            font: 15,
            lineLimit: 1,
            minScale: 0.6,
          },
        ),
      );
    },
    inline: ctx => {
      const first = matches(ctx)[0];
      if (!first) return Text("No matches today");
      const when =
        first.state === "pre"
          ? timeText(ctx, first.at)
          : first.state === "in"
            ? first.detail
            : "FT";
      return Text(`${short(first)} ${when}`);
    },
  },
};
