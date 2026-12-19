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

// Element of the Day: one chemical element a day on its own tile, with one fact.

const ui = designSystem("purple");

// The 118 elements in order: symbol, name and one fact. The atomic number is the place in the list.
const ELEMENTS = [
  ["H", "Hydrogen", "About three quarters of the normal matter in the universe."],
  ["He", "Helium", "Seen in the Sun's light before it was found on Earth."],
  ["Li", "Lithium", "The lightest metal; it floats on water."],
  ["Be", "Beryllium", "Thin windows of it let X-rays pass through."],
  ["B", "Boron", "Added to glass to make heat-proof kitchenware."],
  ["C", "Carbon", "Diamond and pencil graphite are both pure carbon."],
  ["N", "Nitrogen", "Makes up about 78% of the air we breathe."],
  ["O", "Oxygen", "The most common element in Earth's crust by mass."],
  ["F", "Fluorine", "The most reactive of all the non-metals."],
  ["Ne", "Neon", "Glows red-orange in an electric discharge."],
  ["Na", "Sodium", "A metal soft enough to cut with a knife."],
  ["Mg", "Magnesium", "Burns with a brilliant white light."],
  ["Al", "Aluminium", "Once dearer than gold, before cheap smelting."],
  ["Si", "Silicon", "The base of nearly every computer chip."],
  ["P", "Phosphorus", "First isolated from urine, in 1669."],
  ["S", "Sulfur", "Gives rotten eggs their smell, as hydrogen sulfide."],
  ["Cl", "Chlorine", "Used to keep swimming pools clean."],
  ["Ar", "Argon", "About 1% of the air, and fills many light bulbs."],
  ["K", "Potassium", "Bananas are a well-known source of it."],
  ["Ca", "Calcium", "The most common metal in the human body."],
  ["Sc", "Scandium", "Added to aluminium for light, strong bike frames."],
  ["Ti", "Titanium", "Light and strong, used in jet engines and implants."],
  ["V", "Vanadium", "Hardens steel for tools such as wrenches."],
  ["Cr", "Chromium", "Makes rubies red and steel stainless."],
  ["Mn", "Manganese", "Most of it goes into making steel."],
  ["Fe", "Iron", "Most of Earth's core is made of it."],
  ["Co", "Cobalt", "Gives cobalt glass its deep blue colour."],
  ["Ni", "Nickel", "Found with iron in many meteorites."],
  ["Cu", "Copper", "Only silver conducts electricity better."],
  ["Zn", "Zinc", "Coats steel to stop it rusting."],
  ["Ga", "Gallium", "Melts in your hand, at about 30 °C."],
  ["Ge", "Germanium", "Used in the very first transistor, in 1947."],
  ["As", "Arsenic", "A famous poison of history."],
  ["Se", "Selenium", "Named after the Moon, selene in Greek."],
  ["Br", "Bromine", "One of two elements liquid at room temperature."],
  ["Kr", "Krypton", "Defined the length of the metre from 1960 to 1983."],
  ["Rb", "Rubidium", "Bursts into flame on contact with air."],
  ["Sr", "Strontium", "Gives fireworks their bright red."],
  ["Y", "Yttrium", "Named after Ytterby, a village in Sweden."],
  ["Zr", "Zirconium", "Clads the fuel rods of nuclear reactors."],
  ["Nb", "Niobium", "Used in the superconducting magnets of MRI scanners."],
  ["Mo", "Molybdenum", "Keeps steel strong at high temperatures."],
  ["Tc", "Technetium", "The lightest element with no stable form."],
  ["Ru", "Ruthenium", "Named after Ruthenia, a Latin name for Russia."],
  ["Rh", "Rhodium", "One of the rarest and costliest metals."],
  ["Pd", "Palladium", "Cleans exhaust in car catalytic converters."],
  ["Ag", "Silver", "Conducts electricity better than any other element."],
  ["Cd", "Cadmium", "Used in nickel-cadmium rechargeable batteries."],
  ["In", "Indium", "Makes touch screens conduct, as indium tin oxide."],
  ["Sn", "Tin", "Plates the steel of tin cans."],
  ["Sb", "Antimony", "Ancient Egyptians wore its ore as black eye make-up."],
  ["Te", "Tellurium", "Rarer in Earth's crust than gold."],
  ["I", "Iodine", "Its vapour is a deep violet."],
  ["Xe", "Xenon", "Lights bright headlamps and drives ion engines."],
  ["Cs", "Caesium", "Its atoms keep time in atomic clocks."],
  ["Ba", "Barium", "Swallowed as a paste to show the gut on X-rays."],
  ["La", "Lanthanum", "Used in fine camera lenses."],
  ["Ce", "Cerium", "The sparks of lighter flints come from it."],
  ["Pr", "Praseodymium", "Tints the glass of welders' goggles."],
  ["Nd", "Neodymium", "Makes the strongest permanent magnets."],
  ["Pm", "Promethium", "Has no stable form and is very rare in nature."],
  ["Sm", "Samarium", "Used in samarium-cobalt magnets."],
  ["Eu", "Europium", "Gave old colour TV screens their red."],
  ["Gd", "Gadolinium", "Used as a contrast agent in MRI scans."],
  ["Tb", "Terbium", "Gives the green in some screens and lamps."],
  ["Dy", "Dysprosium", "Its name means hard to get at, in Greek."],
  ["Ho", "Holmium", "Named after Stockholm, Holmia in Latin."],
  ["Er", "Erbium", "Boosts the light in fibre optic cables."],
  ["Tm", "Thulium", "Named after Thule, a far northern land of myth."],
  ["Yb", "Ytterbium", "Ticks in some of the most precise atomic clocks."],
  ["Lu", "Lutetium", "Named after Lutetia, the Latin name for Paris."],
  ["Hf", "Hafnium", "Named after Copenhagen, Hafnia in Latin."],
  ["Ta", "Tantalum", "Used in the tiny capacitors of phones."],
  ["W", "Tungsten", "Has the highest melting point of any metal."],
  ["Re", "Rhenium", "The last stable element to be found, in 1925."],
  ["Os", "Osmium", "The densest element found in nature."],
  ["Ir", "Iridium", "A thin layer of it marks the dinosaurs' asteroid."],
  ["Pt", "Platinum", "Used in catalytic converters and jewellery."],
  ["Au", "Gold", "One gram can be beaten into a square metre of leaf."],
  ["Hg", "Mercury", "The only metal that is liquid at room temperature."],
  ["Tl", "Thallium", "A poison once used in rat bait."],
  ["Pb", "Lead", "The Romans made water pipes from it."],
  ["Bi", "Bismuth", "Its crystals grow in rainbow-coloured steps."],
  ["Po", "Polonium", "Found by the Curies and named after Poland."],
  ["At", "Astatine", "The rarest natural element in Earth's crust."],
  ["Rn", "Radon", "A radioactive gas that can gather in cellars."],
  ["Fr", "Francium", "Only grams of it exist in Earth's crust at a time."],
  ["Ra", "Radium", "Once used to make watch hands glow."],
  ["Ac", "Actinium", "Glows pale blue in the dark."],
  ["Th", "Thorium", "Named after Thor, the Norse god of thunder."],
  ["Pa", "Protactinium", "One of the rarest elements found in nature."],
  ["U", "Uranium", "The fuel of nuclear power stations."],
  ["Np", "Neptunium", "The first element made heavier than uranium."],
  ["Pu", "Plutonium", "Powers the Voyager probes' generators."],
  ["Am", "Americium", "Found in many household smoke detectors."],
  ["Cm", "Curium", "Named after Marie and Pierre Curie."],
  ["Bk", "Berkelium", "Named after Berkeley, California."],
  ["Cf", "Californium", "Used to start up nuclear reactors."],
  ["Es", "Einsteinium", "First found in the debris of a hydrogen bomb test."],
  ["Fm", "Fermium", "Named after Enrico Fermi, nuclear pioneer."],
  ["Md", "Mendelevium", "Named after Dmitri Mendeleev, maker of the table."],
  ["No", "Nobelium", "Named after Alfred Nobel."],
  ["Lr", "Lawrencium", "Named after Ernest Lawrence, who built the cyclotron."],
  ["Rf", "Rutherfordium", "Named after Ernest Rutherford."],
  ["Db", "Dubnium", "Named after Dubna, a Russian science town."],
  ["Sg", "Seaborgium", "Named after Glenn Seaborg while he was alive."],
  ["Bh", "Bohrium", "Named after Niels Bohr."],
  ["Hs", "Hassium", "Named after Hesse, a German state."],
  ["Mt", "Meitnerium", "Named after the physicist Lise Meitner."],
  ["Ds", "Darmstadtium", "Named after the city of Darmstadt."],
  ["Rg", "Roentgenium", "Named after Wilhelm Röntgen, who found X-rays."],
  ["Cn", "Copernicium", "Named after the astronomer Copernicus."],
  ["Nh", "Nihonium", "The first element found in Asia, in Japan."],
  ["Fl", "Flerovium", "Named after the Flerov lab in Dubna."],
  ["Mc", "Moscovium", "Named after the Moscow region."],
  ["Lv", "Livermorium", "Named after Livermore, California."],
  ["Ts", "Tennessine", "Named after the US state of Tennessee."],
  ["Og", "Oganesson", "The heaviest element made so far."],
].map(([symbol, name, fact], index) => ({ number: index + 1, symbol, name, fact }));

const STEP = 37; // each day jumps this far through the table; 37 and 118 share no factor

const DAY = 86400000;

// Wall-clock parts of a moment in a time zone, as numbers.
function wallClock(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  const parts = {};
  for (const { type, value } of format.formatToParts(ms)) parts[type] = Number(value);
  return parts;
}

// Days since 1 Jan 1970 for a moment, as the calendar reads in a time zone.
function dayNumber(ms, timeZone) {
  const { year, month, day } = wallClock(ms, timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
}

// The moment a calendar day starts in a time zone.
function startOfDay(dayIndex, timeZone) {
  const noon = dayIndex * DAY + DAY / 2;
  const { year, month, day, hour, minute, second } = wallClock(noon, timeZone);
  return dayIndex * DAY - (Date.UTC(year, month - 1, day, hour, minute, second) - noon);
}

// Redraw just after each of the next few midnights.
function midnights(ctx, count) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  return Array.from({ length: count }, (_, index) => ({
    at: startOfDay(today + index + 1, ctx.timeZone) + 1000,
    state: {},
  }));
}

const today = ctx => dayNumber(ctx.now, ctx.timeZone);

function elementOf(ctx) {
  const skip = ctx.state.day === today(ctx) ? ctx.state.skip : 0;
  const count = ELEMENTS.length;
  return ELEMENTS[(((today(ctx) * STEP + skip) % count) + count) % count];
}

const pageOf = element =>
  `https://en.wikipedia.org/wiki/${element.name === "Mercury" ? "Mercury_(element)" : element.name}`;

// Where an element sits in the table: row 0 to 6 for the periods, 8 and 9 for the f-block rows.
const PERIOD_ENDS = [2, 10, 18, 36, 54, 86, 118];

function cellOf(number) {
  const period = PERIOD_ENDS.findIndex(end => number <= end);
  const index = number - (period === 0 ? 1 : PERIOD_ENDS[period - 1] + 1);
  if (period === 0) return { row: 0, column: number === 1 ? 0 : 17 };
  if (period <= 2) return { row: period, column: index < 2 ? index : index + 10 };
  if (period <= 4) return { row: period, column: index };
  if (index < 2) return { row: period, column: index };
  if (index <= 16) return { row: period + 3, column: index };
  return { row: period, column: index - 14 };
}

function place(element) {
  const { row, column } = cellOf(element.number);
  return row >= 8 ? `Period ${row - 2}, f-block` : `Period ${row + 1}, group ${column + 1}`;
}

// The element's own tile, as in the periodic table. It opens the element's page.
const tile = (element, size, { symbol = 48, name = true } = {}) =>
  Link(
    pageOf(element),
    VStack(
      {
        align: "leading",
        spacing: 0,
        width: size,
        height: size,
        padding: size >= 96 ? 12 : 8,
        background: { color: ui.accent.fill, opacity: 0.18 },
        cornerRadius: 12,
      },
      ui.text(element.number, size >= 96 ? fontSize.body : fontSize.caption, "semibold", {
        color: ui.accent.text,
        ...plain,
      }),
      ui.space(0),
      ui.text(element.symbol, symbol, "bold", { color: ui.accent.text, accentable: true }),
      name
        ? ui.text(element.name, fontSize.body, "semibold", {
            color: ui.accent.text,
            minScale: 0.7,
          })
        : null,
    ),
  );

// The whole table as dots, with today's element lit.
function table(element, width) {
  const data = Array(180).fill(null);
  for (const item of ELEMENTS) {
    const { row, column } = cellOf(item.number);
    data[row * 18 + column] = item === element ? 1 : 0;
  }
  const { row, column } = cellOf(element.number);
  return Dots({
    data,
    columns: 18,
    gap: 0.25,
    shape: "rounded",
    color: ui.accent.fill,
    today: row * 18 + column,
    width,
    height: (width / 18) * 10,
    label: `${element.name} in the periodic table, ${place(element)}`,
  });
}

const fact = (element, size, lines) =>
  ui.text(element.fact, size, "regular", { lineLimit: lines, minScale: 0.85, ...fullWidth });

const next = title =>
  ui.primaryButton("next", { icon: "arrow-right", title, label: "Next element" });

const heading = (element, size) =>
  HStack(
    { spacing: 16, ...fullWidth },
    tile(element, size, { symbol: size >= 120 ? 48 : 34, name: false }),
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary("Element of the day"),
      ui.text(element.name, fontSize.number, "bold", { minScale: 0.7 }),
      ui.secondary(`Atomic number ${element.number}`),
    ),
  );

function renderSmall(element) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      tile(element, 64, { symbol: fontSize.number, name: false }),
      ui.space(0),
      ui.iconButton("next", { icon: "arrow-right", label: "Next element" }),
    ),
    ui.space(8),
    ui.text(element.name, fontSize.title, "semibold", { minScale: 0.8 }),
    ui.secondary(`Number ${element.number}`),
  );
}

function renderMedium(ctx, element) {
  return HStack(
    { ...ui.root, spacing: 16 },
    tile(element, ctx.height - 40),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      fact(element, fontSize.body, 4),
      ui.space(8),
      next("Next element"),
    ),
  );
}

function renderLarge(ctx, element) {
  const width = ctx.width - 40;
  if (ctx.family === "extraLarge") {
    return VStack(
      { ...ui.root, spacing: 0 },
      heading(element, 140),
      ui.space(16),
      fact(element, 20, 3),
      ui.space(16),
      VStack(
        { align: "leading", spacing: 8, ...fullWidth },
        HStack(
          { spacing: 8, ...fullWidth },
          ui.text("In the table", fontSize.title, "semibold"),
          ui.space(4),
          ui.secondary(place(element), fontSize.caption),
        ),
        table(element, width),
      ),
      ui.space(16),
      next("Next element"),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    heading(element, 96),
    ui.space(12),
    fact(element, fontSize.title, 3),
    ui.space(12),
    HStack(
      { spacing: 16, align: "bottom", ...fullWidth },
      VStack(
        { align: "leading", spacing: 6 },
        ui.tertiary(place(element)),
        table(element, width - 120 - 16),
      ),
      VStack({ width: 120 }, next("Next")),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { day: null, skip: 0 },
  refreshMinutes: 720,
  timeline: ctx => midnights(ctx, 3),

  actions: {
    // Steps to the following element. A new day starts again from the day's own element.
    next(ctx) {
      if (ctx.state.day !== today(ctx)) {
        ctx.state.day = today(ctx);
        ctx.state.skip = 0;
      }
      ctx.state.skip = (ctx.state.skip + 1) % ELEMENTS.length;
    },
  },

  render(ctx) {
    const element = elementOf(ctx);
    if (ctx.family === "small") return renderSmall(element);
    if (ctx.family === "medium") return renderMedium(ctx, element);
    return renderLarge(ctx, element);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Text(String(elementOf(ctx).number), { font: 13, lineLimit: 1 }),
        Text(elementOf(ctx).symbol, { font: 24, weight: "bold", lineLimit: 1, minScale: 0.6 }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Element of the day", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(`${elementOf(ctx).symbol}, ${elementOf(ctx).name}`, { font: 15, lineLimit: 1 }),
        Text(`Atomic number ${elementOf(ctx).number}`, { font: 15, lineLimit: 1 }),
      ),
    inline: ctx => Text(`Element ${elementOf(ctx).number}, ${elementOf(ctx).symbol}`),
  },
};
