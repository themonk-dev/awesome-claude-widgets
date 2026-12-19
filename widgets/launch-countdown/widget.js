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

// Launch Countdown: the next rocket launch with a live countdown, the pad and its status, from
// The Space Devs' Launch Library 2. The free API allows about 15 calls an hour, so the widget
// loads once an hour and on Refresh.

const COMPANY = ""; // part of a company's name, such as "SpaceX"; empty shows every company

const ui = designSystem("blue");
const API = `https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=${COMPANY ? 30 : 10}`;
const HOUR = 3600000;
const LIVE = 48 * HOUR; // a live clock within two days of lift-off
const GONE = 30 * 60000; // a launch drops off half an hour after lift-off
const DONE = new Set(["Success", "Failure", "Partial Failure"]);
// Launch times known only to the month, quarter or year.
const LOOSE = new Set(["M", "Q", "Y", "H1", "H2", "Q1", "Q2", "Q3", "Q4"]);

const format = (ctx, ms, options) =>
  new Intl.DateTimeFormat(ctx.locale, { timeZone: ctx.timeZone, ...options }).format(ms);
const clock = (ctx, ms) =>
  format(ctx, ms, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12 });

const isLoose = launch => LOOSE.has(launch.precision);
const isDayOnly = launch => launch.precision === "DAY";
const isLive = (ctx, launch) =>
  !isLoose(launch) && !isDayOnly(launch) && launch.net - ctx.now < LIVE;

const upcoming = ctx =>
  (ctx.state.launches ?? []).filter(
    launch => launch.net > ctx.now - GONE && !DONE.has(launch.status),
  );
const chosen = ctx => {
  const all = upcoming(ctx);
  return all.find(launch => launch.id === ctx.state.pick) ?? all[0] ?? null;
};

function daysAway(ctx, launch) {
  const days = Math.max(1, Math.round((launch.net - ctx.now) / (24 * HOUR)));
  return `${days} ${days === 1 ? "day" : "days"}`;
}

// "Fri 11:12 PM", "Dec 24 4:00 PM", or "March 2027" for a loose date.
function liftOff(ctx, launch) {
  if (isLoose(launch)) return format(ctx, launch.net, { month: "long", year: "numeric" });
  const soon = launch.net - ctx.now < 6 * 24 * HOUR;
  const day = format(
    ctx,
    launch.net,
    soon ? { weekday: "short" } : { month: "short", day: "numeric" },
  );
  return isDayOnly(launch) ? day : `${day} ${clock(ctx, launch.net)}`;
}

function shortWait(ctx, launch) {
  const hours = (launch.net - ctx.now) / HOUR;
  if (hours < 1) return "Soon";
  return hours < 48 ? `${Math.floor(hours)}h` : `${Math.round(hours / 24)}d`;
}

const statusWord = status => ({ Hold: "Hold", "In Flight": "Flying" })[status] ?? status;

// A web search for the launch: the API's own links can point anywhere.
const pageOf = launch =>
  `https://www.google.com/search?q=${encodeURIComponent(`${launch.rocket} ${launch.mission} launch`)}`;

// The countdown: a live clock within two days, else the days to go or the month.
function countdown(ctx, launch, size) {
  if (isLive(ctx, launch)) return ui.timer(launch.net, { size });
  const words = isLoose(launch)
    ? format(ctx, launch.net, { month: "short", year: "numeric" })
    : daysAway(ctx, launch);
  return ui.text(words, size, "bold", { color: ui.accent.text, minScale: 0.7, accentable: true });
}

const nextButton = ctx =>
  ui.iconButton("next", {
    icon: "arrow-right",
    label: "Next launch",
    enabled: upcoming(ctx).length > 1,
  });
const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const fact = (label, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.tertiary(label),
    ui.text(value || "–", fontSize.body, "semibold", { lineLimit: 2, minScale: 0.85 }),
  );

const summary = (ctx, launch, size) =>
  Link(
    pageOf(launch),
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary(launch.rocket, fontSize.body, { minScale: 0.85 }),
      countdown(ctx, launch, size),
      ui.text(launch.mission, fontSize.body, "semibold", { minScale: 0.85 }),
    ),
  );

function later(ctx, launch, count) {
  const rest = upcoming(ctx)
    .filter(other => other.id !== launch.id)
    .slice(0, count);
  return VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    ui.header("Then"),
    rest.map(other =>
      Link(
        pageOf(other),
        ui.row(other.mission, {
          lead: ui.letter(other.company.slice(0, 1) || "?", { label: other.company }),
          detail: other.rocket,
          value: isLive(ctx, other)
            ? liftOff(ctx, other)
            : isLoose(other)
              ? format(ctx, other.net, { month: "short" })
              : daysAway(ctx, other),
          height: 52,
        }),
      ),
    ),
  );
}

function renderEmpty(ctx) {
  const [title, note] = ctx.state.launches
    ? ["No launch listed", "Launch Library has none ahead"]
    : ctx.loadError
      ? ["No launches yet", "Launch Library didn't answer"]
      : ["Loading launches", "From Launch Library 2"];
  return VStack({ ...ui.root, spacing: 0 }, ui.empty("rocket-launch", title, note));
}

function renderSmall(ctx, launch) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(isLive(ctx, launch) ? "Lift-off in" : "Lift-off", fontSize.body, fullWidth),
      nextButton(ctx),
    ),
    countdown(ctx, launch, fontSize.number),
    ui.space(4),
    ui.text(launch.mission, fontSize.body, "semibold", {
      lineLimit: 2,
      minScale: 0.85,
      ...fullWidth,
    }),
  );
}

function renderMedium(ctx, launch) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { spacing: 0, width: 168, maxHeight: "infinity" },
      summary(ctx, launch, fontSize.number),
      ui.space(8),
      HStack(
        { spacing: 8, ...fullWidth },
        ui.chip(statusWord(launch.status)),
        ui.space(),
        nextButton(ctx),
      ),
    ),
    VStack(
      { spacing: 8, ...stretch, frameAlign: "topLeading" },
      fact("Pad", launch.pad),
      fact("Lift-off", liftOff(ctx, launch)),
    ),
  );
}

function renderLarge(ctx, launch) {
  const extraLarge = ctx.family === "extraLarge";
  const window =
    launch.windowEnd > launch.windowStart
      ? `${clock(ctx, launch.windowStart)} to ${clock(ctx, launch.windowEnd)}`
      : clock(ctx, launch.windowStart);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      summary(ctx, launch, fontSize.hero),
      VStack(
        { spacing: 8, align: "trailing" },
        ui.chip(statusWord(launch.status)),
        nextButton(ctx),
      ),
    ),
    ui.gap(12),
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      fact("Pad", launch.pad),
      fact("From", launch.place),
    ),
    ui.gap(12),
    extraLarge
      ? [
          HStack(
            { spacing: 12, align: "top", ...fullWidth },
            fact("Lift-off", liftOff(ctx, launch)),
            isLoose(launch) || isDayOnly(launch)
              ? fact("Status", launch.status)
              : fact("Window", window),
          ),
          ui.gap(16),
        ]
      : null,
    ZStack(
      { align: "topTrailing", ...fullWidth },
      later(ctx, launch, extraLarge ? 4 : 2),
      refreshButton(),
    ),
    ui.space(),
  );
}

function readLaunch(item) {
  const [rocketName, missionName] = String(item.name ?? "").split(" | ");
  const net = Date.parse(item.net);
  return {
    id: String(item.id),
    rocket: item.rocket?.configuration?.full_name ?? rocketName ?? "Rocket",
    shortRocket: item.rocket?.configuration?.name ?? rocketName ?? "Rocket",
    mission: item.mission?.name ?? missionName ?? rocketName ?? "Launch",
    status: item.status?.abbrev ?? "TBD",
    precision: item.net_precision?.abbrev ?? "MIN",
    net,
    windowStart: Date.parse(item.window_start ?? item.net) || net,
    windowEnd: Date.parse(item.window_end ?? item.net) || net,
    pad: item.pad?.name ?? "",
    place: item.pad?.location?.name ?? "",
    company: item.launch_service_provider?.name ?? "",
  };
}

widget = {
  layout: 2,
  initialState: { launches: null, pick: null },
  refreshMinutes: 60,

  async load(ctx) {
    const response = await fetch(API);
    if (!response.ok) throw new Error(`Launch Library answered ${response.status}`);
    const results = (await response.json())?.results;
    if (!Array.isArray(results)) throw new Error("No list of launches in the reply");
    const company = COMPANY.toLowerCase();
    ctx.state.launches = results
      .filter(
        item =>
          !company ||
          String(item?.launch_service_provider?.name ?? "")
            .toLowerCase()
            .includes(company),
      )
      .map(readLaunch)
      .filter(launch => Number.isFinite(launch.net))
      .slice(0, 10);
  },

  // Each hour: days left go down, the live clock starts, and launches that went drop off.
  timeline(ctx) {
    const next = Math.ceil((ctx.now + 1000) / HOUR) * HOUR;
    return Array.from({ length: 8 }, (_, index) => ({ at: next + index * HOUR, state: {} }));
  },

  actions: {
    next(ctx) {
      const all = upcoming(ctx);
      if (all.length === 0) return;
      const index = all.indexOf(chosen(ctx));
      ctx.state.pick = all[(index + 1) % all.length].id;
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const launch = chosen(ctx);
    if (!launch) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, launch);
    if (ctx.family === "medium") return renderMedium(ctx, launch);
    return renderLarge(ctx, launch);
  },

  lockScreen: {
    circular: ctx => {
      const launch = chosen(ctx);
      return VStack(
        { spacing: 0 },
        Icon("rocket-launch", { font: 17, style: "fill", label: "Next launch" }),
        Text(launch ? shortWait(ctx, launch) : "None", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const launch = chosen(ctx);
      if (!launch) return Text("No launch listed", { font: 15 });
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("rocket-launch", { font: 14, style: "fill" }),
          Text(launch.rocket, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        ),
        Text(launch.mission, { font: 15, lineLimit: 1, minScale: 0.6 }),
        isLive(ctx, launch)
          ? Text({ date: launch.net, style: "timer" }, { font: 15, monospacedDigit: true })
          : Text(liftOff(ctx, launch), { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => {
      const launch = chosen(ctx);
      return Text(
        launch ? `${launch.shortRocket} in ${shortWait(ctx, launch)}` : "No launch listed",
        {
          lineLimit: 1,
          minScale: 0.6,
        },
      );
    },
  },
};
