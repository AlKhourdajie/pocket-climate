// CLIMATE DAILY. The state of the climate system: heat, water, ice and gases. Edition for the Claude app.
// © 2026 Alaa Al Khourdajie, MIT licence. https://github.com/AlKhourdajie/pocket-climate
// The data belong to their providers, who are named behind the i and in CREDITS.md. Every number comes from one small file, which the repository
// makes several times a day from the providers' own files. METHODS.md describes each number. Anomalies are in degrees Celsius, as in the science.
const DATA = "https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/data/climate-daily.json", HOME = "https://github.com/AlKhourdajie/pocket-climate";
const LIMIT = 1.5, HIGH = 2, STEP = 4;       // the two limits of the Paris Agreement. The line has a point for every fourth day, and one each for the highest and the lowest day

// DATES: days since 1970. A month as 2026-11 stands for its 15th
const DAY = 86400000, dayOf = s => Date.parse((s.length === 7 ? s + "-15" : s) + "T00:00:00Z") / DAY, at = day => new Date(day * DAY);
// Dates in the UK style, as in the Scriptable edition: 15 Dec 2026, 15 Dec, Dec 2026 or Dec
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const say = (day, options) => { const d = at(day); return [options.day && d.getUTCDate(), options.month && MONTHS[d.getUTCMonth()], options.year && d.getUTCFullYear()].filter(Boolean).join(" "); };
const DATE = { day: "numeric", month: "short" }, FULL_DATE = { ...DATE, year: "numeric" }, MONTH = { month: "short" };

// WHAT THE TOP SHOWS. at: the place of each point of the line, from 0 to 1. hi: the record of all earlier years for the same date. max and min: the ends of the year so far, with x null if they lie before the line
const topOf = D => {
  const first = dayOf(D.first), n = D.values.length - 1, end = p => { const x = (dayOf(p.day) - first) / n; return { day: dayOf(p.day), v: p.value, x: x < 0 ? null : x }; }, max = end(D.highest), min = end(D.lowest);
  const keep = D.values.map((_, i) => i).filter(i => (n - i) % STEP === 0 || i / n === max.x || i / n === min.x);
  return { day: dayOf(D.last), now: D.now, record: D.record_now, at: keep.map(i => i / n), line: keep.map(i => D.values[i]), hi: keep.map(i => D.records[i]), year: D.year, over: D.days_over_2, max, min };
};

// LOOK: deep petrol, ivory ink, rust red for the latest year, coral for each change towards warming, aqua for a change away from it, gold for what is about 1.5 degrees, ivory for 2 degrees and the two ends of the year
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { spacing: 0, maxWidth: "infinity" };
const GROUND = "#10232E", INK = "#F5F1E8", GRAY = "#B1BEC5", MUTED = "#8798A1", RUST = "#D2603F", WARM = "#F0957A", COOL = "#7CC4CF", GOLD = "#E6BC62";
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: RUST, color: INK, lineGap: 3, padding: 4, ...FULL };
const SMALL = "caption2";   // iOS's own style for fine print, 11 pt
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const second = (s, font = 13, o = {}) => t(s, font, "regular", { color: GRAY, ...o }), fine = (s, o = {}) => t(s, SMALL, "regular", { color: MUTED, ...o });
const right = (s, width, font, o = {}) => t(s, font, "regular", { width, frameAlign: "trailing", monospacedDigit: true, ...o });
const icon = (name, label) => Icon(name, { label, font: 17, style: "bold", color: GRAY, width: 32, height: 32, frameAlign: "topTrailing" });
const again = () => Button({ action: "refresh" }, icon("arrow-clockwise", "Refresh"));
const tools = (open, post) => (open ? Button({ action: "explain" }, icon("x", "Close")) : HStack({ spacing: 8 }, Link(post, icon("export", "Share these numbers")), Button({ action: "explain", args: { side: "read" } }, icon("info", "How to read it")), again()));
// The three sides behind the i: how to read the card, what each quantity is, and how it is made
const tabs = side => HStack({ spacing: 12, height: 32, align: "top" }, [["read", "Read", 36], ["meaning", "Meaning", 62], ["methods", "Methods", 64]].map(([id, word, w]) => {
  const on = id === side, label = VStack({ align: "leading", spacing: 3, width: w + 8, height: 32, frameAlign: "topLeading" }, t(word, 15, on ? "semibold" : "regular", { color: on ? INK : GRAY }), Rectangle({ fill: RUST, width: w, height: 2, hidden: !on }));
  return on ? label : Button({ action: "explain", args: { side: id } }, label);
}));
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
// The time of the reading in the phone's 12 or 24 hours, without am or pm, such as 7:41 or 19:41
const clock = (ctx, time) => { const [h, m] = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ctx.timeZone }).format(time).split(":"); return (ctx.units && ctx.units.hours === 12 ? +h % 12 || 12 : h) + ":" + m; };
// After a tap on the arrow, until the card next updates by itself: the time of the reading, or offline. Most taps find no new number, so the card says that it has looked
const looked = (ctx, o = {}) => { const a = ctx.state.tap; return a && a.f === ctx.family ? second(a.ok ? "✓ " + clock(ctx, a.at) : "offline", SMALL, { minScale: 0.7, ...o }) : null; };
// The title line. sign: what a tap on the arrow found, at the end of the line. room: the width that the icons beside it need. The i has room to spare at its left
const title = (date, font, sign = null, room = 0) => HStack({ spacing: 0, align: "baseline", height: font + 5, padding: { trailing: sign ? room : 0 } }, t("Climate Daily", font, "semibold", { fixedSize: true }), date && second(date, 13, { fixedSize: true, padding: { leading: 8 } }), sign && Spacer({ minLength: 4 }), sign);
const foot = wide => HStack({ ...WIDE, height: 14 }, fine("© Alaa Al Khourdajie", LEFT), wide && fine("Data: ECMWF, NOAA, NSIDC, IGCC", { fixedSize: true }));

// WORDS
const comma = w => w.replace(/\B(?=(\d{3})+$)/g, ","), fixed = (x, n) => { const w = (Math.abs(x) + 1e-9).toFixed(n); return n ? w : comma(w); };
const signed = (x, n) => (x == null || !isFinite(x) ? "–" : +(Math.abs(x) + 1e-9).toFixed(n) === 0 ? "0" : (x < 0 ? "−" : "+") + fixed(x, n));
const phaseOf = v => { const a = Math.round(Math.abs(v) * 10) / 10; return a < 0.5 ? "neutral" : (v > 0 ? "El Niño, " : "La Niña, ") + (a >= 2 ? "very strong" : a >= 1.5 ? "strong" : a >= 1 ? "moderate" : "weak"); };
// One row for each quantity: its name, the latest value if it has one of its own, the unit, the end of its period, the change of a decade and the one since 1850–1900, with the first year in brackets where the record is shorter.
// warm: 1 if more of it goes with warming, -1 if less of it does. tail: words in place of the changes
const rowsOf = (data, ctx) => {
  const D = data.rows, when = end => (end.length === 4 ? end : say(dayOf(end), MONTH));
  const row = (key, name, unit, n, warm, show) => { const r = D[key]; return { name, unit, v: show ? (r ? show(r.value) : "–") : "", date: r ? when(r.end) : "", from: r && r.start && r.start !== "1850–1900" ? "(" + r.start + ")" : "",
    cells: ["decade", "since"].map(k => { const x = r ? r[k] : null, w = signed(x, n); return { w, color: x == null || w === "0" ? GRAY : x * warm > 0 ? WARM : COOL }; }) }; };
  const E = D.enso, C = D.co2, rise = D.co2_since_2020, plain = n => v => fixed(v, n);
  return {
    air: row("air", "Air, 12 months", "°C", 2, 1), human: row("human_caused", "Human-caused", "°C", 2, 1), enso: { ...row("enso", "ENSO (RONI)", "°C", 1, 0, v => signed(v, 1)), tail: E ? phaseOf(E.value) : "–", color: GRAY },
    top: row("sea_surface", "Sea surface", "°C", 2, 1), heat: row("ocean_heat", "Ocean heat", "ZJ", 0, 1), sea: row("sea_level", "Sea level", "mm", 0, 1), ph: row("ocean_ph", "Ocean pH", "", 2, -1, plain(2)),
    north: row("arctic", "Arctic sea ice", "M km²", 2, -1, plain(1)), south: row("antarctic", "Antarctic sea ice", "M km²", 2, -1, plain(1)), glaciers: row("glaciers", "Glacier loss", "mm", 0, 1), sheets: row("ice_sheets", "Ice sheet loss", "mm", 0, 1),
    co2: { ...row("co2", "CO₂", "ppm", 0, 1, plain(1)), ...(C ? { date: say(dayOf(C.end), DATE) } : {}) }, rise: { name: "CO₂ since 2020", unit: "ppm", v: rise ? signed(rise.value, 0) : "–", tail: rise ? "C1 IMPs to 2030: " + rise.pathways_2020_2030.join("–") : "–", color: GOLD },
    ch4: row("methane", "Methane", "ppb", 0, 1, plain(0)),
  };
};
// The address of a new Bluesky post with the numbers on show, under Bluesky's limit of 300 characters. It opens as a draft: nothing is published before the person taps Post
const postOf = (T, R) => "https://bsky.app/intent/compose?text=" + encodeURIComponent([
  "Global air temperature on " + say(T.day, FULL_DATE) + ": " + signed(T.now, 2) + " °C above 1850–1900, " + (T.record - T.now < 0.005 ? "a record for the date" : (T.record - T.now).toFixed(2) + " °C off the record for the date"),
  "Last 12 months: " + R.air.cells[1].w + " °C. Human-caused: " + R.human.cells[1].w + " °C (" + R.human.date + ")", "ENSO (RONI): " + R.enso.v + " °C, " + R.enso.tail, "CO₂: " + R.co2.v + " ppm", HOME].join("\n"));
// How to read the card: name, words, and true if the large size has room for it
const readOf = () => [
  ["Headline", "Global air temperature of the latest day, above 1850–1900", true], ["Red line", "The last 12 months"], ["Grey area", "Record for the date since 1940. Red above it is a new record", true],
  ["1.5° and 2°", "Paris Agreement limits, for averages over about 20 years", true], ["Latest", "Newest value and the end of its period. Air, sea surface and sea ice are 12-month means, which removes the seasons"],
  ["Decade", "Mean of the last ten full years less the ten before. Weather and most of ENSO average out", true], ["1850–1900", "Change since then. Brackets mark a later start", true],
  ["Colours", "Red: as expected from rising CO₂. Blue: the opposite", true], ["C1 IMPs", "Three IPCC pathways to 1.5 °C, with CO₂ up by 13–18 ppm from 2020 to 2030", true],
  ["Selection", "Heat, water, ice and gases. Values that swing from year to year are left out"], ["Share", "Opens a draft post on Bluesky with the main numbers on show"],
];
// What each quantity is, whatever its value is now. After Forster et al. 2026, IPCC AR6 WGI (ocean heat, sea level, gases), NSIDC (extent: at least 15% ice) and Copernicus Marine (pH)
const meaningOf = f => [
  ["Air", "Surface air worldwide. ENSO still moves a 12-month mean", true], ["Human-caused", "Caused by people. ENSO, sun and volcanoes are left out", true], ["ENSO (RONI)", "El Niño (+) warms the globe, La Niña (−) cools it. RONI: Niño 3.4 less the tropical mean", true],
  ["Sea surface", "Ocean outside the polar regions"], ["Ocean heat", "About 90% of the excess heat"], ["Sea level", "Rises as seawater warms and expands, land ice melts and less water is stored on land", true],
  ["Ocean pH", "Falls as the ocean takes up CO₂ and becomes more acidic"], [f === "large" ? "Arctic ice" : "Sea ice", "Area with at least 15% ice. Open water absorbs more heat", true],
  ["Glacier loss", "Worldwide, in mm of sea level"], ["Ice sheet loss", "Greenland and Antarctica, in mm of sea level"], ["CO₂", "Main cause of warming. Much of it stays for centuries", true],
  ["CO₂ since 2020", "Emissions less the uptake by land and ocean", true], ["Methane", "Strong warming over about 12 years, so cuts act fast"],
];
// How each number is made
const methodsOf = (data, ctx, f) => {
  const R = data.rows, H = R.human_caused, to = R.air ? ", to " + say(dayOf(R.air.end), { month: "short", year: "numeric" }) : "";
  return [
    ["Air", "ERA5, ECMWF and C3S" + to, true], ["Line and record", "ERA5, ECMWF and C3S, latest day preliminary", true], ["Human-caused", "IGCC" + (H && H.likely_range ? ", likely range " + H.likely_range.join("–") + " °C" : ""), true],
    ["ENSO (RONI)", "NOAA, Relative Oceanic Niño Index, three-month mean", true], ["Sea surface", "ERA5, 60° S–60° N"], ["Ocean heat", "IGCC, full depth"], ["Sea level", "IGCC, global mean", true], ["Ocean pH", "Copernicus Marine, decade from the trend since 1985"],
    [f === "large" ? "Arctic ice" : "Sea ice", "NSIDC, extent, 365-day mean", true], ["Glacier loss", "WGMS and C3S, 9,582 Gt"], ["Ice sheet loss", "IMBIE 2026, 11,309 ± 565 Gt"], ["CO₂", "NOAA, global, season removed. Earlier years: IGCC", true],
    ["C1 IMPs", "LD, Ren and SP of IPCC AR6. Rates: Met Office", true], ["Methane", "IGCC, global mean"], ["IGCC", "Indicators of Global Climate Change, Forster et al. 2026", true],
  ];
};
const glue = w => w.replace(/Niño 3/g, "Niño\u00A03").replace(/\b(El|La) N/g, "$1 N").replace(/(\d) (°C|ppm|Gt|years)/g, "$1 $2");   // no line ends inside a name or between a number and its unit
const info = (data, ctx, f, side) => VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "topLeading" }, tabs(side), VStack({ align: "leading", spacing: f === "large" ? 4 : 5, maxWidth: "infinity", margin: { top: 2 } },
  (side === "methods" ? methodsOf(data, ctx, f) : side === "meaning" ? meaningOf(f) : readOf()).filter(m => f !== "large" || m[2]).map(([name, words]) => HStack({ ...WIDE, align: "top" }, t(name, 13, "regular", { width: 104, frameAlign: "leading" }), second(glue(words), 13, { ...LEFT, lineLimit: 4, lineGap: 0 })))),
  Spacer({ minLength: 0 }), f !== "large" && side === "methods" && Link(HOME, HStack({ ...WIDE, height: 32 }, second("All sources, credits and code on GitHub", 13, { ...LEFT, color: GOLD }))));

// DRAWING
// The last 12 months from left to right. Red: the temperature. Grey, fading down: the record of all earlier years, so red over grey is a new record. Gold: 1.5 degrees. Ivory: 2 degrees.
// every: 2 takes each second point, for the narrow sizes. font: the size of the words at the highest and the lowest day of the year, none for the narrow sizes
const plot = (s, w, h, dot, every = 1, font = null, ctx = null) => {
  const all = s.line.length, ends = [s.max, s.min].filter(m => m.x != null), keep = s.at.map((_, i) => i).filter(i => i === 0 || (all - 1 - i) % every === 0 || ends.some(m => m.x === s.at[i]));
  const days = keep.map(i => s.line[i]), record = keep.map(i => s.hi[i]), n = days.length, x = i => s.at[keep[i]];
  const axis = 34, pw = w - axis - dot / 2, tall = font === 13 ? 16 : 14, words = 124, top = Math.max(HIGH, ...days, ...record) + 0.06, least = Math.min(...days, ...record);
  const low = Math.min(1, font ? top - (top - least - 0.1) / (1 - (tall - 2.7) / h) : least - 0.1), y = v => (top - v) / (top - low);   // with words, the foot of the chart has room for a line under the dips
  const along = a => a.map((v, i) => [i ? "L" : "M", x(i), y(v)]), back = record.map((v, i) => ["L", x(i), y(v)]).reverse();
  const level = (v, stroke, lineWidth) => draw([["M", 0, y(v)], ["L", 1, y(v)]], pw, h, { stroke, lineWidth, dash: [5, 4] }), name = (v, color) => box(0, y(v) * h - 8, axis, 16, t(v + "°", 13, "regular", { color }));
  // a light dot on the highest and the lowest day. The words of the highest stand over the chart, those of the lowest at its foot, so that no line ever runs through them
  const end = m => {
    const px = m.x * pw, high = m === s.max, late = m.x > 0.5, mid = px - words / 2, x0 = high ? Math.min(Math.max(mid, 0), pw + dot / 2 - words) : late ? px - 9 - words : px + 8, frameAlign = high ? (x0 > mid ? "leading" : x0 < mid ? "trailing" : "center") : late ? "trailing" : "leading";
    return [Circle({ fill: INK, width: 5, height: 5, offset: { x: px - 2.5, y: y(m.v) * h - 2.5 } }),
      box(x0, high ? 1 - tall : h - tall + 1, words, tall, second((high ? "max " : "min ") + m.v.toFixed(2) + ", " + say(m.day, DATE), font, { width: words, frameAlign }))];
  };
  return ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", label: "The last 12 months against the records of all earlier years" }, name(HIGH, GRAY), name(LIMIT, GOLD),
    box(axis, 0, pw, h,
      draw([...along(record), ["L", 1, 1], ["L", 0, 1], ["Z"]], pw, h, { fill: { linear: [INK + "4D", INK + "0D"], from: "top", to: "bottom" } }),
      draw([...along(days.map((v, i) => Math.max(v, record[i]))), ...back, ["Z"]], pw, h, { fill: { color: RUST, opacity: 0.55 } }),
      level(HIGH, { color: INK, opacity: 0.6 }, 1), level(LIMIT, GOLD, 1.5),
      draw(along(days), pw, h, { stroke: RUST, lineWidth: 2, lineCap: "round", accentable: true }),
      Circle({ fill: RUST, width: dot, height: dot, offset: { x: pw - dot / 2, y: y(days[n - 1]) * h - dot / 2 }, accentable: true }),
      font && ends.map(end)));
};
// The months under the line: a tick for each, a name for each third
const scale = (s, w, dot, ctx) => {
  const axis = 34, pw = w - axis - dot / 2, first = s.day - 364, p = at(first), starts = Array.from({ length: 12 }, (_, i) => Date.UTC(p.getUTCFullYear(), p.getUTCMonth() + 1 + i, 1) / DAY).filter(d => d <= s.day), x = d => (d - first) / 364;
  return ZStack({ align: "topLeading", width: w, height: 18, frameAlign: "topLeading" }, box(axis, 0, pw, 4, draw(starts.flatMap(d => [["M", x(d), 0], ["L", x(d), 1]]), pw, 4, { stroke: MUTED, lineWidth: 1 })),
    starts.filter(d => at(d).getUTCMonth() % 3 === 0 && x(d) < 0.92).map(d => box(axis + x(d) * pw - 1, 5, 34, 13, fine(say(d, MONTH)))));
};
const rule = () => Rectangle({ fill: { color: INK, opacity: 0.18 }, height: 1, maxWidth: "infinity", margin: { vertical: 3 } }), swatch = () => Capsule({ fill: { color: INK, opacity: 0.3 }, width: 12, height: 8 });   // the key of the grey area
// One row of the table: the name with the latest value, its unit and the end of its period, then the changes. cols: the widths of the two changes and of the brackets
const line = (r, font, height, [w1, w2, wb]) => HStack({ ...WIDE, height }, HStack({ spacing: 4, ...LEFT }, second(r.v ? r.name : r.name + ", " + r.unit, font), r.v ? t(r.v, font, "semibold", { monospacedDigit: true }) : null, r.v && r.unit ? second(r.unit, font) : null, r.date ? fine(r.date) : null),
  r.tail ? t(r.tail, SMALL, "regular", { color: r.color, fixedSize: true, padding: { leading: 8 } }) : [right(r.cells[0].w, w1, font, { color: r.cells[0].color }), right(r.cells[1].w, w2, font, { color: r.cells[1].color }), fine(r.from, { width: wb, frameAlign: "leading", padding: { leading: 3 } })]);
const heads = ([w1, w2, wb]) => HStack({ ...WIDE, height: 14 }, fine("Latest", LEFT), right("Decade", w1 + 6, SMALL, { color: MUTED }), right("1850–1900", w2 + wb, SMALL, { color: MUTED }));

widget = {
  layout: 2,
  initialState: { data: null, info: null, tap: null },
  refreshMinutes: 360,
  async load(ctx) {
    // GitHub lets a phone keep the file for five minutes. The minute in the address makes a tap on the arrow read it anew
    const r = await fetch(DATA + "?" + Math.floor(Date.now() / 60000)); if (!r.ok) throw new Error("HTTP " + r.status + " for the data file");
    const data = JSON.parse(await r.text()); if (!data.daily || !data.rows) throw new Error("no climate data in the file");
    ctx.state.data = data; ctx.state.info = null; ctx.state.tap = null;
  },
  leftOut: { small: ["refresh", "explain"], medium: ["explain"] },
  actions: {
    async refresh(ctx) { let ok = true; try { await widget.load(ctx); } catch (error) { ok = false; } ctx.state.tap = { f: ctx.family, at: ctx.now, ok }; },   // reads the file anew, and keeps the time of the tap and whether the file came
    explain(ctx, args) { ctx.state.info = args && args.side ? { f: ctx.family, side: args.side } : null; ctx.state.tap = null; },   // turns this size over to one of the three sides behind the i, and back
  },

  render(ctx) {
    const s = ctx.state, data = s.data, f = ctx.family, cw = ctx.width - 40, ch = ctx.height - 40, col = { ...ROOT, align: "leading", spacing: 0 };
    if (!data) return VStack({ ...col, align: "center", spacing: 12 }, Icon("thermometer", { font: 48, style: "duotone", color: INK, fill: RUST }), t(ctx.loadError ? "No data now" : "Getting the data", 15, "semibold"));
    const T = topOf(data.daily), R = rowsOf(data, ctx), date = say(T.day, FULL_DATE), short = say(T.day, DATE), off = T.record - T.now;
    const hero = (size, o = { fixedSize: true }) => t(signed(T.now, 2) + "°C", size, "bold", { color: RUST, contentTransition: "numericText", accentable: true, ...o }), record = off < 0.005 ? "record for the date" : off.toFixed(2) + "° off the record";
    if (f === "small") return VStack(col, title(null, 15), hero(28), second("Global air, " + short, 13), Spacer({ minLength: 0 }), plot(T, cw, 34, 8, 2), foot());
    if (f === "medium") {
      const left = 106, since = (r, name) => ({ ...r, name, v: r.cells[1].w }), C = data.rows.co2;
      const five = [{ name: "Range", v: T.min.v.toFixed(2) + " to " + T.max.v.toFixed(2), unit: "°C", date: String(T.year) }, since(R.air, "12 months"), since(R.human, "Human-caused"), R.enso, { ...R.co2, date: C ? say(dayOf(C.end), MONTH) : "" }];
      return ZStack({ ...ROOT, align: "topTrailing" }, VStack({ align: "leading", spacing: 0, ...FULL }, title(date, 15, looked(ctx), 32), HStack({ align: "bottom", spacing: 8, height: ch - 34 },
        VStack({ align: "leading", spacing: 0, width: left, height: ch - 34 }, hero(28, { width: left, frameAlign: "leading", minScale: 0.8 }), second(record, 13, { minScale: 0.8 }), Spacer({ minLength: 0 }), plot(T, left, 34, 8, 2)),
        VStack(WIDE, five.map(r => HStack({ ...WIDE, height: 17 }, second(r.name, 13, LEFT), t(r.v + " " + r.unit, 13, "semibold", { monospacedDigit: true, fixedSize: true }), right(r.date, 31, SMALL, { color: MUTED }))))), foot(true)), again());
    }
    const side = s.info && s.info.f === f ? s.info.side : null; if (side) return ZStack({ ...ROOT, align: "topTrailing" }, info(data, ctx, f, side), tools(true));
    const over = T.over + (T.over === 1 ? " day" : " days") + " over " + HIGH + "° in " + T.year;
    const post = postOf(T, R), sign = looked(ctx), top = [title(sign ? short : date, 17, sign, 104),HStack({ spacing: 12, height: 48, margin: { top: 4 } }, hero(34), VStack({ align: "leading", spacing: 1 }, second("global air temperature"), second("above 1850–1900"), second(record)))];
    const chart = (ph, font, over, under) => VStack({ align: "leading", spacing: 0, padding: { top: over }, height: ph + over + 20, maxWidth: "infinity", frameAlign: "topLeading" }, plot(T, cw, ph, 10, 1, font, ctx), under), key = [swatch(), fine("Record since 1940", { fixedSize: true, padding: { leading: 5 } })];   // over: room for the words over the chart
    if (f === "large") {
      const cols = [43, 45, 45], rows = [R.air, R.human, R.enso, R.sea, { ...R.north, name: "Arctic ice" }, R.co2, { ...R.rise, name: "Since 2020" }], ph = ch - 22 - 52 - 36 - 18 - rows.length * 18 - 15;
      return ZStack({ ...ROOT, align: "topTrailing" }, VStack({ align: "leading", spacing: 0, ...FULL }, top, chart(ph, 13, 16, HStack({ ...WIDE, height: 16, margin: { top: 4 } }, fine(say(T.day - 364, { month: "short", year: "numeric" }), LEFT), key, fine(short, { ...LEFT, frameAlign: "trailing" }))),
        VStack({ margin: { top: 4 } }, heads(cols)), rows.map(r => line(r, 13, 18, cols)), Spacer({ minLength: 0 }), foot(true)), tools(false, post));
    }
    // extra large: the whole table, in four groups: heat of the air, ocean, ice, gases
    const cols = [36, 42, 45], parts = [[R.air, R.human, R.enso], [R.top, R.heat, R.sea, R.ph], [R.north, R.south, R.glaciers, R.sheets], [R.co2, R.rise, R.ch4]], ph = ch - 22 - 52 - 34 - 14 - 22 - 14 * 17 - 4 * 7 - 20;
    return ZStack({ ...ROOT, align: "topTrailing" }, VStack({ align: "leading", spacing: 0, ...FULL }, top, chart(ph, SMALL, 14, scale(T, cw, 10, ctx)), HStack({ ...WIDE, height: 14 }, key, fine(over, { ...LEFT, frameAlign: "trailing" })),
      VStack({ margin: { top: 8 } }, heads(cols)), parts.map(p => VStack(WIDE, rule(), p.map(r => line(r, SMALL, 17, cols)))), Spacer({ minLength: 0 }), foot(true)), tools(false, post));
  },

  // Lock Screen: iOS takes all colour away
  lockScreen: {
    circular: ctx => { const D = ctx.state.data; return Gauge({ value: D ? Math.min(Math.max(D.daily.now, 0), 2.5) : 0, min: 0, max: 2.5, valueLabel: D ? D.daily.now.toFixed(1) : "–", label: "°C", style: "circular", color: "white" }); },
    rectangular: ctx => { const D = ctx.state.data, R = D && rowsOf(D, ctx), row = (name, r, unit) => Text(name + " " + (r && r.v !== "–" ? r.v + unit : "–"), { font: 15, lineLimit: 1 });
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Earth " + (D ? signed(D.daily.now, 2) + "°C" : "–"), { font: 15, weight: "semibold", lineLimit: 1 }), row("ENSO", R && R.enso, "°C"), row("CO₂", R && R.co2, " ppm")); },
    inline: ctx => { const D = ctx.state.data; return Text("Earth " + (D ? signed(D.daily.now, 2) + "°C, " + say(dayOf(D.daily.last), DATE) : "–")); },
  },
};
