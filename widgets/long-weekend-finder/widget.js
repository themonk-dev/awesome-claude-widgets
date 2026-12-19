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

// Long Weekend Finder: the long weekends still to come, made by public holidays next to a
// Saturday or Sunday, from the Nager.Date public holiday list.

const COUNTRY = "GB"; // two-letter country code, like US, DE or IE
const REGION = "GB-ENG"; // adds one region's holidays, as Nager.Date names it, or "" for none
const MOST_WEEKENDS = 12;

const ui = designSystem("blue");

const API = "https://date.nager.at/api/v3/PublicHolidays/";
const DAY = 86400000;

// Days are counted as whole days since 1970, so they add and compare as plain numbers.
const dayNumber = isoDate => Date.parse(isoDate) / DAY;
const today = ctx =>
  dayNumber(new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone }));
const dateOf = day => new Date(day * DAY);
const weekday = day => dateOf(day).getUTCDay(); // 0 is Sunday
const say = (ctx, day, options) =>
  dateOf(day).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });

// A long weekend: 3 or more days off in a row, Saturdays, Sundays and holidays, with at least
// one holiday in it. Only those that haven't ended yet.
function longWeekends(ctx) {
  const holidays = new Map((ctx.state.holidays ?? []).map(holiday => [holiday.day, holiday.name]));
  const isOff = day => holidays.has(day) || weekday(day) === 0 || weekday(day) === 6;
  const now = today(ctx);
  const found = [];
  for (const day of [...holidays.keys()].sort((a, b) => a - b)) {
    if (found.length && day <= found.at(-1).last) continue;
    let first = day;
    let last = day;
    while (isOff(first - 1)) first -= 1;
    while (isOff(last + 1)) last += 1;
    if (last - first < 2 || last < now) continue;
    const days = Array.from({ length: last - first + 1 }, (_, index) => first + index);
    found.push({
      first,
      last,
      days,
      names: [...new Set(days.map(each => holidays.get(each)).filter(Boolean))],
      holidays: days.filter(each => holidays.has(each)),
    });
  }
  return found.slice(0, MOST_WEEKENDS);
}

function toGo(ctx, weekend) {
  const days = weekend.first - today(ctx);
  if (days <= 0) return "On now";
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}

const shortDate = (ctx, day) =>
  `${say(ctx, day, { weekday: "short" })} ${say(ctx, day, { day: "numeric", month: "short" })}`;
const dates = (ctx, weekend) =>
  `${shortDate(ctx, weekend.first)} to ${shortDate(ctx, weekend.last)}`;
const holidayNames = weekend => weekend.names.join(" and ");
const daysOff = weekend => `${weekend.days.length} days off`;

function calendarLink(weekend) {
  const date = dateOf(weekend.first);
  return `https://calendar.google.com/calendar/r/day/${date.getUTCFullYear()}/${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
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

// The days of a weekend as tiles: holidays filled, Saturdays and Sundays outlined.
function dayTiles(ctx, weekend, size) {
  return HStack(
    { spacing: 6 },
    weekend.days.map(day => {
      const holiday = weekend.holidays.includes(day);
      const ink = holiday ? palette.background : palette.label;
      return VStack(
        {
          spacing: 0,
          width: size,
          height: size,
          cornerRadius: 10,
          label: `${say(ctx, day, { weekday: "long", day: "numeric", month: "long" })}, ${holiday ? "holiday" : "weekend"}`,
          ...(holiday
            ? { background: ui.accent.fill }
            : { border: { color: { color: palette.label, opacity: 0.3 }, width: 2 } }),
        },
        size >= 36
          ? ui.text(say(ctx, day, { weekday: "narrow" }), fontSize.caption, "semibold", {
              color: ink,
              opacity: 0.8,
            })
          : null,
        ui.text(say(ctx, day, { day: "numeric" }), fontSize.body, "bold", { color: ink }),
      );
    }),
  );
}

const weekendRow = (ctx, weekend, { height, size }) =>
  Link(
    calendarLink(weekend),
    HStack(
      { spacing: 12, height, ...fullWidth },
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.text(holidayNames(weekend), size, "semibold", fullWidth),
        ui.secondary(dates(ctx, weekend), size, fullWidth),
      ),
      ui.text(`${weekend.days.length} days`, size, "semibold", {
        color: ui.accent.text,
        ...plain,
      }),
    ),
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function weekendList(ctx, weekends, { title, height, size }) {
  if (weekends.length === 0) {
    return ui.empty(
      "calendar-blank",
      ctx.state.holidays ? "No long weekend ahead" : "Loading holidays",
      REGION || COUNTRY,
    );
  }
  return List(
    { id: "weekends", spacing: 0 },
    Header({ height: 40 }, ui.header(title, { icon: "calendar-blank", trailing: refreshButton() })),
    weekends.map(weekend => weekendRow(ctx, weekend, { height, size })),
  );
}

// Days off in long weekends, by month, for the next 12 months.
function byMonth(ctx, weekends) {
  const start = dateOf(today(ctx));
  const months = Array.from(
    { length: 12 },
    (_, index) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1)),
  );
  const sameMonth = (day, month) =>
    dateOf(day).getUTCFullYear() === month.getUTCFullYear() &&
    dateOf(day).getUTCMonth() === month.getUTCMonth();
  const counts = months.map(
    month => weekends.flatMap(weekend => weekend.days).filter(day => sameMonth(day, month)).length,
  );
  const monthName = width => month =>
    month.toLocaleDateString(ctx.locale, { month: width, timeZone: "UTC" });
  return VStack(
    { spacing: 6, ...fullWidth },
    ui.text("Days off by month", fontSize.title, "semibold", fullWidth),
    ui.columns(counts, {
      max: Math.max(4, ...counts),
      height: 40,
      labels: months.map(monthName("narrow")),
      names: months.map(monthName("long")),
    }),
  );
}

function renderSmall(ctx, next) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.hero("Long weekend", next ? toGo(ctx, next) : "–"),
    ui.space(8),
    ui.text(next ? daysOff(next) : "None found yet", fontSize.body, "semibold", {
      color: ui.accent.text,
      ...fullWidth,
    }),
    ui.gap(4),
    ui.secondary(next ? `From ${shortDate(ctx, next.first)}` : "–", fontSize.body, fullWidth),
  );
}

function renderLarge(ctx, weekends) {
  const next = weekends[0];
  const extraLarge = ctx.family === "extraLarge";
  const tile =
    next && next.days.length > 4
      ? Math.floor((160 - 6 * (next.days.length - 1)) / next.days.length)
      : 38;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "bottom", ...fullWidth },
      ui.hero(
        next ? "Next long weekend" : "Long weekends",
        next ? toGo(ctx, next) : "–",
        extraLarge && next ? `${holidayNames(next)}, ${daysOff(next)}` : undefined,
      ),
      next ? dayTiles(ctx, next, tile) : null,
    ),
    ui.gap(12),
    extraLarge ? [byMonth(ctx, weekends), ui.gap(16)] : null,
    weekendList(ctx, weekends, {
      title: "Coming up",
      height: extraLarge ? 56 : 48,
      size: extraLarge ? fontSize.body : fontSize.caption,
    }),
  );
}

widget = {
  layout: 2,
  initialState: { holidays: null },
  refreshMinutes: 1440,

  // Days to go change at midnight.
  timeline(ctx) {
    const first = ctx.now + untilMidnight(ctx) + 1000;
    return [0, 1, 2].map(day => ({ at: first + day * DAY, state: {} }));
  },

  // This year's holidays and next year's, national ones and the region's.
  async load(ctx) {
    const year = dateOf(today(ctx)).getUTCFullYear();
    const holidays = [];
    for (const each of [year, year + 1]) {
      const response = await fetch(`${API}${each}/${COUNTRY}`);
      if (!response.ok) throw new Error(`Nager.Date answered ${response.status}`);
      const list = await response.json();
      if (!Array.isArray(list)) throw new Error(`No holiday list for ${each}`);
      for (const holiday of list) {
        const inRegion = REGION && (holiday?.counties ?? []).includes(REGION);
        if (!holiday?.date || !(holiday.global || inRegion)) continue;
        const day = dayNumber(holiday.date);
        if (!Number.isInteger(day)) continue;
        holidays.push({
          day,
          name: String(holiday.localName ?? holiday.name ?? "Holiday").slice(0, 40),
        });
      }
    }
    return { holidays: holidays.slice(0, 80) };
  },

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    if (!ctx.state.holidays && ctx.loadError) {
      return VStack(ui.root, ui.empty("wifi-slash", "No holidays now", "They load again soon"));
    }
    const weekends = longWeekends(ctx);
    if (ctx.family === "small") return renderSmall(ctx, weekends[0]);
    if (ctx.family === "medium") {
      return VStack(
        { ...ui.root, spacing: 0 },
        weekendList(ctx, weekends, { title: "Long weekends", height: 44, size: fontSize.caption }),
      );
    }
    return renderLarge(ctx, weekends);
  },

  lockScreen: {
    circular(ctx) {
      const next = longWeekends(ctx)[0];
      const days = next ? Math.max(0, next.first - today(ctx)) : null;
      return VStack(
        { spacing: 0 },
        Icon("calendar-blank", { font: 17, label: "Long weekend" }),
        Text(days === null ? "–" : `${days}d`, {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const next = longWeekends(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(next ? `Long weekend ${toGo(ctx, next).toLowerCase()}` : "Long weekend", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(next ? holidayNames(next) : "None found yet", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(next ? dates(ctx, next) : "–", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
          color: palette.secondaryLabel,
        }),
      );
    },
    inline(ctx) {
      const next = longWeekends(ctx)[0];
      return Text(next ? `Long weekend ${toGo(ctx, next).toLowerCase()}` : "No long weekend found");
    },
  },
};
