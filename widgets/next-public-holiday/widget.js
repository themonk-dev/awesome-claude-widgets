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

// Next Public Holiday: the next public holiday in your country, with its name, date and days to go.

const COUNTRY = "GB"; // 2-letter country code: GB, US, DE, FR, IN and so on
// Also keep the holidays of one part of the country, as date.nager.at names it ("GB-ENG",
// "US-CA", "DE-BY"), or "" for national ones only.
const REGION = "GB-ENG";
const DAY = 86400000;

const ui = designSystem("orange");

const API = `https://date.nager.at/api/v3/NextPublicHolidays/${COUNTRY}`;

// Holiday dates are plain calendar days, so they are kept and formatted as UTC midnights.
const todayKey = ctx => new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });
const dateText = (ctx, holiday, options) =>
  new Date(Date.parse(`${holiday.date}T00:00:00Z`)).toLocaleDateString(ctx.locale, {
    timeZone: "UTC",
    ...options,
  });
const shortDate = (ctx, holiday) => dateText(ctx, holiday, { month: "short", day: "numeric" });
const midDate = (ctx, holiday) =>
  dateText(ctx, holiday, { weekday: "short", month: "short", day: "numeric" });
const longDate = (ctx, holiday) =>
  dateText(ctx, holiday, { weekday: "long", month: "long", day: "numeric" });

// The holidays from today on, each with its days to go.
const upcoming = ctx => {
  const today = Date.parse(`${todayKey(ctx)}T00:00:00Z`);
  return (ctx.state.list ?? [])
    .map(holiday => ({
      ...holiday,
      days: Math.round((Date.parse(`${holiday.date}T00:00:00Z`) - today) / DAY),
    }))
    .filter(holiday => holiday.days >= 0);
};

function daysToGo(days) {
  if (days === 0) return "Today";
  return days === 1 ? "Tomorrow" : `${days} days`;
}

const viewOf = ctx => ctx.state.view;

const toggleButton = ctx =>
  ui.iconButton("toggle", {
    icon: viewOf(ctx) === "list" ? "calendar-dots" : "list-bullets",
    label: viewOf(ctx) === "list" ? "Show the next holiday" : "Show the coming holidays",
  });

const refreshButton = () =>
  ui.iconButton("refresh", { icon: "arrows-clockwise", label: "Refresh" });

// A calendar page: the month on a tinted band, the day large under it, the weekday last.
const calendarPage = (ctx, holiday, size) =>
  VStack(
    {
      spacing: 0,
      width: size,
      height: size,
      background: { color: palette.label, opacity: 0.06 },
      cornerRadius: 16,
      label: longDate(ctx, holiday),
    },
    ui.text(dateText(ctx, holiday, { month: "short" }), fontSize.caption, "bold", {
      color: ui.accent.text,
      textCase: "uppercase",
      height: Math.round(size * 0.28),
      maxWidth: "infinity",
      background: ui.track,
    }),
    VStack(
      { spacing: 0, ...stretch },
      ui.text(
        dateText(ctx, holiday, { day: "numeric" }),
        size >= 96 ? fontSize.hero : fontSize.number,
        "bold",
      ),
      ui.secondary(dateText(ctx, holiday, { weekday: "short" })),
    ),
  );

// Days to go, big, then the name and a date line.
const countdown = (ctx, holiday, { label, nameSize, line }) =>
  VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    label ? ui.secondary(holiday.days === 0 ? "Public holiday" : "Next holiday") : null,
    ui.text(daysToGo(holiday.days), fontSize.hero, "bold", {
      minScale: 0.7,
      accentable: true,
      color: ui.accent.text,
    }),
    ui.text(holiday.name, nameSize, "semibold", { lineLimit: 2, ...fullWidth }),
    line ? ui.secondary(line, fontSize.body, fullWidth) : null,
  );

const thenLine = (ctx, after) => (after ? `Then ${shortDate(ctx, after)}` : null);

const holidayRow = (ctx, holiday) =>
  HStack(
    { spacing: 12, height: 40, ...fullWidth },
    ui.chip(shortDate(ctx, holiday), { width: 76, minScale: 0.8 }),
    ui.text(holiday.name, fontSize.body, "semibold", fullWidth),
  );

const holidayList = (ctx, holidays, room) =>
  holidays.slice(0, ui.rowsThatFit(room, 40)).map(holiday => holidayRow(ctx, holiday));

function renderSmall(ctx, holidays) {
  if (viewOf(ctx) === "list") {
    return VStack(
      { ...ui.root, align: "leading", spacing: 0 },
      HStack({ spacing: 8, ...fullWidth }, ui.header("Coming up"), toggleButton(ctx)),
      ui.gap(4),
      holidays
        .slice(0, 2)
        .map(holiday =>
          VStack(
            { align: "leading", spacing: 2, height: 38, ...fullWidth },
            ui.text(holiday.name, fontSize.body, "semibold", fullWidth),
            ui.secondary(`${shortDate(ctx, holiday)}, ${daysToGo(holiday.days)}`, fontSize.caption),
          ),
        ),
    );
  }
  return ZStack(
    { ...ui.root, align: "topTrailing" },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.space(),
      countdown(ctx, holidays[0], { nameSize: fontSize.body, line: midDate(ctx, holidays[0]) }),
    ),
    toggleButton(ctx),
  );
}

function renderMedium(ctx, holidays) {
  if (viewOf(ctx) === "list") {
    return VStack(
      { ...ui.root, align: "leading", spacing: 0 },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.header("Coming up"),
        refreshButton(),
        toggleButton(ctx),
      ),
      ui.gap(4),
      holidayList(ctx, holidays, ctx.height - 40 - 44),
      ui.space(),
    );
  }
  return HStack(
    { ...ui.root, spacing: 16 },
    calendarPage(ctx, holidays[0], ctx.height - 40),
    countdown(ctx, holidays[0], { nameSize: fontSize.title, line: thenLine(ctx, holidays[1]) }),
    VStack({ spacing: 0, maxHeight: "infinity" }, toggleButton(ctx), ui.space(), refreshButton()),
  );
}

function renderLarge(ctx, holidays) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 16, align: "top", ...fullWidth },
      calendarPage(ctx, holidays[0], 104),
      countdown(ctx, holidays[0], {
        label: true,
        nameSize: fontSize.title,
        line: thenLine(ctx, holidays[1]),
      }),
      refreshButton(),
    ),
    ui.space(12),
    ui.header("Coming up"),
    ui.gap(4),
    holidays.length > 1
      ? holidayList(ctx, holidays.slice(1), ctx.height - 40 - 140 - 24)
      : ui.secondary("No more holidays listed", fontSize.body, fullWidth),
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { list: null, view: "next" },
  refreshMinutes: 1440,

  async load(ctx) {
    const reply = await fetch(API);
    if (!reply.ok) throw new Error(`Holidays for ${COUNTRY} failed (${reply.status})`);
    const holidays = await reply.json();
    if (!Array.isArray(holidays)) throw new Error("No holiday list in the reply");
    ctx.state.list = holidays
      .filter(item => /^\d{4}-\d{2}-\d{2}/.test(item?.date ?? ""))
      .filter(item => item.global || (REGION && (item.counties ?? []).includes(REGION)))
      .map(item => ({
        date: item.date.slice(0, 10),
        name: String(item.localName || item.name || "Holiday"),
      }))
      .slice(0, 20);
  },

  // Days to go change at midnight, so draw the next 3 midnights ahead.
  timeline(ctx) {
    const entries = [];
    let day = todayKey(ctx);
    for (let at = ctx.now - (ctx.now % 900000) + 900000; entries.length < 3; at += 900000) {
      const key = new Date(at).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });
      if (key !== day) {
        entries.push({ at: at + 1000, state: {} });
        day = key;
      }
    }
    return entries;
  },

  actions: {
    toggle(ctx) {
      ctx.state.view = viewOf(ctx) === "list" ? "next" : "list";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const holidays = upcoming(ctx);
    if (holidays.length === 0) {
      let title = "Loading holidays";
      if (ctx.loadError) title = "No holiday list right now";
      else if (ctx.state.list) title = "No holidays found";
      return VStack(
        ui.root,
        ui.empty("calendar-x", title, ctx.state.list ? "Check the country code" : null),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, holidays);
    if (ctx.family === "medium") return renderMedium(ctx, holidays);
    return renderLarge(ctx, holidays);
  },

  lockScreen: {
    circular: ctx => {
      const next = upcoming(ctx)[0];
      const counting = next && next.days > 1;
      return VStack(
        { spacing: 0 },
        Text(counting ? String(next.days) : next ? daysToGo(next.days) : "None", {
          font: counting ? 20 : 13,
          weight: "bold",
          minScale: 0.6,
          lineLimit: 1,
        }),
        Text(counting ? "days" : "holiday", { font: 13, lineLimit: 1 }),
      );
    },
    rectangular: ctx => {
      const next = upcoming(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(next ? next.name : "No holiday found", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.7,
        }),
        Text(next ? longDate(ctx, next) : "", { font: 15, lineLimit: 1, minScale: 0.7 }),
        Text(next ? daysToGo(next.days) : "", { font: 15, lineLimit: 1 }),
      );
    },
    inline: ctx => {
      const next = upcoming(ctx)[0];
      if (!next) return Text("No holiday found");
      return Text(
        next.days > 1
          ? `${next.name} in ${next.days} days`
          : `${next.name} ${daysToGo(next.days).toLowerCase()}`,
      );
    },
  },
};
