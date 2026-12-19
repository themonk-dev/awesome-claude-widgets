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

// Jet Lag Shifter: how far to move bedtime and wake time each night before a trip.

const TRIP_DATE = "2026-12-21"; // the day you fly
const DESTINATION = "Asia/Tokyo"; // time zone you fly to
const PLACE = "Tokyo";
const BED = "23:00"; // your usual bedtime
const WAKE = "07:00"; // your usual wake time
const STEP_MINUTES = 60; // how far to move each night
const NIGHTS = 3; // nights before the trip to start
const DAY = 86400000;

const ui = designSystem("purple");

const minutesOf = time => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};
const dayNumber = iso => Math.round(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY);
const TRIP_DAY = dayNumber(TRIP_DATE);

// Wall clock parts of a moment in a time zone, as numbers.
function wallClock(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const part = type => Number(parts.find(item => item.type === type).value);
  return {
    year: part("year"),
    month: part("month"),
    day: part("day"),
    hour: part("hour"),
    minute: part("minute"),
  };
}

// Minutes a time zone is ahead of UTC at a moment.
function offsetMinutes(timeZone, ms) {
  const at = Math.floor(ms / 60000) * 60000;
  const wall = wallClock(at, timeZone);
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute);
  return Math.round((asUtc - at) / 60000);
}

const today = ctx => {
  const { year, month, day } = wallClock(ctx.now, ctx.timeZone);
  return Math.round(Date.UTC(year, month - 1, day) / DAY);
};

// The plan: flying east moves bed earlier, west later, one step a night up to the whole gap.
function makePlan(ctx) {
  const noon = TRIP_DAY * DAY + DAY / 2;
  const gap = offsetMinutes(DESTINATION, noon) - offsetMinutes(ctx.timeZone, noon);
  let shift = gap;
  if (shift > 720) shift -= 1440;
  if (shift < -720) shift += 1440;
  const total = Math.abs(shift);
  const count = total ? Math.min(NIGHTS, Math.ceil(total / STEP_MINUTES)) : 0;
  const sign = shift > 0 ? -1 : 1;
  const steps = Array.from({ length: count }, (_, index) => {
    const by = Math.min(total, (index + 1) * STEP_MINUTES);
    return {
      day: TRIP_DAY - count + index,
      by,
      bed: minutesOf(BED) + sign * by,
      wake: minutesOf(WAKE) + sign * by,
    };
  });
  return { gap, east: shift > 0, steps };
}

function progress(ctx) {
  const plan = makePlan(ctx);
  const day = today(ctx);
  const done = ctx.state.done ?? [];
  const current = plan.steps.find(item => !done.includes(item.day) && item.day >= day) ?? null;
  return {
    plan,
    day,
    done,
    current,
    number: current ? plan.steps.indexOf(current) + 1 : 0,
    made: plan.steps.filter(item => done.includes(item.day)).length,
  };
}

function clock(ctx, minutes) {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  const hours = Math.floor(wrapped / 60);
  const mins = String(wrapped % 60).padStart(2, "0");
  if (ctx.units?.hours === 12) return `${hours % 12 || 12}:${mins} ${hours < 12 ? "AM" : "PM"}`;
  return `${String(hours).padStart(2, "0")}:${mins}`;
}

const dateText = (ctx, day, options = { weekday: "short", month: "short", day: "numeric" }) =>
  new Date(day * DAY).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });
const hoursText = minutes => `${minutes % 60 ? (minutes / 60).toFixed(1) : minutes / 60} h`;
const shiftText = (plan, by) => `${hoursText(by)} ${plan.east ? "earlier" : "later"}`;

function bedLabel(ctx, view) {
  if (view.current.day === view.day) return "Bed tonight";
  if (view.current.day === view.day + 1) return "Bed tomorrow";
  return `Bed ${dateText(ctx, view.current.day, { weekday: "long" })}`;
}

function afterPlan(view) {
  if (view.day < TRIP_DAY) return "Ready";
  return view.day === TRIP_DAY ? "Trip day" : "Trip over";
}

const afterLine = (ctx, view) =>
  view.day <= TRIP_DAY
    ? `On ${PLACE} time`
    : `${PLACE} was ${dateText(ctx, TRIP_DAY, { month: "short", day: "numeric" })}`;

const tonight = (ctx, view) =>
  view.current
    ? ui.hero(
        bedLabel(ctx, view),
        clock(ctx, view.current.bed),
        `Wake ${clock(ctx, view.current.wake)}`,
      )
    : ui.hero(`${PLACE} trip`, afterPlan(view), afterLine(ctx, view));

const nightsRing = (view, diameter) => {
  const count = view.plan.steps.length;
  return ui.ring(
    diameter,
    count ? view.made / count : 0,
    ui.icon("moon", 17, `${view.made} of ${count} nights done`),
  );
};

// Done keeps its place; once every step is done it becomes Start over.
const buttons = (view, short) =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("undo", {
      icon: "arrow-bend-up-left",
      label: "Undo",
      enabled: view.done.length > 0,
    }),
    view.current
      ? ui.primaryButton("done", { icon: "check", title: "Done", label: "Step done" })
      : ui.primaryButton("reset", {
          icon: "arrow-counter-clockwise",
          title: short ? "Again" : "Start over",
          label: "Start over",
        }),
  );

function stepRow(ctx, view, item, index) {
  const finished = view.done.includes(item.day);
  const missed = !finished && item.day < view.day;
  const now = view.current === item;
  return ui.row(dateText(ctx, item.day), {
    lead: finished ? ui.badge("check", "Done") : ui.letter(index + 1, { done: missed }),
    detail: `Bed ${clock(ctx, item.bed)}, up ${clock(ctx, item.wake)}`,
    value: now ? shiftText(view.plan, item.by) : null,
    height: 52,
  });
}

const tripRow = (ctx, view) =>
  ui.row(dateText(ctx, TRIP_DAY), {
    lead: ui.badge("airplane-takeoff", "Trip"),
    detail: `Fly to ${PLACE}, ${hoursText(Math.abs(view.plan.gap))} ${view.plan.gap > 0 ? "ahead" : "behind"}`,
    height: 52,
  });

const lightTip = view =>
  ui.panel(
    { spacing: 4 },
    HStack(
      { spacing: 8 },
      ui.icon("sun", fontSize.body, "Light"),
      ui.text("Light helps", fontSize.body, "semibold"),
    ),
    ui.secondary(
      view.plan.east
        ? "Bright light soon after you wake. Dim screens and lamps for 2 hours before bed."
        : "Bright light late in the day. Keep mornings dim, with shades or a hat outside.",
      fontSize.caption,
      { lineLimit: 3 },
    ),
  );

function renderSmall(ctx, view) {
  const label = view.current ? bedLabel(ctx, view) : `${PLACE} trip`;
  const value = view.current ? clock(ctx, view.current.bed) : afterPlan(view);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.hero(label, value),
    ui.tertiary(
      view.current ? `Step ${view.number} of ${view.plan.steps.length}` : afterLine(ctx, view),
    ),
    ui.space(8),
    buttons(view, true),
  );
}

function renderMedium(ctx, view) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      tonight(ctx, view),
      ui.space(8),
      buttons(view, false),
    ),
    nightsRing(view, 84),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 12, align: "top", ...fullWidth }, tonight(ctx, view), nightsRing(view, 80)),
    ui.gap(12),
    view.plan.steps.map((item, index) => stepRow(ctx, view, item, index)),
    extraLarge ? [tripRow(ctx, view), ui.gap(12), lightTip(view)] : null,
    ui.space(8),
    buttons(view, false),
  );
}

widget = {
  layout: 2,
  initialState: { done: [] },
  refreshMinutes: 720,

  // The step moves on at midnight: redraw just after the next three.
  timeline(ctx) {
    const wall = wallClock(ctx.now, ctx.timeZone);
    const elapsed = (wall.hour * 60 + wall.minute) * 60000 + (ctx.now % 60000);
    const midnight = ctx.now - elapsed + DAY + 1000;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY, state: {} }));
  },

  actions: {
    done(ctx) {
      const view = progress(ctx);
      if (view.current) ctx.state.done = [...view.done, view.current.day];
    },
    undo(ctx) {
      ctx.state.done = (ctx.state.done ?? []).slice(0, -1);
    },
    reset(ctx) {
      ctx.state.done = [];
    },
  },

  render(ctx) {
    const view = progress(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular: ctx => {
      const view = progress(ctx);
      return VStack(
        { spacing: 0 },
        Icon("moon", { font: 15, style: "fill", label: "Bed" }),
        Text(view.current ? clock(ctx, view.current.bed) : afterPlan(view), {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const view = progress(ctx);
      const line = text => Text(text, { font: 15, lineLimit: 1, minScale: 0.6 });
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(
          view.current ? `${bedLabel(ctx, view)} ${clock(ctx, view.current.bed)}` : `${PLACE} trip`,
          {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
            minScale: 0.6,
          },
        ),
        line(view.current ? `Wake ${clock(ctx, view.current.wake)}` : afterPlan(view)),
        line(
          view.current ? `Step ${view.number} of ${view.plan.steps.length}` : afterLine(ctx, view),
        ),
      );
    },
    inline: ctx => {
      const view = progress(ctx);
      return Text(
        view.current ? `Bed at ${clock(ctx, view.current.bed)}` : `${PLACE}: ${afterPlan(view)}`,
        { lineLimit: 1, minScale: 0.6 },
      );
    },
  },

  control: ctx => {
    const view = progress(ctx);
    return view.current
      ? {
          title: "Step done",
          value: `Bed ${clock(ctx, view.current.bed)}`,
          icon: "bed",
          action: "done",
        }
      : { title: "Steps done", value: afterPlan(view), icon: "check", action: "done" };
  },
};
