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

// In Season Now: the fruit and vegetables in season this month, with Fruit and Veg buttons.

// The region the list is for. For another region, change it and each food's months:
// "1-3,9-12" means January to March and September to December.
const REGION = "UK";
const FOODS = [
  ["Apples", "fruit", "1-3,8-12"],
  ["Pears", "fruit", "1-2,9-12"],
  ["Rhubarb", "fruit", "1-7"],
  ["Blood oranges", "fruit", "1-3"],
  ["Seville oranges", "fruit", "1-2"],
  ["Clementines", "fruit", "1,11-12"],
  ["Cranberries", "fruit", "10-12"],
  ["Pomegranates", "fruit", "10-12"],
  ["Strawberries", "fruit", "5-9"],
  ["Cherries", "fruit", "6-8"],
  ["Gooseberries", "fruit", "6-8"],
  ["Raspberries", "fruit", "6-10"],
  ["Blackcurrants", "fruit", "7-8"],
  ["Redcurrants", "fruit", "7-8"],
  ["Blueberries", "fruit", "7-9"],
  ["Blackberries", "fruit", "8-10"],
  ["Plums", "fruit", "8-10"],
  ["Damsons", "fruit", "9-10"],
  ["Quinces", "fruit", "10-11"],
  ["Elderberries", "fruit", "8-9"],
  ["Beetroot", "veg", "1-2,6-12"],
  ["Brussels sprouts", "veg", "1-2,10-12"],
  ["Savoy cabbage", "veg", "1-3,9-12"],
  ["Red cabbage", "veg", "1-3,9-12"],
  ["Carrots", "veg", "1-3,6-12"],
  ["Cauliflower", "veg", "1-4,9-12"],
  ["Celeriac", "veg", "1-3,9-12"],
  ["Kale", "veg", "1-3,9-12"],
  ["Leeks", "veg", "1-4,9-12"],
  ["Parsnips", "veg", "1-3,9-12"],
  ["Swede", "veg", "1-3,10-12"],
  ["Turnips", "veg", "1-3,10-12"],
  ["Sprouting broccoli", "veg", "2-5"],
  ["Spring greens", "veg", "3-5"],
  ["Wild garlic", "veg", "3-5"],
  ["Asparagus", "veg", "4-6"],
  ["Radishes", "veg", "4-9"],
  ["Spinach", "veg", "4-9"],
  ["Lettuce", "veg", "5-9"],
  ["New potatoes", "veg", "5-7"],
  ["Broad beans", "veg", "6-8"],
  ["Peas", "veg", "6-9"],
  ["Courgettes", "veg", "6-9"],
  ["Tomatoes", "veg", "6-10"],
  ["Runner beans", "veg", "7-10"],
  ["Sweetcorn", "veg", "8-9"],
  ["Pumpkins", "veg", "9-11"],
  ["Butternut squash", "veg", "9-12"],
];
const DAY = 86400000;

const ui = designSystem("green");
const KINDS = [
  ["veg", "Veg"],
  ["fruit", "Fruit"],
];

const monthNow = ctx =>
  Number(
    new Intl.DateTimeFormat("en-US", { month: "numeric", timeZone: ctx.timeZone }).format(ctx.now),
  );
const monthName = (ctx, month) =>
  new Intl.DateTimeFormat(ctx.locale, { month: "long", timeZone: "UTC" }).format(
    Date.UTC(2026, month - 1, 15),
  );
const shiftMonth = (month, by) => ((month - 1 + by + 12) % 12) + 1;

// Whether a food's months ("1-3,9-12") include a month.
const inSeason = (months, month) =>
  months.split(",").some(range => {
    const [first, last = first] = range.split("-").map(Number);
    return month >= first && month <= last;
  });

// Foods of a kind in season this month: what starts this month first, then A to Z.
function foodsNow(kind, month) {
  return FOODS.filter(([, foodKind, months]) => foodKind === kind && inSeason(months, month))
    .map(([name, , months]) => ({
      name,
      months,
      isNew: !inSeason(months, shiftMonth(month, -1)),
      isLast: !inSeason(months, shiftMonth(month, 1)),
    }))
    .sort((a, b) => Number(b.isNew) - Number(a.isNew) || a.name.localeCompare(b.name));
}

const comingNext = month =>
  FOODS.filter(
    ([, , months]) => inSeason(months, shiftMonth(month, 1)) && !inSeason(months, month),
  ).map(([name]) => name);

// "New, until April", "Until March" or "Last month".
function untilText(ctx, food, month) {
  if (food.isLast) return "Last month";
  let end = month;
  for (let step = 0; step < 11 && inSeason(food.months, shiftMonth(end, 1)); step++) {
    end = shiftMonth(end, 1);
  }
  return `${food.isNew ? "New, until" : "Until"} ${monthName(ctx, end)}`;
}

// The year as 12 dots, January to December: its months filled, this month larger.
const yearStrip = (food, month) =>
  HStack(
    { spacing: 3, label: `${food.name} months` },
    Array.from({ length: 12 }, (_, index) => {
      const size = index + 1 === month ? 9 : 6;
      return Circle({
        fill: inSeason(food.months, index + 1) ? ui.accent.fill : ui.track,
        width: size,
        height: size,
      });
    }),
  );

const foodRow = (ctx, food, month, { height, withYear }) =>
  HStack(
    { spacing: 10, height, ...fullWidth },
    ui.letter(food.name[0], { done: food.isLast, label: food.name }),
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.text(food.name, fontSize.caption, "semibold"),
      ui.text(untilText(ctx, food, month), fontSize.caption, food.isNew ? "semibold" : "regular", {
        color: food.isNew ? ui.accent.text : palette.secondaryLabel,
      }),
    ),
    withYear ? yearStrip(food, month) : null,
  );

const foodList = (ctx, foods, month, options) =>
  List(
    { id: "foods", spacing: 0 },
    foods.map(food => foodRow(ctx, food, month, options)),
  );

const countText = (foods, kind) => `${foods.length} ${kind}`;

function comingBlock(ctx, month) {
  const names = comingNext(month);
  return VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.text(`Coming in ${monthName(ctx, shiftMonth(month, 1))}`, fontSize.title, "semibold"),
    ui.secondary(names.length ? names.join(", ") : "Nothing new starts next month", fontSize.body, {
      lineLimit: 3,
    }),
  );
}

// Small: veg only, one food a page.
function renderSmall(ctx, month) {
  const foods = foodsNow("veg", month);
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(`${countText(foods, "veg")} in season`, { icon: "leaf" }),
    ui.gap(4),
    List(
      { id: "foods", spacing: 0 },
      foods.map(food =>
        VStack(
          { align: "leading", spacing: 4, height: 94, ...fullWidth },
          ui.text(food.name, fontSize.title, "semibold", { lineLimit: 2 }),
          ui.space(),
          ui.text(
            untilText(ctx, food, month),
            fontSize.caption,
            food.isNew ? "semibold" : "regular",
            {
              color: food.isNew ? ui.accent.text : palette.secondaryLabel,
            },
          ),
          yearStrip(food, month),
        ),
      ),
    ),
  );
}

function renderMedium(ctx, month, kind, foods) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 2, width: 122, maxHeight: "infinity" },
      ui.secondary(monthName(ctx, month)),
      ui.text(countText(foods, kind), fontSize.number, "bold", { accentable: true }),
      ui.space(8),
      ui.tabs(KINDS, kind, "show"),
    ),
    foodList(ctx, foods, month, { height: 52, withYear: false }),
  );
}

function renderLarge(ctx, month, kind, foods) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.hero(`${monthName(ctx, month)} in the ${REGION}`, countText(foods, kind)),
    ui.gap(8),
    ui.tabs(KINDS, kind, "show"),
    ui.gap(12),
    foodList(ctx, foods, month, { height: 52, withYear: true }),
    extraLarge ? [ui.gap(16), comingBlock(ctx, month)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { kind: "veg" },
  refreshMinutes: 720,

  // Draw again after the next few midnights, so a new month shows on its first day.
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
    const midnight = ctx.now - (ctx.now % 1000) - sinceMidnight + DAY + 5000;
    return [0, 1, 2].map(days => ({ at: midnight + days * DAY, state: {} }));
  },

  actions: {
    show(ctx, args) {
      if (KINDS.some(([kind]) => kind === args?.value)) ctx.state.kind = args.value;
    },
  },

  render(ctx) {
    const month = monthNow(ctx);
    if (ctx.family === "small") return renderSmall(ctx, month);
    const kind = ctx.state.kind === "fruit" ? "fruit" : "veg";
    const foods = foodsNow(kind, month);
    if (ctx.family === "medium") return renderMedium(ctx, month, kind, foods);
    return renderLarge(ctx, month, kind, foods);
  },
};
