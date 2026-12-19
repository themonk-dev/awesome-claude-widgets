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

// Meal Plan Week: this week's dinners from a Google Sheet, with today marked. A tap on a day
// opens its recipe.

// The sheet's id: the long part of its address after /d/. This one is made up.
const SHEET = "1MealPlanSampleSheetIdForTheWidgetCatalog000";
// One row a day: A the day (Mon, Tuesday or a date like 2026-12-18), B the dinner,
// C a recipe link, D who cooks (may be empty).
const RANGE = "'Dinners'!A2:D8";
// Recipe sites a link may open. Add a site here and to hosts in widget.json. Other links
// open the sheet.
const RECIPE_SITES = [
  "www.bbcgoodfood.com",
  "www.allrecipes.com",
  "cooking.nytimes.com",
  "www.seriouseats.com",
];
const REFRESH_MINUTES = 60;
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(SHEET)}/edit`;

const ui = designSystem("orange");
const DAY_CODES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

const asText = value =>
  typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

function recipeLink(value) {
  const url = asText(value);
  return RECIPE_SITES.some(site => url.startsWith(`https://${site}/`)) && !/[\s\\]/.test(url)
    ? url
    : "";
}

// Weekday, 0 for Sunday, of a day cell: a name or a date.
function weekdayOfCell(value) {
  const text = asText(value);
  const date = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (date)
    return new Date(Date.UTC(Number(date[1]), Number(date[2]) - 1, Number(date[3]))).getUTCDay();
  return DAY_CODES.indexOf(text.slice(0, 3).toLowerCase());
}

const weekdayNow = ctx =>
  DAY_CODES.indexOf(
    new Intl.DateTimeFormat("en-US", { timeZone: ctx.timeZone, weekday: "short" })
      .format(ctx.now)
      .slice(0, 3)
      .toLowerCase(),
  );

// A weekday's name in the reader's language. 4 January 2026 was a Sunday.
const dayName = (ctx, weekday, width = "short") =>
  new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: "UTC" }).format(
    Date.UTC(2026, 0, 4 + weekday),
  );

// The rows of the range. Google leaves `values` out when the range is empty.
function readMeals(reply) {
  const result = reply?.data ?? reply;
  if (!result || typeof result !== "object" || (result.values && !Array.isArray(result.values))) {
    throw new Error("The sheet gave an unexpected reply");
  }
  const seen = new Set();
  return (result.values ?? [])
    .filter(Array.isArray)
    .map(cells => ({
      weekday: weekdayOfCell(cells[0]),
      dish: asText(cells[1]).slice(0, 120),
      url: recipeLink(cells[2]),
      cook: asText(cells[3]).slice(0, 40),
    }))
    .filter(
      meal => meal.weekday >= 0 && meal.dish && !seen.has(meal.weekday) && seen.add(meal.weekday),
    )
    .sort((a, b) => WEEK_ORDER.indexOf(a.weekday) - WEEK_ORDER.indexOf(b.weekday));
}

function weekView(ctx) {
  const today = weekdayNow(ctx);
  const meals = ctx.state.meals ?? [];
  const isPast = meal => WEEK_ORDER.indexOf(meal.weekday) < WEEK_ORDER.indexOf(today);
  return {
    today,
    meals,
    isPast,
    tonight: meals.find(meal => meal.weekday === today),
    // From tonight on, then the days gone, so small and medium open on tonight.
    ahead: [...meals.filter(meal => !isPast(meal)), ...meals.filter(isPast)],
  };
}

const openMeal = (meal, child) => Link(meal.url || SHEET_URL, child);

// Today's badge is filled with the accent; days gone are grey.
function dayBadge(ctx, view, meal) {
  const name = dayName(ctx, meal.weekday);
  if (meal.weekday !== view.today)
    return ui.letter(name, { done: view.isPast(meal), label: dayName(ctx, meal.weekday, "long") });
  return ZStack(
    { width: 30, height: 30 },
    Circle({ fill: ui.accent.fill, accentable: true }),
    ui.text(name.slice(0, 2), 13, "bold", { color: palette.background, label: "Today" }),
  );
}

const whenText = (ctx, view, meal) =>
  meal.weekday === view.today ? "Tonight" : dayName(ctx, meal.weekday);

const refreshButton = Button(
  { action: "refresh" },
  Icon("arrow-clockwise", {
    font: fontSize.caption,
    weight: "semibold",
    color: palette.secondaryLabel,
    label: "Refresh",
    width: 32,
    height: 32,
  }),
);

// One line a day: badge, dinner, cook.
const dayRow = (ctx, view, meal, height) =>
  openMeal(
    meal,
    HStack(
      { spacing: 12, height, ...fullWidth },
      dayBadge(ctx, view, meal),
      ui.text(meal.dish, fontSize.body, meal.weekday === view.today ? "bold" : "semibold", {
        lineLimit: 2,
        color: view.isPast(meal) ? palette.tertiaryLabel : palette.label,
        ...fullWidth,
      }),
      meal.cook ? ui.tertiary(meal.cook, fontSize.body, plain) : null,
    ),
  );

// Two lines a day: dinner over day and cook.
const dayPair = (ctx, view, meal, height) =>
  openMeal(
    meal,
    HStack(
      { spacing: 12, height, ...fullWidth },
      dayBadge(ctx, view, meal),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(meal.dish, fontSize.caption, "semibold", {
          color: view.isPast(meal) ? palette.tertiaryLabel : palette.label,
        }),
        ui.text(
          `${whenText(ctx, view, meal)}${meal.cook ? `, ${meal.cook}` : ""}`,
          fontSize.caption,
          "regular",
          {
            color: meal.weekday === view.today ? ui.accent.text : palette.secondaryLabel,
          },
        ),
      ),
    ),
  );

function nothing(ctx) {
  if (ctx.loadError) return ui.empty("cloud-slash", "No plan now", "The sheet didn't answer");
  if (!ctx.state.loadedAt) return ui.empty("fork-knife", "Dinners", "Opening the sheet");
  return ui.empty("fork-knife", "Nothing planned", "The sheet is empty");
}

function tonightBlock(view) {
  const { tonight } = view;
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(tonight?.cook ? `Tonight, ${tonight.cook} cooks` : "Tonight"),
    tonight
      ? openMeal(
          tonight,
          ui.text(tonight.dish, fontSize.number, "bold", {
            lineLimit: 2,
            minScale: 0.8,
            accentable: true,
            ...fullWidth,
          }),
        )
      : ui.text("Nothing planned", fontSize.number, "bold", { color: palette.secondaryLabel }),
  );
}

function planned(view) {
  const cooks = [...new Set(view.meals.map(meal => meal.cook).filter(Boolean))].slice(0, 4);
  return VStack(
    { align: "leading", spacing: 12, ...fullWidth },
    ui.barRow("Nights planned", `${view.meals.length} of 7`, view.meals.length / 7),
    cooks.length
      ? HStack(
          { spacing: 8, ...fullWidth },
          cooks.map(cook =>
            ui.chip(`${cook} ${view.meals.filter(meal => meal.cook === cook).length}`),
          ),
          ui.space(0),
        )
      : ui.tertiary("Add who cooks in column D", fontSize.caption, fullWidth),
  );
}

function weekList(ctx, view, room) {
  return VStack(
    { spacing: 0, ...stretch },
    ui.header(`${plural(view.meals.length, "dinner")} this week`, {
      icon: "fork-knife",
      trailing: refreshButton,
    }),
    List(
      { id: "week", spacing: 0 },
      view.meals.map(meal => dayRow(ctx, view, meal, Math.floor((room - 40) / 5))),
    ),
  );
}

function renderSmall(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header("Dinners", { icon: "fork-knife" }),
    List(
      { id: "week", spacing: 0 },
      view.ahead.map(meal =>
        VStack(
          { align: "leading", spacing: 4, height: ctx.height - 40 - 24, ...fullWidth },
          ui.gap(4),
          ui.text(whenText(ctx, view, meal), fontSize.body, "semibold", {
            color: meal.weekday === view.today ? ui.accent.text : palette.secondaryLabel,
          }),
          ui.text(meal.dish, fontSize.body, "bold", {
            lineLimit: 2,
            color: view.isPast(meal) ? palette.tertiaryLabel : palette.label,
            ...fullWidth,
          }),
          ui.space(0),
          ui.linkButton(meal.url || SHEET_URL, "Recipe", { icon: "book-open" }),
        ),
      ),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { meals: [], loadedAt: 0 },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const reply = await connector.call("get_values", { spreadsheetId: SHEET, range: RANGE });
    ctx.state.meals = readMeals(reply);
    ctx.state.loadedAt = ctx.now;
  },

  // Redraw just after the next three midnights, so tonight moves on.
  timeline(ctx) {
    const today = weekdayNow(ctx);
    const times = [];
    for (
      let at = ctx.now - (ctx.now % 3600000) + 3600000;
      times.length < 3 && at < ctx.now + 4 * 86400000;
      at += 3600000
    ) {
      if (weekdayNow({ ...ctx, now: at }) === (today + times.length + 1) % 7) times.push(at + 1000);
    }
    return times.map(at => ({ at, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const view = weekView(ctx);
    if (view.meals.length === 0) return VStack({ ...ui.root }, nothing(ctx));
    const room = ctx.height - 40;
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") {
      return VStack(
        { ...ui.root, spacing: 0 },
        ui.header("This week", { icon: "fork-knife", trailing: refreshButton }),
        List(
          { id: "week", spacing: 0 },
          view.ahead.map(meal => dayPair(ctx, view, meal, Math.floor((room - 40) / 2))),
        ),
      );
    }
    if (ctx.family === "large")
      return VStack({ ...ui.root, spacing: 0 }, weekList(ctx, view, room));
    return VStack(
      { ...ui.root, spacing: 16 },
      tonightBlock(view),
      weekList(ctx, view, room - 92 - 76 - 32),
      planned(view),
    );
  },

  lockScreen: {
    circular(ctx) {
      const { tonight } = weekView(ctx);
      return VStack(
        { spacing: 0 },
        Icon("fork-knife", { font: 17, label: "Dinner" }),
        Text(tonight ? tonight.dish : "None", {
          font: 13,
          weight: "semibold",
          lineLimit: 2,
          minScale: 0.6,
          textAlign: "center",
        }),
      );
    },
    rectangular(ctx) {
      const { tonight } = weekView(ctx);
      let line = ctx.state.loadedAt ? "Nothing planned" : "Opening the sheet";
      if (tonight) line = tonight.dish;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Tonight", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1 }),
        tonight?.cook
          ? Text(`${tonight.cook} cooks`, { font: 15, color: palette.secondaryLabel, lineLimit: 1 })
          : null,
      );
    },
    inline(ctx) {
      const { tonight } = weekView(ctx);
      return Text(tonight ? `Tonight: ${tonight.dish}` : "No dinner planned", { lineLimit: 1 });
    },
  },
};
