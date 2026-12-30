// ENSO STORY. El Niño and La Niña told step by step: trade winds, warm water below, sea surface, rain clouds, pressure, the globe. Edition for the Claude app.
// © 2026 Alaa Al Khourdajie, MIT licence. https://github.com/AlKhourdajie/pocket-climate
// The data belong to their providers, who are named behind the i and in CREDITS.md. Every number comes from one small file, which the repository
// makes several times a day from the providers' own files. METHODS.md describes each number.
// Every value is a mean of three months, as in NOAA's official index, so that weather averages out. All steps stand on one time axis and are turned so that up is the El Niño side.
// Grey: the range of the three strongest earlier events of the same kind since 1979, at the same months, and what came after them.
const VERSION = "1.4, 30 December 2026";   // README.md lists the versions
const DATA = "https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/data/enso-story.json", HOME = "https://github.com/AlKhourdajie/pocket-climate", VIEWS = "https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/views/";
const BACK = 17, AHEAD = 10, SPAN = BACK + 1 + AHEAD, KS = Array.from({ length: SPAN }, (_, k) => k);   // the months before and after the middle one of the latest three

// MONTHS are whole numbers here: 12 x the year + the month - 1. "2026-10" becomes such a number
const mi = text => +text.slice(0, 4) * 12 + +text.slice(5, 7) - 1, NAMES_OF_MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const phase = v => { const a = Math.round(v * 10) / 10; return a >= 0.5 ? 1 : a <= -0.5 ? -1 : 0; };
// The data as the drawing wants them: every trace turned so that up is the El Niño side. lamp: 1 or -1 if a step is far from normal on one side. The sea surface is judged by the value as shown, as its class is
const storyOf = d => {
  const steps = {}, E = d.event, O = d.outlook, Q = d.equator;
  for (const [id, r] of Object.entries(d.steps)) {
    const up = r.el_nino_side, turn = a => a.map(v => (v == null ? null : up * v)), a = turn(r.events_low), b = turn(r.events_high), sea = id === "nino34", v = sea ? Math.round(r.value * 10) / 10 : up * r.value, far = sea ? 0.5 : r.standard_deviation;
    steps[id] = { from: mi(r.first), m: mi(r.centre), v: r.value, sd: r.standard_deviation, lamp: v >= far ? 1 : v <= -far ? -1 : 0, line: turn(r.trace), lo: up > 0 ? a : b, hi: up > 0 ? b : a, then: r.same_months, best: r.peak, tops: { 1: r.el_nino_peaks, "-1": r.la_nina_peaks } };
  }
  return { now: { k: mi(d.latest.centre), v: d.latest.value }, from: mi(d.first), steps, past: E && { sign: E.sign, year: E.year, years: E.compared_with }, tops: { 1: d.strongest.el_nino, "-1": d.strongest.la_nina },
    far: O && { from: mi(O.first), lo: O.low, mid: O.median, hi: O.high, issued: O.issued }, where: Q && { wind: [Q.wind.west, Q.wind.centre, Q.wind.east], sea: [Q.sea_surface.nino4, Q.sea_surface.nino34, Q.sea_surface.nino3, Q.sea_surface.nino12] } };
};

// LOOK: deep petrol, ivory ink, rust red for the El Nino side, aqua for the La Nina side
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { spacing: 0, maxWidth: "infinity" };
const GROUND = "#10232E", INK = "#F5F1E8", GRAY = "#B1BEC5", MUTED = "#8798A1", RUST = "#D2603F", WARM = "#F0957A", COOL = "#7CC4CF", GOLD = "#E6BC62", SMALL = "caption2";   // SMALL: iOS's own style for fine print, 11 pt
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: RUST, color: INK, lineGap: 3, fullBleed: true, padding: { top: 20, horizontal: 20, bottom: 12 }, ...FULL };   // the foot stands lower than the sides, which leaves more room above it
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const second = (s, font = 13, o = {}) => t(s, font, "regular", { color: GRAY, ...o }), fine = (s, o = {}) => t(s, SMALL, "regular", { color: MUTED, ...o });
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const icon = (name, label) => Icon(name, { label, font: 17, style: "bold", color: GRAY, width: 32, height: 32, frameAlign: "topTrailing" });
const again = () => Button({ action: "refresh" }, icon("arrow-clockwise", "Refresh"));
// The picture of a view, drawn with the same data. The repository keeps each one, so a posted address goes on showing what the card showed. No pictures yet for new data: no share
const share = (data, view, label = icon("export", "Share this view")) => data.views && Link(VIEWS + data.views + "/" + view + ".png", label);
const tools = (open, sign = null, shared = null) => (open ? Button({ action: "explain" }, icon("x", "Close")) : HStack({ spacing: 8, align: "top" }, sign, shared, Button({ action: "explain", args: { side: "read" } }, icon("info", "How to read it")), again()));
// The time of the reading in the phone's 12 or 24 hours, without am or pm, such as 7:41 or 19:41
const clock = (ctx, time) => { const [h, m] = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ctx.timeZone }).format(time).split(":"); return (ctx.units && ctx.units.hours === 12 ? +h % 12 || 12 : h) + ":" + m; };
// After a tap on the arrow, until the card next updates by itself: the time of the reading, or offline. Most taps find no new number, so the card says that it has looked
const looked = (ctx, o = {}) => { const a = ctx.state.tap; return a && a.f === ctx.family ? second(a.ok ? "✓ " + clock(ctx, a.at) : "offline", SMALL, { minScale: 0.7, ...o }) : null; };
const title = (date, font) => HStack({ spacing: 0, align: "baseline", height: font + 5 }, t("ENSO Story", font, "semibold", { fixedSize: true }), date && second(date, 13, { fixedSize: true, padding: { leading: 8 } }));
// The last line. sign: what a tap on the arrow found, in the medium size
const foot = (wide, sign = null) => HStack({ ...WIDE, height: 14 }, fine("© Alaa Al Khourdajie", LEFT), sign, wide && fine((sign ? "" : "Data: ") + "NOAA, ECMWF, IGCC", { fixedSize: true, padding: { leading: 8 } }));
// The four sides behind the i: how to read the card, what each step is, how it is made, and its numbers beside the strongest events
const tabs = side => HStack({ spacing: 8, height: 32, align: "top" }, [["read", "Read", 36], ["meaning", "Meaning", 62], ["methods", "Methods", 64], ["events", "Events", 50]].map(([id, word, w]) => {
  const on = id === side, label = VStack({ align: "leading", spacing: 3, width: w + 6, height: 32, frameAlign: "topLeading" }, t(word, 15, on ? "semibold" : "regular", { color: on ? INK : GRAY }), Rectangle({ fill: RUST, width: w, height: 2, hidden: !on }));
  return on ? label : Button({ action: "explain", args: { side: id } }, label);
}));

// WORDS
const signed = (x, n) => { if (x == null || !isFinite(x)) return "–"; const w = (Math.abs(x) + 1e-9).toFixed(n); return +w === 0 ? "0" : (x < 0 ? "−" : "+") + w; };
const month = k => NAMES_OF_MONTHS[k % 12], season = k => month(k - 1) + "–" + month(k + 1), NAMES = { 1: "El Niño", 0: "Neutral", "-1": "La Niña" };   // season: the 3 months around k
const classOf = x => { const v = Math.round(Math.abs(x) * 10) / 10; return v >= 2 ? "very strong" : v >= 1.5 ? "strong" : v >= 1 ? "moderate" : "weak"; };
// The steps in their order: key, name, digits, unit, and true if the large size has it. The file's key nino34 holds RONI, NOAA's relative index. Niño 3.4 is the region, and ONI its plain index, which stands beside RONI
const STEPS = [["trade_winds", "Trade winds", 1, "m/s", true], ["warm_water", "Warm water", 1, "°C", true], ["nino34", "RONI", 1, "°C", true], ["rain_clouds", "Rain clouds", 0, "W/m²", true], ["pressure", "Pressure", 1, "SOI"], ["globe", "Globe", 2, "°C", true]];
const ONI = ["oni", "Niño 3.4 (ONI)", 1, "°C", true], tableOf = (s, f) => STEPS.filter(q => f !== "large" || q[4]).flatMap(q => (q[0] === "nino34" && (s.steps || {}).oni ? [q, ONI] : [q]));
// ONI for the same months as RONI, or nothing while it is a month behind
const plainOf = s => { const a = (s.steps || {}).nino34, b = (s.steps || {}).oni; return a && b && a.m === b.m ? b : null; };
const full = (r, n, unit) => (!r ? "–" : unit === "SOI" ? "SOI " + signed(r.v, n) : signed(r.v, n) + " " + unit);
// How to read the card: name, words, and true if the large size has room for it
const readOf = s => [
  ["Order", "Top to bottom: each step follows from the one above", true], ["Values", "Means of three months, as NOAA uses. Weather averages out", true], ["Up, red", "The El Niño side", true], ["Down, blue", "The La Niña side", true],
  ["Grey", "The three strongest " + (s.past ? NAMES[s.past.sign] + "s since 1979 at the same months, and what followed" : "events since 1979, drawn while an event is on"), true], ["Dotted", "NOAA’s outlook with its 90% range", true], ["Niño 3.4", "The plain index of the same sea surface, on the scale of RONI"], ["Upright line", "The latest three months"],
  ["Dots", "Filled when a step is far from normal, hollow when it is near", true], ["Strength", "0.5 weak, 1 moderate, 1.5 strong, 2 °C very strong", true], ["Equator", "Arrows: trade winds weaker (red) or stronger (blue). Area: sea surface less the tropical mean"],
  ["Selection", "One long series for each step, which serves El Niño and La Niña alike"], ["Share", "The arrow out of the box opens a picture of this view, to post, send or save"],
];
// What each step is and does. After NOAA CPC, WMO, Meinen and McPhaden 2000 (warm water), Trenberth et al. 2002 (globe), L'Heureux et al. 2024 (relative index)
const meaningOf = () => [
  ["ENSO", "Natural cycle: El Niño is warm, La Niña is cool", true], ["Trade winds", "Hold warm water in the west. Weaker in El Niño, stronger in La Niña", true],
  ["Warm water", "Heat in the top 300 m along the equator. It builds up before El Niño and is lost during it", true], ["RONI", "Sea surface of the Niño 3.4 region less the tropical mean, which takes out background warming", true], ["Niño 3.4", "The plain index of the region 5° N–5° S, 170–120° W, ONI. It includes background warming"],
  ["Rain clouds", "Heat that leaves for space near 180°. Tall rain clouds reduce it", true], ["Pressure", "Tahiti less Darwin. Low in El Niño, high in La Niña"], ["Globe", "Air temperature above the human-caused level. ENSO drives much of this swing", true],
  ["The loop", "Rain clouds follow the warm water and change the winds further"], ["The end", "El Niño fades as the equator loses its heat. La Niña often follows"],
];
// How each number is made
const methodsOf = s => [
  ["RONI", "NOAA, Relative Oceanic Niño Index, ERSSTv6, against 1991–2020", true], ["Niño 3.4", "NOAA, ONI, against moving 30-year periods"], ["Outlook", "NOAA, official RONI outlook" + (s.far && s.far.issued ? ", " + s.far.issued : ""), true], ["Trade winds", "NOAA, 850 hPa, 175–140° W. New reanalysis since March 2026", true],
  ["Warm water", "NOAA, 130° E–80° W, against 1981–2010", true], ["Rain clouds", "NOAA, outgoing longwave radiation, 170° E–140° W", true], ["Pressure", "NOAA, Southern Oscillation Index, two stations"],
  ["Globe", "ERA5 (ECMWF) less human-caused warming (IGCC). Zero: 1991–2020", true], ["Equator", "NOAA, winds and relative sea surface"], ["Events", "Ranked by the highest RONI since 1979", true], ["Dots", "Filled from 1 standard deviation of 1991–2020, RONI from 0.5"], ["Version", VERSION, true],
];
// The numbers of now beside those of the strongest events. During an event: at the same months, then the furthest of each. Else: the furthest of El Ninos, then of La Ninas
const eventsOf = (s, f, h, both) => {
  const cell = (x, color) => t(x, 13, "regular", { width: 42, frameAlign: "trailing", monospacedDigit: true, color }), P = s.past;
  const part = (words, years, of, first) => VStack(WIDE, HStack({ ...WIDE, height: h }, t(words, 13, "semibold", LEFT), [first, ...years].map((y, i) => cell(y, i ? MUTED : INK))),
    tableOf(s, f).map(([id, name, n, unit]) => { const a = (s.steps || {})[id], v = a ? of(a) : []; return HStack({ ...WIDE, height: h }, second(name + ", " + unit, 13, LEFT), [0, 1, 2, 3].map(i => cell(v[i] == null ? "–" : signed(v[i], n), i ? GRAY : INK))); }));
  return VStack({ align: "leading", spacing: 12, maxWidth: "infinity" }, P ? part("Same months", P.years, a => a.then, P.year) : part("El Niño, peak", s.tops[1], a => [a.then[0], ...a.tops[1]], "Now"), both && (P ? part("Peak", P.years, a => a.best, P.year) : part("La Niña, peak", s.tops[-1], a => [a.then[0], ...a.tops[-1]], "Now")),
    f === "extraLarge" && second("A year stands for the event that began in it." + ((P ? P.years : s.tops[1]).includes(1982) ? " In 1982 a volcano, El Chichón, cooled the globe" : ""), 13, { color: MUTED, lineLimit: 2, lineGap: 0, ...LEFT }));
};
const glue = w => w.replace(/Niño 3/g, "Niño\u00A03").replace(/\b(El|La) N/g, "$1\u00A0N").replace(/(\d) (°C|m\b|hPa)/g, "$1\u00A0$2");   // no line ends inside a name or between a number and its unit
const infoOf = (s, f, side, data) => VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "topLeading" }, tabs(side), side === "events" ? eventsOf(s, f, f === "extraLarge" ? 24 : f === "large" ? 17 : 15.8, true) :
  VStack({ align: "leading", spacing: f === "extraLarge" ? (side === "methods" ? 3 : 5) : 3, maxWidth: "infinity", margin: { top: 2 } }, (side === "methods" ? methodsOf(s) : side === "meaning" ? meaningOf() : readOf(s)).filter(m => f === "extraLarge" || m[2]).map(([name, words]) => HStack({ ...WIDE, align: "top" }, t(name, 13, "regular", { width: 88, frameAlign: "leading" }), second(glue(words), 13, { ...LEFT, lineLimit: 4, lineGap: 0 })))), Spacer({ minLength: 0 }),
  side === "events" && f !== "extraWide" && share(data, f === "large" ? "large-events" : "extra-large-events", HStack({ ...WIDE, height: 32 }, second("Share this view", 13, { ...LEFT, color: GOLD }))),
  f === "extraLarge" && side === "methods" && Link(HOME, HStack({ ...WIDE, height: 32 }, second("All sources, credits and code on GitHub", 13, { ...LEFT, color: GOLD }))));

// DRAWING
// One step on the time axis. two: RONI and Niño 3.4 have a panel each, on one scale. Red and blue: this time, above and below the middle line. Grey: the range of the three events. Dots, only for the sea surface: NOAA's outlook with its 90% range. Upright: the latest three months
const trace = (s, key, w, h, two = false, dot = 6) => {
  const r = (s.steps || {})[key]; if (!r) return Rectangle({ fill: "clear", width: w, height: h });
  const of = name => KS.map(k => r[name][k + s.from - r.from] ?? null), line = of("line"), lo = of("lo"), hi = of("hi"), end = KS.filter(k => line[k] != null).pop(), F = key === "nino34" ? s.far : null, fo = name => KS.map(k => (F && k > end ? F[name][k + s.from - F.from] ?? null : F && k === end ? line[end] : null)), fm = fo("mid"), fl = fo("lo"), fh = fo("hi");
  const mate = two && s.steps[{ nino34: "oni", oni: "nino34" }[key]], O = two && key === "oni" ? s.far : null, also = [...(mate ? ["line", "lo", "hi"].flatMap(name => KS.map(k => mate[name][k + s.from - mate.from])) : []), ...(O ? ["lo", "hi"].flatMap(name => KS.filter(k => k > end).map(k => O[name][k + s.from - O.from])) : [])];   // all that the other panel shows
  const all = [1.5 * r.sd, -1.5 * r.sd, ...line, ...lo, ...hi, ...fl, ...fh, ...also].filter(v => v != null), top = Math.max(...all), span = top - Math.min(...all) || 1, y = v => 0.07 + (top - v) / span * 0.86, x = k => (k + 0.5) / SPAN;
  const area = (a, b, color, opacity) => { const q = KS.filter(k => a[k] != null && b[k] != null); return q.length > 1 && draw([...q.map((k, i) => [i ? "L" : "M", x(k), y(a[k])]), ...[...q].reverse().map(k => ["L", x(k), y(b[k])]), ["Z"]], w, h, { fill: { color, opacity } }); };
  const half = sign => KS.slice(1).flatMap(k => { const a = line[k - 1], b = line[k]; if (a == null || b == null || (a * sign <= 0 && b * sign <= 0)) return []; const cut = [x(k - 1) + a / (a - b) / SPAN, y(0)]; return [["M", ...(a * sign < 0 ? cut : [x(k - 1), y(a)])], ["L", ...(b * sign < 0 ? cut : [x(k), y(b)])]]; });
  const pen = (d, stroke, o) => d.length > 1 && draw(d, w, h, { stroke, lineWidth: 2, lineCap: "round", ...o }), ahead = KS.filter(k => fm[k] != null), hue = line[end] < 0 ? COOL : WARM;
  return ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", label: [...STEPS, ONI].find(q => q[0] === key)[1] + " over 28 months" }, area(hi, lo, INK, 0.2), area(fh, fl, hue, 0.3),
    draw([["M", 0, y(0)], ["L", 1, y(0)]], w, h, { stroke: { color: INK, opacity: 0.35 }, lineWidth: 1 }), draw([["M", x(BACK), 0], ["L", x(BACK), 1]], w, h, { stroke: { color: INK, opacity: 0.35 }, lineWidth: 1 }),
    pen(ahead.map((k, i) => [i ? "L" : "M", x(k), y(fm[k])]), hue, { dash: [0.5, 4] }), pen(half(-1), COOL), pen(half(1), RUST, { accentable: true }),
    end != null && Circle({ fill: line[end] < 0 ? COOL : RUST, width: dot, height: dot, offset: { x: x(end) * w - dot / 2, y: y(line[end]) * h - dot / 2 } }));
};
// The line of dots at the left joins the steps in their order. WORDS: the width of the dots and the words of a step
const WORDS = 124;
// same: a second measure of the step above, so the line passes with no dot of its own
const lamp = (r, h, last, same) => same ? ZStack({ align: "topLeading", width: 14, height: h, frameAlign: "topLeading", label: "Same step as RONI" }, Rectangle({ fill: { color: INK, opacity: 0.3 }, width: 1, height: h, offset: { x: 3.5, y: 2 } })) : ZStack({ align: "topLeading", width: 14, height: h, frameAlign: "topLeading", label: !r ? "No data" : !r.lamp ? "Near normal" : r.lamp > 0 ? "El Niño side" : "La Niña side" },
  Circle({ ...(!r ? { fill: { color: INK, opacity: 0.2 } } : r.lamp ? { fill: r.lamp > 0 ? RUST : COOL } : { stroke: GRAY, lineWidth: 1.5 }), width: 8, height: 8, offset: { x: 0, y: 4 } }), !last && Rectangle({ fill: { color: INK, opacity: 0.3 }, width: 1, height: h - 12, offset: { x: 3.5, y: 14 } }));
const pair = (name, r) => HStack({ spacing: 4, align: "baseline" }, second(name, 13), t(full(r, 1, "°C"), 13, "semibold", { monospacedDigit: true }));   // RONI, and the plain index under it
const strip = (s, [key, name, n, unit], w, h, last, two) => { const r = (s.steps || {})[key], plain = !two && key === "nino34" && plainOf(s), late = r && r.m !== s.from + BACK;   // late: a source that is a month or more behind says its own months
  return HStack({ spacing: 0, height: h, align: "top" }, lamp(r, h, last, key === "oni"), VStack({ align: "leading", spacing: 3, width: WORDS - 14, height: h, frameAlign: "topLeading" }, plain ? [pair(name, r), pair("Niño 3.4", plain)] : [second(name, 13), HStack({ spacing: 4, align: "baseline" }, t(full(r, n, unit), 13, "semibold", { monospacedDigit: true }), late && fine("to " + month(r.m + 1)))]), trace(s, key, w - WORDS, h, two)); };
// Under the traces: the key of the grey range, and the years
const axis = (s, w) => { const jan = KS.filter(k => (s.from + k) % 12 === 0), pw = w - WORDS;
  return HStack({ spacing: 0, height: 17, align: "top" }, HStack({ spacing: 5, width: WORDS, height: 17, frameAlign: "leading" }, s.past && [Capsule({ fill: { color: INK, opacity: 0.3 }, width: 9, height: 8 }), fine(s.past.years.join(", "))]),
    ZStack({ align: "topLeading", width: pw, height: 17, frameAlign: "topLeading" }, draw(jan.flatMap(k => [["M", k / SPAN, 0], ["L", k / SPAN, 1]]), pw, 5, { stroke: MUTED, lineWidth: 1 }), jan.filter(k => k < SPAN - 5).map(k => box(k / SPAN * pw + 4, 1, 34, 16, t(Math.floor((s.from + k) / 12), 13, "regular", { color: MUTED }))))); };
// Where along the equator, from Indonesia at the left to Peru at the right: the wind of three boxes as arrows, the sea surface of the four Niño regions as a profile
const where = (s, w, h) => {
  const p = s.where; if (!p) return Rectangle({ fill: "clear", width: w, height: h });
  const X = lon => (lon - 130) / 150, winds = [157.5, 202.5, 232.5].map((lon, i) => ({ x: X(lon) * w, v: p.wind[i] })), v = p.sea, dh = h - 34, sky = 18, ph = dh - sky;
  const top = Math.max(1, ...v), span = top - Math.min(-0.5, ...v), y = q => (top - q) / span, pts = [[160, v[0]], [185, v[0]], [215, v[1]], [240, v[2]], [268, v[3]], [280, v[3]]];
  const arrow = ({ x, v: a }) => { if (a == null) return null; if (Math.abs(a) < 1) return Circle({ fill: GRAY, width: 5, height: 5, offset: { x: x - 2.5, y: 6.5 } }); const len = Math.min(Math.max(Math.abs(a) * w / 60, 10), w * 0.2), east = a < 0, at = east ? [0, 1] : [1, 0], tip = 5 / len * (east ? -1 : 1);
    return box(x - len / 2, 4, len, 10, draw([["M", at[0], 0.5], ["L", at[1], 0.5], ["M", at[1] + tip, 0], ["L", at[1], 0.5], ["L", at[1] + tip, 1]], len, 10, { stroke: east ? RUST : COOL, lineWidth: 2, lineCap: "round" })); };
  // the profile with a point where it crosses normal, so that its warm part is red and its cool part blue
  const cut = pts.flatMap(([lon, q], i) => { const p = pts[i - 1]; return p && p[1] * q < 0 ? [[p[0] + (lon - p[0]) * p[1] / (p[1] - q), 0], [lon, q]] : [[lon, q]]; }), side = (sign, color) => { const own = cut.map(([lon, q]) => [X(lon), y(q * sign > 0 ? q : 0)]), edge = cut.slice(1).flatMap(([lon, q], i) => (q * sign + cut[i][1] * sign > 0 ? [["M", X(cut[i][0]), y(cut[i][1])], ["L", X(lon), y(q)]] : []));
    return edge.length > 0 && [draw([["M", X(160), y(0)], ...own.map(p => ["L", ...p]), ["L", 1, y(0)], ["Z"]], w, ph, { fill: { color, opacity: 0.45 } }), draw(edge, w, ph, { stroke: color, lineWidth: 2, lineCap: "round" })]; };
  const tag = (value, x, align) => box(x, Math.max(0, sky + Math.min(y(value), y(0)) * ph - 18), 44, 16, t(signed(value, 1) + "°", 13, "semibold", { width: 44, frameAlign: align }));
  return VStack({ align: "leading", spacing: 0, width: w, height: h }, second("Equator: wind and sea against normal", 13, { height: 17 }),
    ZStack({ align: "topLeading", width: w, height: dh, frameAlign: "topLeading", label: "The equator from Indonesia to Peru" }, winds.map(arrow),
      box(0, sky, w, ph, draw([["M", 0, y(0)], ["L", 1, y(0)]], w, ph, { stroke: { color: INK, opacity: 0.35 }, lineWidth: 1 }), side(1, RUST), side(-1, COOL)), tag(v[0], X(160) * w, "leading"), tag(v[3], w - 44, "trailing")),
    ZStack({ align: "topLeading", width: w, height: 17, frameAlign: "topLeading" }, draw([["M", X(180), 0], ["L", X(180), 1]], w, 4, { stroke: MUTED, lineWidth: 1 }), [["Indonesia", 0, 70, "leading"], ["180°", X(180) * w + 4, 36, "leading"], ["Peru", w - 40, 40, "trailing"]].map(([word, x, width, frameAlign]) => box(x, 1, width, 16, t(word, 13, "regular", { color: MUTED, width, frameAlign })))));
};

widget = {
  layout: 2,
  initialState: { data: null, info: null, tap: null },
  refreshMinutes: 360,
  async load(ctx) {
    // GitHub lets a phone keep the file for five minutes. The minute in the address makes a tap on the arrow read it anew
    const r = await fetch(DATA + "?" + Math.floor(Date.now() / 60000)); if (!r.ok) throw new Error("HTTP " + r.status + " for the data file");
    const data = JSON.parse(await r.text()); if (!data.latest || !data.steps) throw new Error("no ENSO data in the file");
    ctx.state.data = data; ctx.state.info = null; ctx.state.tap = null;
  },
  leftOut: { small: ["refresh", "explain"], medium: ["explain"] },
  actions: {
    async refresh(ctx) { let ok = true; try { await widget.load(ctx); } catch (error) { ok = false; } ctx.state.tap = { f: ctx.family, at: ctx.now, ok }; },   // reads the file anew, and keeps the time of the tap and whether the file came
    explain(ctx, args) { ctx.state.info = args && args.side ? { f: ctx.family, side: args.side } : null; ctx.state.tap = null; },   // turns this size over to one of the four sides behind the i, and back
  },

  render(ctx) {
    const data = ctx.state.data, at = ctx.state.info, f = ctx.family, cw = ctx.width - 40, ch = ctx.height - 32;
    if (!data) return VStack({ ...ROOT, align: "center", spacing: 12 }, Icon("wind", { font: 48, style: "duotone", color: INK, fill: RUST }), t(ctx.loadError ? "No data now" : "Getting the data", 15, "semibold"));
    const s = storyOf(data), N = s.now, p = phase(N.v), date = season(N.k), long = date + " " + Math.floor((N.k + 1) / 12), kind = p ? NAMES[p] + ", " + classOf(N.v) : "Neutral";
    const hero = size => t(signed(N.v, 1) + "°C", size, "bold", { color: p < 0 ? COOL : p > 0 ? RUST : INK, contentTransition: "numericText", accentable: true, fixedSize: true });
    if (f === "small") return VStack({ ...ROOT, align: "leading", spacing: 0 }, title(null, 15), hero(28), second(kind, 13, { minScale: 0.85 }), Spacer({ minLength: 0 }), trace(s, "nino34", cw, 42), foot());
    if (f === "medium") {
      const rows = STEPS.filter(q => q[0] !== "nino34"), left = 112, plain = plainOf(s);
      return ZStack({ ...ROOT, align: "topTrailing" }, VStack({ align: "leading", spacing: 0, ...FULL }, title("RONI, " + long, 15), HStack({ align: "bottom", spacing: 14, height: ch - 34 },
        VStack({ align: "leading", spacing: 0, width: left, height: ch - 34 }, hero(28), second(kind, 13, { minScale: 0.85 }), plain && pair("Niño 3.4", plain), Spacer({ minLength: 0 }), trace(s, "nino34", left, plain ? 28 : 42)),
        VStack(WIDE, rows.map(([key, name, n, unit], i) => { const r = (s.steps || {})[key]; return HStack({ ...WIDE, height: 19 }, lamp(r, 19, i === rows.length - 1), second(name, 13, LEFT), t(full(r, n, unit), 13, "semibold", { monospacedDigit: true, fixedSize: true })); }))), foot(true, looked(ctx))), HStack({ spacing: 8, align: "top" }, share(data, "medium"), again()));
    }
    const side = at && at.f === f ? at.side : null, wide = f === "extraWide", w = wide ? (cw - 32) / 2 : cw, two = f !== "large" && !!plainOf(s), list = STEPS.filter(q => f !== "large" || q[4]).flatMap(q => (two && q[0] === "nino34" ? [q, ["oni", "Niño 3.4", 1, "°C"]] : [q]));
    // the first season of the outlook in another phase than now, else its last one
    const F = s.far, ks = F ? F.mid.map((_, i) => F.from + i).filter(k => k > N.k) : [], to = ks.find(k => phase(F.mid[k - F.from]) !== p), next = ks.length ? "NOAA: " + (to ? NAMES[phase(F.mid[to - F.from])].replace("Neutral", "neutral") + " by " + season(to) : (p ? NAMES[p] : "neutral") + " to " + season(ks[ks.length - 1])) : null;
    const head = VStack({ align: "leading", spacing: 4, height: 74 }, title(long, 17), HStack({ spacing: 12, height: 48 }, hero(34), VStack({ align: "leading", spacing: 1, ...LEFT }, t(kind, 15, "semibold"), HStack(WIDE, second("sea surface, RONI", 13, LEFT), !wide && looked(ctx)), next && second(next))));
    const story = (h, gap) => VStack({ align: "leading", spacing: 0, margin: { top: gap } }, list.map((q, i) => strip(s, q, w, h, i === list.length - 1, two)), axis(s, w)), open = side && infoOf(s, f, side, data);
    if (wide) return ZStack({ ...ROOT, align: "topTrailing" }, VStack({ align: "leading", spacing: 0, ...FULL }, HStack({ spacing: 32, align: "top", height: ch - 18 }, VStack({ align: "leading", spacing: 10, width: w, maxHeight: "infinity", frameAlign: "topLeading" }, open || [head, where(s, w, ch - 18 - 74 - 20 - 16 * (tableOf(s, f).length + 1)), eventsOf(s, f, 16, false)]),
      VStack({ align: "leading", spacing: 0, width: w }, story(Math.floor((ch - 18 - 30 - 17) / list.length), 30))), foot(true)), tools(!!side, looked(ctx, { padding: { top: 4 } }), share(data, "ipad")));
    if (side) return ZStack({ ...ROOT, align: "topTrailing" }, open, tools(true));
    if (f === "large") return ZStack({ ...ROOT, align: "topTrailing" }, VStack({ align: "leading", spacing: 0, ...FULL }, head, story(Math.floor((ch - 74 - 6 - 17 - 16) / 5), 6), Spacer({ minLength: 0 }), foot(true)), tools(false, null, share(data, "large")));
    return ZStack({ ...ROOT, align: "topTrailing" }, VStack({ align: "leading", spacing: 0, ...FULL }, head, VStack({ margin: { top: 8 } }, where(s, w, 96)), story(Math.floor((ch - 74 - 8 - 96 - 10 - 17 - 14) / list.length), 10), Spacer({ minLength: 0 }), foot(true)), tools(false, null, share(data, "extra-large")));
  },
  extraWide: ctx => widget.render(ctx),

  // Lock Screen: iOS takes all colour away
  lockScreen: {
    circular: ctx => { const D = ctx.state.data, N = D && D.latest; return Gauge({ value: N ? Math.min(Math.max(N.value, -3), 3) : 0, min: -3, max: 3, valueLabel: N ? signed(N.value, 1) : "–", label: "°C", style: "circular", color: "white" }); },
    rectangular: ctx => { const D = ctx.state.data, N = D && D.latest, p = phase(N ? N.value : 0), r = D && D.steps.trade_winds, g = D && D.steps.globe, row = words => Text(words, { font: 15, lineLimit: 1 });
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text((p ? NAMES[p] : "ENSO") + " " + (N ? signed(N.value, 1) + "°C" : "–"), { font: 15, weight: "semibold", lineLimit: 1 }), row("Trades " + (r ? signed(r.value, 1) + " m/s" : "–")), row("Globe " + (g ? signed(g.value, 2) + "°C" : "–"))); },
    inline: ctx => { const D = ctx.state.data, N = D && D.latest, p = phase(N ? N.value : 0); return Text((p ? NAMES[p] : "ENSO") + " " + (N ? signed(N.value, 1) + "°C" : "–")); },
  },
};
