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

// F1 Driver Standings: the Formula 1 championship as a timing tower, drivers or teams.

const SEASON = "current"; // "current" or a year such as "2025"
const KEEP = 30;

const ui = designSystem("red");
const API = `https://api.jolpi.ca/ergast/f1/${SEASON}`;
const VIEWS = [
  ["drivers", "Drivers"],
  ["teams", "Teams"],
];

async function getJson(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`The standings answered ${reply.status}`);
  return reply.json();
}

const standingsOf = body => body?.MRData?.StandingsTable?.StandingsLists?.[0] ?? null;
const teamName = value =>
  String(value ?? "")
    .replace(/ F1 Team$/, "")
    .trim() || "Team"; // "Haas F1 Team" reads as "Haas"
const points = value => `${value} pts`;
const winsText = wins => (wins === 1 ? "1 win" : `${wins} wins`);

function readDrivers(list) {
  return (list?.DriverStandings ?? []).slice(0, KEEP).map(item => {
    const name = String(item.Driver?.familyName ?? item.Driver?.code ?? "Driver");
    return {
      place: Number(item.position) || 0,
      points: Number(item.points) || 0,
      name,
      code: String(item.Driver?.code || name)
        .slice(0, 3)
        .toUpperCase(),
      detail: teamName(item.Constructors?.[0]?.name),
    };
  });
}

function readTeams(list) {
  return (list?.ConstructorStandings ?? []).slice(0, KEEP).map(item => {
    const name = teamName(item.Constructor?.name);
    const wins = Number(item.wins) || 0;
    return {
      place: Number(item.position) || 0,
      points: Number(item.points) || 0,
      name,
      code: name.slice(0, 3).toUpperCase(),
      detail: wins > 0 ? winsText(wins) : "",
    };
  });
}

const viewOf = ctx => (ctx.state.view === "teams" ? "teams" : "drivers");
const entries = ctx => ctx.state[viewOf(ctx)] ?? [];
const roundText = ctx => (ctx.state.round ? `Round ${ctx.state.round}` : ctx.state.season);

// The other table, as one round button for small and medium.
const flipButton = ctx => {
  const teams = viewOf(ctx) === "teams";
  return Button(
    { action: "show", args: { value: teams ? "drivers" : "teams" } },
    Icon(teams ? "steering-wheel" : "users-three", {
      font: fontSize.caption,
      weight: "semibold",
      color: palette.label,
      width: 28,
      height: 28,
      border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
      clip: "circle",
      label: teams ? "Show drivers" : "Show teams",
    }),
  );
};

const refreshButton = ui.quietButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// A row of the tower: place, name over a bar of points against the leader, points at the end.
function standingRow(item, leader, height, short) {
  const value = ui.text(item.points, fontSize.body, "semibold", {
    color: ui.accent.text,
    label: points(item.points),
    ...plain,
  });
  return HStack(
    { spacing: short ? 8 : 12, height, ...fullWidth },
    ui.letter(item.place, { label: `Place ${item.place}` }),
    VStack(
      { align: "leading", spacing: 5, ...fullWidth },
      HStack(
        { spacing: 6, ...fullWidth },
        ui.text(short ? item.code : item.name, fontSize.body, "semibold", { minScale: 0.8 }),
        !short && item.detail ? ui.secondary(item.detail, fontSize.body, { minScale: 0.8 }) : null,
        ui.space(0),
        short ? value : null,
      ),
      ui.bar(leader > 0 ? item.points / leader : 0, { height: 6 }),
    ),
    short ? null : value,
  );
}

function tower(list, leader, room, rowHeight, short) {
  const shown = list.slice(0, ui.rowsThatFit(room, rowHeight, list.length));
  return shown.map(item => standingRow(item, leader, rowHeight, short));
}

function waiting(ctx) {
  return ui.empty(
    "flag-checkered",
    "F1 standings",
    ctx.loadError ? "No standings now" : "Loading the standings",
  );
}

function renderCompact(ctx, list) {
  const small = ctx.family === "small";
  const title = small
    ? "F1"
    : `${VIEWS.find(([key]) => key === viewOf(ctx))[1]}, ${roundText(ctx)}`;
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(title, { icon: "flag-checkered", trailing: flipButton(ctx) }),
    ui.gap(4),
    tower(list, list[0].points, ctx.height - 40 - 32, 44, small),
    ui.space(0),
  );
}

// Extra large: how the title fight stands, and who leads the other table.
function gaps(ctx, list) {
  const [first, second, third] = list;
  const teams = viewOf(ctx) === "teams";
  const other = (teams ? ctx.state.drivers : ctx.state.teams)?.[0];
  const tile = (label, value, detail) =>
    ui.panel(
      { spacing: 2 },
      ui.secondary(label, fontSize.caption),
      ui.text(value, fontSize.title, "bold", { minScale: 0.7 }),
      ui.tertiary(detail, fontSize.caption, { minScale: 0.8 }),
    );
  return HStack(
    { spacing: 8, ...fullWidth },
    second ? tile("Lead", points(first.points - second.points), `over ${second.code}`) : null,
    third ? tile("Gap to 3rd", points(first.points - third.points), third.name) : null,
    other ? tile(teams ? "Top driver" : "Top team", other.name, points(other.points)) : null,
  );
}

function renderLarge(ctx, list) {
  const leader = list[0];
  const extraLarge = ctx.family === "extraLarge";
  const title = viewOf(ctx) === "teams" ? "Leading team" : "Leader";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 8, ...fullWidth }, ui.tabs(VIEWS, viewOf(ctx), "show"), refreshButton),
    ui.gap(12),
    HStack(
      { spacing: 12, align: "bottom", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(`${title}, ${roundText(ctx)}`),
        ui.text(leader.name, fontSize.number, "bold", { minScale: 0.7 }),
      ),
      ui.text(leader.points, fontSize.hero, "bold", {
        color: ui.accent.text,
        accentable: true,
        label: points(leader.points),
        ...plain,
      }),
    ),
    ui.gap(12),
    tower(
      list.slice(1),
      leader.points,
      ctx.height - 40 - 32 - 12 - 56 - 12 - (extraLarge ? 92 : 0),
      44,
      false,
    ),
    ui.space(0),
    extraLarge ? [ui.gap(12), gaps(ctx, list)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { view: "drivers", season: "", round: "", drivers: [], teams: [] },
  refreshMinutes: 360,

  async load(ctx) {
    const [drivers, teams] = await Promise.all([
      getJson(`${API}/driverstandings/?format=json`),
      getJson(`${API}/constructorstandings/?format=json`),
    ]);
    const list = standingsOf(drivers);
    if (!list) throw new Error("No driver standings in the reply");
    ctx.state.season = String(list.season ?? "");
    ctx.state.round = String(list.round ?? "");
    ctx.state.drivers = readDrivers(list);
    ctx.state.teams = readTeams(standingsOf(teams));
  },

  actions: {
    show(ctx, args) {
      ctx.state.view = args?.value === "teams" ? "teams" : "drivers";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const list = entries(ctx);
    if (list.length === 0) return VStack({ ...ui.root, spacing: 0 }, waiting(ctx));
    if (ctx.family === "small" || ctx.family === "medium") return renderCompact(ctx, list);
    return renderLarge(ctx, list);
  },

  lockScreen: {
    circular: ctx => {
      const leader = ctx.state.drivers?.[0];
      return VStack(
        { spacing: 0 },
        Icon("flag-checkered", { font: 15, label: "Championship leader" }),
        Text(leader ? leader.code : "F1", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(leader ? String(leader.points) : "–", { font: 13, lineLimit: 1, ...plain }),
      );
    },
    rectangular: ctx => {
      const top = (ctx.state.drivers ?? []).slice(0, 3);
      if (top.length === 0) return Text("F1 standings", { font: 15, weight: "semibold" });
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        top.map(item =>
          HStack(
            { spacing: 6, ...fullWidth },
            Text(`${item.place} ${item.code}`, { font: 15, weight: "semibold", lineLimit: 1 }),
            Spacer({ minLength: 4 }),
            Text(points(item.points), { font: 15, lineLimit: 1, ...plain }),
          ),
        ),
      );
    },
    inline: ctx => {
      const leader = ctx.state.drivers?.[0];
      return Text(leader ? `F1 leader ${leader.name}, ${points(leader.points)}` : "F1 standings", {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
