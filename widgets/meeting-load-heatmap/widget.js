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

// Meeting Load Heatmap: hours in meetings per weekday from Google Calendar, for the past 4 weeks,
// this week and next week. A stronger dot means more hours.

const MIN_PEOPLE = 2; // count an event only with at least this many people, you included
const FULL_DAY = 6; // meeting hours that make a day's dot full strength
const PAST_WEEKS = 4;
const WEEKS = PAST_WEEKS + 2; // past weeks, this week and next week
const MOST_PAGES = 3;
const DAY = 86400000;
const CALENDAR_DAY = "https://calendar.google.com/calendar/r/day/";
const LETTERS = ["M", "T", "W", "T", "F"];
const THIS_WEEK = WEEKS - 2;
const NEXT_WEEK = WEEKS - 1;

const ui = designSystem("blue");

// The day number (days since 1970) and the minute of the day, as the calendar reads in a zone.
function localTime(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const value = type => Number(parts.find(part => part.type === type).value);
  return {
    day: Date.UTC(value("year"), value("month") - 1, value("day")) / DAY,
    minute: value("hour") * 60 + value("minute"),
  };
}

const mondayOf = day => day - ((day + 3) % 7); // day 0, 1 Jan 1970, was a Thursday
const isoDate = day => new Date(day * DAY).toISOString().slice(0, 10);
const dayLink = day => CALENDAR_DAY + isoDate(day).split("-").map(Number).join("/");

const hoursText = (ctx, minutes) => {
  const hours = minutes >= 600 ? Math.round(minutes / 60) : Math.round(minutes / 30) / 2;
  return `${hours.toLocaleString(ctx.locale, { maximumFractionDigits: 1 })} h`;
};

// How strong a day's dot is: none, or a quarter up to full at FULL_DAY hours.
const strength = minutes =>
  minutes > 0 ? Math.min(1, 0.25 + (0.75 * minutes) / (FULL_DAY * 60)) : 0;

// Reads up to MOST_PAGES pages of events. `more` says pages were left unread.
async function readEvents(input) {
  const events = new Map();
  let token = null;
  for (let page = 0; page < MOST_PAGES; page++) {
    const reply = await connector.call(
      "list_events",
      token ? { ...input, pageToken: token } : input,
    );
    const result = reply?.data ?? reply;
    // Google leaves the list out when there are no events.
    if (result?.events === undefined && result?.timeZone) break;
    if (!Array.isArray(result?.events)) throw new Error("Calendar gave an unexpected reply");
    for (const event of result.events) if (event?.id) events.set(String(event.id), event);
    token =
      typeof result.nextPageToken === "string" && result.nextPageToken
        ? result.nextPageToken
        : null;
    if (!token) break;
  }
  return { events: [...events.values()], more: token !== null };
}

// Whether an event is a meeting that counts: timed, not cancelled or declined, a normal event
// (not focus time or out of office) and with enough people.
function counts(event) {
  if (event.status === "cancelled") return false;
  if (!/^default$/i.test(event.eventType ?? "default")) return false;
  if (!event.start?.dateTime || !event.end?.dateTime) return false;
  const people = Array.isArray(event.attendees) ? event.attendees : [];
  if (people.some(person => person?.self && person.responseStatus === "declined")) return false;
  const going = people.filter(person => person?.responseStatus !== "declined").length;
  return Math.max(1, going) >= MIN_PEOPLE;
}

// Minutes in meetings on each day from `first`, with overlapping meetings counted once.
function minutesByDay(events, first, timeZone) {
  const spans = Array.from({ length: WEEKS * 7 }, () => []);
  let lastDay = first;
  for (const event of events.filter(counts)) {
    const start = Date.parse(event.start.dateTime);
    const end = Date.parse(event.end.dateTime);
    if (!(end > start)) continue;
    const from = localTime(start, timeZone);
    const to = localTime(end - 1, timeZone);
    lastDay = Math.max(lastDay, from.day);
    for (let day = from.day; day <= to.day && day - from.day < 7; day++) {
      const index = day - first;
      if (index < 0 || index >= spans.length) continue;
      const startMinute = day === from.day ? from.minute : 0;
      const endMinute = day === to.day ? to.minute + 1 : 1440;
      spans[index].push([startMinute, endMinute]);
    }
  }
  const minutes = spans.map(list => {
    list.sort((a, b) => a[0] - b[0]);
    let total = 0;
    let reached = 0;
    for (const [start, end] of list) {
      if (end > reached) {
        total += end - Math.max(start, reached);
        reached = end;
      }
    }
    return total;
  });
  return { minutes, lastDay };
}

// Everything a render needs, worked out once.
function view(ctx) {
  const { first, minutes, more, lastDay } = ctx.state;
  const selected = ctx.state.week === "next" ? NEXT_WEEK : THIS_WEEK;
  const today = localTime(ctx.now, ctx.timeZone).day;
  const dayOf = (week, weekday) => first + week * 7 + weekday;
  const minutesOn = (week, weekday) => minutes[week * 7 + weekday] ?? 0;
  const weekTotal = week => LETTERS.reduce((sum, _, weekday) => sum + minutesOn(week, weekday), 0);
  // With pages left unread, weeks from the last day read on may be short, so they get a +.
  const totalText = week =>
    `${hoursText(ctx, weekTotal(week))}${more && dayOf(week, 6) >= lastDay ? "+" : ""}`;
  const pastWeeks = Array.from({ length: PAST_WEEKS }, (_, week) => week);
  const average = pastWeeks.reduce((sum, week) => sum + weekTotal(week), 0) / PAST_WEEKS;
  const byWeekday = LETTERS.map(
    (_, weekday) => pastWeeks.reduce((sum, week) => sum + minutesOn(week, weekday), 0) / PAST_WEEKS,
  );
  return { selected, today, dayOf, minutesOn, weekTotal, totalText, average, byWeekday };
}

const weekTabs = data =>
  ui.tabs(
    [
      ["this", "This week"],
      ["next", "Next week"],
    ],
    data.selected === NEXT_WEEK ? "next" : "this",
    "show",
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const dot = (minutes, size) =>
  Circle({
    fill: minutes > 0 ? { color: ui.accent.fill, opacity: strength(minutes) } : ui.track,
    width: size,
    height: size,
  });

// The hours of the selected week, with the 4-week average.
const hoursLine = (ctx, data) =>
  HStack(
    { spacing: 8, align: "firstTextBaseline", ...fullWidth },
    ui.text(data.totalText(data.selected), fontSize.number, "bold", { ...plain, accentable: true }),
    ui.secondary("in meetings", fontSize.body, fullWidth),
    ui.tertiary(`Avg ${hoursText(ctx, data.average)}`),
  );

function weekLabel(ctx, data, week) {
  if (week === THIS_WEEK) return "This";
  if (week === NEXT_WEEK) return "Next";
  return new Intl.DateTimeFormat(ctx.locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(data.dayOf(week, 0) * DAY);
}

// Six weeks as rows of day dots. Each dot opens its day in Calendar; today has a ring.
function grid(ctx, data, rowHeight) {
  const size = Math.min(26, rowHeight - 10);
  return VStack(
    { spacing: 0, ...fullWidth },
    HStack(
      { spacing: 0, height: 18, ...fullWidth },
      ui.tertiary("Week", fontSize.caption, { width: 56, frameAlign: "leading" }),
      LETTERS.map(letter =>
        ui.tertiary(letter, fontSize.caption, { maxWidth: "infinity", textAlign: "center" }),
      ),
      ui.tertiary("Hours", fontSize.caption, { width: 52, frameAlign: "trailing" }),
    ),
    Array.from({ length: WEEKS }, (empty, week) => {
      const isSelected = week === data.selected;
      return HStack(
        { spacing: 0, height: rowHeight, ...fullWidth },
        ui.text(weekLabel(ctx, data, week), fontSize.caption, isSelected ? "semibold" : "regular", {
          color: isSelected ? palette.label : palette.tertiaryLabel,
          width: 56,
          frameAlign: "leading",
        }),
        LETTERS.map((_, weekday) => {
          const day = data.dayOf(week, weekday);
          return Link(
            dayLink(day),
            ZStack(
              { height: rowHeight, maxWidth: "infinity" },
              dot(data.minutesOn(week, weekday), size),
              day === data.today
                ? Circle({ stroke: palette.label, lineWidth: 2, width: size + 7, height: size + 7 })
                : null,
            ),
          );
        }),
        ui.text(data.totalText(week), fontSize.caption, isSelected ? "semibold" : "regular", {
          color: isSelected ? ui.accent.text : palette.tertiaryLabel,
          width: 52,
          frameAlign: "trailing",
          ...plain,
        }),
      );
    }),
  );
}

// The selected week as five day keys, each opening its day.
const dayKeys = (ctx, data) =>
  HStack(
    { spacing: 0, ...fullWidth },
    LETTERS.map((letter, weekday) => {
      const day = data.dayOf(data.selected, weekday);
      const minutes = data.minutesOn(data.selected, weekday);
      const isToday = day === data.today;
      return Link(
        dayLink(day),
        VStack(
          { spacing: 4, maxWidth: "infinity" },
          ui.text(letter, fontSize.caption, isToday ? "semibold" : "regular", {
            color: isToday ? ui.accent.text : palette.tertiaryLabel,
          }),
          dot(minutes, 12),
          ui.text(hoursText(ctx, minutes), fontSize.caption, "semibold", plain),
        ),
      );
    }),
  );

// A small grid of the six weeks, for medium.
const miniGrid = data =>
  VStack(
    { spacing: 4, label: "Meeting hours, 6 weeks" },
    Array.from({ length: WEEKS }, (empty, week) =>
      HStack(
        { spacing: 4 },
        LETTERS.map((_, weekday) => dot(data.minutesOn(week, weekday), 10)),
      ),
    ),
  );

const weekdayAverages = (ctx, data) =>
  VStack(
    { spacing: 8, ...fullWidth },
    ui.header("Average by weekday", { trailing: "Last 4 weeks" }),
    ui.columns(data.byWeekday, {
      max: Math.max(60, ...data.byWeekday),
      height: 64,
      width: 14,
      labels: LETTERS,
      names: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(
        (name, weekday) => `${name}, ${hoursText(ctx, data.byWeekday[weekday])}`,
      ),
    }),
  );

function renderSmall(ctx, data) {
  const isNext = data.selected === NEXT_WEEK;
  const thisWeekToday = !isNext && data.today >= data.dayOf(THIS_WEEK, 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      ui.hero(isNext ? "Next week" : "This week", data.totalText(data.selected)),
      ui.iconButton("show", {
        icon: isNext ? "arrow-left" : "arrow-right",
        label: isNext ? "Show this week" : "Show next week",
      }),
    ),
    ui.space(),
    ui.columns(
      LETTERS.map((_, weekday) => data.minutesOn(data.selected, weekday)),
      {
        max: FULL_DAY * 60,
        height: 34,
        current: thisWeekToday ? data.today - data.dayOf(THIS_WEEK, 0) : -1,
        labels: LETTERS,
        names: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      },
    ),
  );
}

function renderMedium(ctx, data) {
  return VStack(
    { ...ui.root, spacing: 8 },
    HStack({ spacing: 8, ...fullWidth }, weekTabs(data), refreshButton()),
    HStack(
      { spacing: 16, align: "top", ...stretch },
      miniGrid(data),
      VStack(
        { align: "leading", spacing: 8, ...fullWidth },
        HStack(
          { spacing: 6, align: "firstTextBaseline", ...fullWidth },
          ui.text(data.totalText(data.selected), fontSize.body, "bold", {
            ...plain,
            accentable: true,
          }),
          ui.secondary("in meetings", fontSize.body, fullWidth),
        ),
        dayKeys(ctx, data),
      ),
    ),
  );
}

function renderLarge(ctx, data) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 40 - 41 - 18 - 24 - (extraLarge ? 120 : 0);
  return VStack(
    { ...ui.root, spacing: 8 },
    HStack({ spacing: 8, ...fullWidth }, weekTabs(data), refreshButton()),
    hoursLine(ctx, data),
    grid(ctx, data, Math.min(48, Math.floor(room / WEEKS))),
    extraLarge ? [ui.space(8), weekdayAverages(ctx, data)] : null,
  );
}

const weekWords = (ctx, week) => hoursText(ctx, view(ctx).weekTotal(week));

widget = {
  layout: 2,
  initialState: { first: 0, minutes: [], lastDay: 0, more: false, loaded: false, week: "this" },
  refreshMinutes: 60,

  async load(ctx) {
    const first = mondayOf(localTime(ctx.now, ctx.timeZone).day) - PAST_WEEKS * 7;
    const { events, more } = await readEvents({
      startTime: `${isoDate(first)}T00:00:00`,
      endTime: `${isoDate(first + WEEKS * 7)}T00:00:00`,
      pageSize: 100,
      orderBy: "startTime",
    });
    // Only minutes per day are kept: no titles, times or people.
    const { minutes, lastDay } = minutesByDay(events, first, ctx.timeZone);
    return { first, minutes, lastDay, more, loaded: true };
  },

  // Draw again after the next few midnights, so today's ring moves on.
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
    return [0, 1, 2].map(days => ({ at: midnight + days * DAY, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
    // Tabs pass { value }; small's arrow passes nothing and flips the week.
    show(ctx, args) {
      const flipped = ctx.state.week === "next" ? "this" : "next";
      ctx.state.week = (args?.value ?? flipped) === "next" ? "next" : "this";
    },
  },

  render(ctx) {
    if (!ctx.state.loaded) {
      return VStack(
        { ...ui.root },
        ctx.loadError
          ? ui.empty("cloud-slash", "No events now", "Calendar didn't load")
          : ui.empty("calendar", "Meeting hours", "Opening"),
      );
    }
    const data = view(ctx);
    if (ctx.family === "small") return renderSmall(ctx, data);
    if (ctx.family === "medium") return renderMedium(ctx, data);
    return renderLarge(ctx, data);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("calendar", { font: 15, label: "Meeting hours" }),
        Text(ctx.state.loaded ? weekWords(ctx, THIS_WEEK) : "–", {
          font: 15,
          weight: "semibold",
          minScale: 0.6,
        }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Meetings", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(ctx.state.loaded ? `${weekWords(ctx, THIS_WEEK)} this week` : "Opening", {
          font: 15,
          lineLimit: 1,
        }),
        ctx.state.loaded
          ? Text(`${weekWords(ctx, NEXT_WEEK)} next week`, { font: 15, lineLimit: 1 })
          : null,
      ),
    inline: ctx =>
      Text(
        ctx.state.loaded ? `${weekWords(ctx, THIS_WEEK)} of meetings this week` : "Meeting hours",
      ),
  },
};
