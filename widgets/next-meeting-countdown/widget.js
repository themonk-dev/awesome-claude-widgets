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

// Next Meeting Countdown: your next meeting from Google Calendar with a live countdown, a Join
// button and the meetings after it.

const DAYS_AHEAD = 7;
const MOST_MEETINGS = 20;
const HAND_OVER = 10; // minutes before a meeting when it takes over from the one under way

// The video links Join may open. Each host must also be in widget.json's hosts.
const CALL_LINKS = [
  /^https:\/\/meet\.google\.com\/[a-z]+-[a-z]+-[a-z]+(\?|$)/,
  /^https:\/\/zoom\.us\/j\/\d+(\?|$)/,
  /^https:\/\/teams\.microsoft\.com\/l\/meetup-join\//,
  /^https:\/\/teams\.microsoft\.com\/meet\/[A-Za-z0-9]+(\?|$)/,
];
const EVENT_LINK = /^https:\/\/www\.google\.com\/calendar\/event\?/;

const ui = designSystem("blue");

const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const secret = { privacy: true };

// Date and time in the widget's time zone, as numbers.
function partsAt(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  return Object.fromEntries(
    parts.filter(part => part.type !== "literal").map(part => [part.type, Number(part.value)]),
  );
}

// Whole days since 1970 for the calendar day a moment falls on.
const dayNumber = (ms, timeZone) => {
  const { year, month, day } = partsAt(ms, timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
};

// The tool takes local wall time with no offset, on the hour.
const wallHour = (ms, timeZone) => {
  const { year, month, day, hour } = partsAt(ms, timeZone);
  const two = value => String(value).padStart(2, "0");
  return `${year}-${two(month)}-${two(day)}T${two(hour)}:00:00`;
};

const safeLink = (value, patterns) =>
  typeof value === "string" &&
  patterns.some(pattern => pattern.test(value)) &&
  !/[\s\\]/.test(value)
    ? value
    : "";

// Meetings only: no cancelled, declined or all-day events, and no focus or out-of-office blocks.
function readMeetings(reply) {
  const data = reply && typeof reply === "object" && "data" in reply ? reply.data : reply;
  if (data && data.events === undefined) return [];
  if (!Array.isArray(data?.events)) throw new Error("The calendar answered in another shape");
  return data.events
    .filter(event => event && event.status !== "cancelled")
    .filter(event => /^default$/i.test(event.eventType || "default"))
    .filter(
      event =>
        !(event.attendees ?? []).some(
          person => person?.self && person.responseStatus === "declined",
        ),
    )
    .map(event => ({
      title: String(event.summary || "No title").slice(0, 120),
      start: Date.parse(event.start?.dateTime),
      end: Date.parse(event.end?.dateTime),
      join: safeLink(event.conferenceUrl, CALL_LINKS),
      open: safeLink(event.htmlLink, [EVENT_LINK]),
      people: (event.attendees ?? []).filter(
        person => person && person.responseStatus !== "declined",
      ).length,
    }))
    .filter(meeting => meeting.end > meeting.start)
    .sort((a, b) => a.start - b.start);
}

// The one under way stays until the next is 10 minutes off, unless it began under 10 minutes ago.
function pick(meetings, now) {
  const current = meetings.findLast(meeting => meeting.start <= now && meeting.end > now);
  const next = meetings.find(meeting => meeting.start > now);
  if (!current) return next;
  const handOver = next && next.start - now <= HAND_OVER * MINUTE;
  return handOver && now - current.start >= HAND_OVER * MINUTE ? next : current;
}

// ends: under way, under an hour left. until: under way, longer. soon: starts within the hour.
function stageOf(meeting, now) {
  if (meeting.start <= now) return meeting.end - now < HOUR ? "ends" : "until";
  return meeting.start - now < HOUR ? "soon" : "later";
}

function length(meeting) {
  const minutes = Math.round((meeting.end - meeting.start) / MINUTE);
  const hours = Math.floor(minutes / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${hours} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`;
}

const peopleText = meeting => (meeting.people > 1 ? `${meeting.people} people` : "");
const meta = meeting => [length(meeting), peopleText(meeting)].filter(Boolean).join(", ");

// What every size needs, worked out once per render.
function viewOf(ctx) {
  const now = ctx.now;
  const meetings = ctx.state.meetings.filter(meeting => meeting.end > now);
  const meeting = pick(meetings, now);
  const today = dayNumber(now, ctx.timeZone);
  const clock = ms =>
    new Intl.DateTimeFormat(ctx.locale, {
      hour: "numeric",
      minute: "2-digit",
      hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
      timeZone: ctx.timeZone,
    }).format(ms);
  const weekday = ms =>
    new Intl.DateTimeFormat(ctx.locale, { weekday: "short", timeZone: ctx.timeZone }).format(ms);
  const dayWord = ms => {
    const ahead = dayNumber(ms, ctx.timeZone) - today;
    if (ahead <= 0) return "Today";
    return ahead === 1 ? "Tomorrow" : weekday(ms);
  };
  const when = item =>
    item.start <= now
      ? "Now"
      : dayNumber(item.start, ctx.timeZone) === today
        ? clock(item.start)
        : `${weekday(item.start)} ${clock(item.start)}`;
  return {
    now,
    meetings,
    meeting,
    rest: meeting ? meetings.filter(item => item !== meeting) : [],
    stage: meeting ? stageOf(meeting, now) : "",
    today,
    clock,
    dayWord,
    when,
  };
}

// The line over the countdown.
function stageLabel(view, meeting) {
  const stage = stageOf(meeting, view.now);
  if (stage === "ends") return "Now, ends in";
  if (stage === "until") return "Now, until";
  if (stage === "soon") return `${view.clock(meeting.start)}, starts in`;
  return view.dayWord(meeting.start);
}

function shortLabel(view, meeting) {
  const labels = { ends: "Ends in", until: "Now, until", soon: "Starts in" };
  return labels[stageOf(meeting, view.now)] ?? view.dayWord(meeting.start);
}

// Parts

const isLive = stage => stage === "ends" || stage === "soon";

// A live countdown within the hour, else the clock time.
function countdown(view, meeting, size) {
  const stage = stageOf(meeting, view.now);
  if (isLive(stage)) return ui.timer(stage === "ends" ? meeting.end : meeting.start, { size });
  return ui.text(view.clock(stage === "until" ? meeting.end : meeting.start), size, "bold", {
    accentable: true,
    minScale: 0.7,
    contentTransition: "numericText",
  });
}

// Join opens the video link. Without one, Open opens the event in Calendar.
function joinButton(meeting) {
  if (meeting.join) return ui.linkButton(meeting.join, "Join", { icon: "video-camera" });
  if (meeting.open) return ui.linkButton(meeting.open, "Open", { icon: "calendar" });
  return null;
}

const opens = (meeting, node) => (meeting.open ? Link(meeting.open, node) : node);

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// A meeting row: a bar that marks the one up next, then the title over when and how long.
const meetingRow = (view, meeting, { height, size = fontSize.body, next = false }) =>
  opens(
    meeting,
    HStack(
      { spacing: 12, height, ...fullWidth },
      Capsule({
        fill: next ? ui.accent.fill : { color: palette.label, opacity: 0.2 },
        width: 4,
        height: Math.min(40, height - 14),
        accentable: next,
      }),
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.text(meeting.title, size, "semibold", { ...secret, ...fullWidth }),
        ui.secondary(`${view.when(meeting)}, ${length(meeting)}`, size, {
          ...secret,
          ...fullWidth,
        }),
      ),
    ),
  );

function restList(ctx, view, height) {
  if (view.rest.length === 0) {
    return VStack(
      { align: "leading", spacing: 6, ...stretch, frameAlign: "topLeading" },
      ui.text("Then", fontSize.title, "semibold"),
      ui.secondary(ctx.state.more ? "More this week, not loaded" : "Nothing else this week"),
    );
  }
  const count = `${view.rest.length}${ctx.state.more ? "+" : ""}`;
  return List(
    { id: "rest", spacing: 0 },
    Header(
      { height: 28 },
      ui.header(`${count} more ${view.rest.length === 1 ? "meeting" : "meetings"}`),
    ),
    view.rest.map((meeting, index) => meetingRow(view, meeting, { height, next: index === 0 })),
  );
}

// Meetings on each of the next 7 days.
function nextWeek(ctx, view) {
  const days = Array.from({ length: 7 }, (_, index) => view.today + index);
  const counts = days.map(
    day => view.meetings.filter(meeting => dayNumber(meeting.start, ctx.timeZone) === day).length,
  );
  const weekdayOf = width => day =>
    new Date(day * DAY).toLocaleDateString(ctx.locale, { weekday: width, timeZone: "UTC" });
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.header("Next 7 days", {
      trailing: `${counts.reduce((sum, count) => sum + count, 0)} meetings`,
    }),
    ui.columns(counts, {
      max: Math.max(4, ...counts),
      height: 36,
      width: 10,
      current: 0,
      labels: days.map(weekdayOf("narrow")),
      names: days.map(weekdayOf("long")),
    }),
  );
}

// Small: one meeting a page, the next first.
function renderSmall(ctx, view) {
  const all = [view.meeting, ...view.rest];
  return VStack(
    { ...ui.root, spacing: 0 },
    List(
      { id: "next", spacing: 0 },
      Header({ height: 28 }, ui.header("Next", { icon: "calendar" })),
      all.map(meeting => {
        const stage = stageOf(meeting, view.now);
        return VStack(
          { align: "leading", spacing: 2, height: ctx.height - 68, ...fullWidth },
          opens(
            meeting,
            ui.text(meeting.title, fontSize.body, "semibold", { ...secret, ...fullWidth }),
          ),
          HStack(
            { spacing: 4, align: "firstTextBaseline", ...fullWidth },
            stage === "soon" ? ui.secondary("in") : null,
            stage === "until"
              ? ui.text("Now", fontSize.number, "bold", { color: ui.accent.text, accentable: true })
              : countdown(view, meeting, fontSize.number),
          ),
          ui.tertiary(stage === "later" ? view.dayWord(meeting.start) : length(meeting)),
          ui.space(),
          joinButton(meeting),
        );
      }),
    ),
  );
}

function renderMedium(ctx, view) {
  const meeting = view.meeting;
  const all = [meeting, ...view.rest];
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    List(
      { id: "next", spacing: 0 },
      Header({ height: 28 }, ui.header("Next", { icon: "calendar" })),
      all.map(item =>
        meetingRow(view, item, {
          height: Math.floor((ctx.height - 68) / 2),
          size: fontSize.caption,
          next: item === meeting,
        }),
      ),
    ),
    VStack(
      { align: "leading", spacing: 2, width: 124, maxHeight: "infinity" },
      HStack(
        { spacing: 4, ...fullWidth },
        ui.secondary(shortLabel(view, meeting), fontSize.body, fullWidth),
        refreshButton(),
      ),
      opens(meeting, countdown(view, meeting, fontSize.hero)),
      ui.space(),
      joinButton(meeting),
    ),
  );
}

function renderLarge(ctx, view) {
  const meeting = view.meeting;
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 12 },
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.secondary(stageLabel(view, meeting), fontSize.body, fullWidth),
        refreshButton(),
      ),
      HStack(
        { spacing: 12, align: "bottom", ...fullWidth },
        opens(meeting, HStack(fullWidth, countdown(view, meeting, 48))),
        joinButton(meeting),
      ),
      opens(
        meeting,
        VStack(
          { align: "leading", spacing: 4, ...fullWidth },
          ui.text(meeting.title, fontSize.title, "semibold", {
            ...secret,
            lineLimit: 2,
            ...fullWidth,
          }),
          ui.secondary(
            view.stage === "ends" || view.stage === "until"
              ? `From ${view.clock(meeting.start)}, ${meta(meeting)}`
              : meta(meeting),
            fontSize.body,
            { ...secret, ...fullWidth },
          ),
        ),
      ),
    ),
    extraLarge ? nextWeek(ctx, view) : null,
    restList(ctx, view, 52),
  );
}

function nothing(ctx) {
  const state = ctx.state;
  let message = ["calendar-check", "All clear", "No meetings this week"];
  if (!state.at) {
    message = ctx.loadError
      ? ["wifi-slash", "No events now", "Calendar didn't load"]
      : ["calendar", "Opening", "Calendar"];
  } else if (state.more) {
    message = ["cloud-slash", "No events now", "More are waiting to load"];
  }
  return VStack(ui.root, ui.empty(...message));
}

// Moments when the picture changes on its own: an hour before, ten minutes before, the start,
// ten minutes in, an hour before the end and the end.
function moments(ctx) {
  const now = ctx.now;
  const { hour, minute, second } = partsAt(now, ctx.timeZone);
  const midnight = now + DAY - ((hour * 60 + minute) * 60 + second) * 1000 - (now % 1000) + 1000;
  const marks = ctx.state.meetings
    .filter(meeting => meeting.end > now)
    .slice(0, 5)
    .flatMap(({ start, end }) => [
      start - HOUR + 1000,
      start - HAND_OVER * MINUTE,
      start,
      start + HAND_OVER * MINUTE,
      end - HOUR + 1000,
      end,
    ]);
  return [...new Set([...marks, midnight])]
    .filter(at => at > now)
    .sort((a, b) => a - b)
    .slice(0, 40);
}

widget = {
  layout: 2,
  initialState: { meetings: [], more: false, at: 0 },
  refreshMinutes: 30,

  async load(ctx) {
    const reply = await connector.call("list_events", {
      startTime: wallHour(ctx.now, ctx.timeZone),
      endTime: wallHour(ctx.now + DAYS_AHEAD * DAY, ctx.timeZone),
      pageSize: 25,
      orderBy: "startTime",
    });
    const ahead = readMeetings(reply).filter(meeting => meeting.end > ctx.now);
    const data = reply && typeof reply === "object" && "data" in reply ? reply.data : reply;
    return {
      meetings: ahead.slice(0, MOST_MEETINGS),
      more: ahead.length > MOST_MEETINGS || Boolean(data?.nextPageToken),
      at: ctx.now,
    };
  },

  timeline(ctx) {
    return moments(ctx).map(at => ({ at, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const view = viewOf(ctx);
    if (!view.meeting) return nothing(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular(ctx) {
      const view = viewOf(ctx);
      const meeting = view.meeting;
      const line = { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 };
      let value = Text("Free", line);
      if (meeting && isLive(view.stage)) {
        value = Text(
          { date: view.stage === "ends" ? meeting.end : meeting.start, style: "timer" },
          { ...line, monospacedDigit: true },
        );
      } else if (meeting) {
        value = Text(view.clock(view.stage === "until" ? meeting.end : meeting.start), line);
      }
      return VStack(
        { spacing: 0 },
        Icon(meeting?.join ? "video-camera" : "calendar", { font: 15, label: "Next meeting" }),
        value,
      );
    },
    rectangular(ctx) {
      const view = viewOf(ctx);
      const meeting = view.meeting;
      const line = { font: 15, lineLimit: 1, minScale: 0.6 };
      if (!meeting) {
        return VStack(
          { align: "leading", spacing: 0, ...fullWidth },
          Text("Meetings", { ...line, weight: "semibold" }),
          Text(ctx.state.at ? "None this week" : "Opening", line),
        );
      }
      const status = isLive(view.stage)
        ? HStack(
            { spacing: 4, ...fullWidth },
            Text(view.stage === "ends" ? "Now, ends in" : "Starts in", {
              font: 15,
              fixedSize: true,
            }),
            Text(
              { date: view.stage === "ends" ? meeting.end : meeting.start, style: "timer" },
              { font: 15, monospacedDigit: true, lineLimit: 1 },
            ),
          )
        : Text(
            view.stage === "until"
              ? `Now, until ${view.clock(meeting.end)}`
              : `${view.dayWord(meeting.start)} ${view.clock(meeting.start)}`,
            line,
          );
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(meeting.title, { ...line, weight: "semibold", ...secret }),
        status,
        Text(meta(meeting), { ...line, color: palette.secondaryLabel }),
      );
    },
    inline(ctx) {
      const view = viewOf(ctx);
      const meeting = view.meeting;
      if (!meeting) return Text("No meetings this week", { lineLimit: 1, minScale: 0.6 });
      if (isLive(view.stage)) {
        return HStack(
          { spacing: 4 },
          Text(view.stage === "ends" ? "Ends in" : "Meeting in", { fixedSize: true }),
          Text({ date: view.stage === "ends" ? meeting.end : meeting.start, style: "timer" }),
        );
      }
      const lead = view.stage === "until" ? "Now" : view.clock(meeting.start);
      return Text(`${lead} ${meeting.title}`, { lineLimit: 1, minScale: 0.6, ...secret });
    },
  },
};
