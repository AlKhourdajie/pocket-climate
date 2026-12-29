"""Build the two data files that the cards read.

Each run reads the files of the data providers, works out every number that the cards show, checks it, and
writes data/climate-daily.json and data/enso-story.json. METHODS.md describes each number.

    python scripts/build_data.py                  read, check and write
    python scripts/build_data.py --dry-run        read, check and print, without writing
    python scripts/build_data.py --save FOLDER    also keep a copy of each source
    python scripts/build_data.py --from FOLDER    read those copies in place of the web

If a source cannot be read, or gives a value outside its plausible range, the last good numbers stay in the
file with their own dates. The run ends with an error if a headline is missing or has grown old, so that GitHub
tells the owner of the repository. Only the standard library of Python 3.10 or later is needed.

(c) 2026 Alaa Al Khourdajie, MIT licence. The data belong to their providers: see CREDITS.md.
"""
import argparse
import csv
import json
import math
import re
import sys
import time
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

HOME = Path(__file__).resolve().parent.parent
ABOUT = "https://github.com/AlKhourdajie/pocket-climate"

# SOURCES -------------------------------------------------------------------------------------------------------
PULSE = "https://sites.ecmwf.int/data/climatepulse/timeseries/csv/"
IGCC = "https://raw.githubusercontent.com/ClimateIndicator/data/main/data/base/"
NSIDC = "https://noaadata.apps.nsidc.org/NOAA/G02135/"
CPC = "https://www.cpc.ncep.noaa.gov/"
SOURCES = {
    "air_daily": PULSE + "daily/timeseries_era5_t2m_daily_global.csv",
    "air_monthly": PULSE + "monthly/timeseries_era5_t2m_monthly_global.csv",
    "sea_surface": PULSE + "monthly/timeseries_era5_sst_monthly_60S-60N_ocean.csv",
    "human_caused": IGCC + "anthropogenic_warming/multi_method_timeseries.csv",
    "ocean_heat": IGCC + "earth_energy_imbalance/earth_energy_imbalance.csv",
    "sea_level": IGCC + "sea_level_rise/IGCC_GMSL_ensemble.csv",
    "gases": IGCC + "greenhouse_gas_concentrations/ghg_concentrations.csv",
    "co2_daily": "https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_trend_gl.csv",
    "arctic": NSIDC + "north/daily/data/N_seaice_extent_daily_v4.0.csv",
    "antarctic": NSIDC + "south/daily/data/S_seaice_extent_daily_v4.0.csv",
    "roni": CPC + "data/indices/Rnino34.ascii.txt",       # the monthly values of the relative index, whose three-month means are RONI
    "oni": CPC + "data/indices/oni.ascii.txt",               # the plain index of the region Nino 3.4, already means of three months
    "outlook": CPC + "products/analysis_monitoring/enso/roni/outlook/",
    "trade_winds": CPC + "data/indices/cpac850",
    "winds_west": CPC + "data/indices/wpac850",
    "winds_east": CPC + "data/indices/epac850",
    "warm_water": CPC + "products/analysis_monitoring/ocean/index/heat_content_index.txt",
    "rain_clouds": CPC + "data/indices/cpolr.mth.91-20.ascii",
    "pressure": CPC + "data/indices/soi",
    "regions": CPC + "data/indices/rel_mthsst9120.txt",
}

# Published values that no provider offers as a data file with a lasting address. They change once a year: see
# "Once a year" in METHODS.md, which also gives the arithmetic.
FIXED = {
    # Copernicus Marine Service, global mean surface pH 1985-2025: 8.11 to 8.04, trend -0.0017 a year
    "ocean_ph": {"value": 8.04, "decade": -0.017, "since": -0.07, "end": "2025"},
    # WGMS through C3S: 9,582 Gt lost from 1975 to 2025, with 362.5 Gt for 1 mm of sea level
    "glaciers": {"decade": 8.3, "since": 26.4, "end": "2025"},
    # IMBIE, Otosaka et al. (2026): 11,309 +- 565 Gt lost from 1979 to 2023. The decade is from the series at C3S
    "ice_sheets": {"decade": 12.1, "since": 31.4, "end": "2023"},
}
HUMAN_RANGE = {"2025": [1.1, 1.7]}                     # likely range of human-caused warming, Forster et al. (2026)
PATHWAYS = {"LD": 1.33, "Ren": 1.75, "SP": 1.79}       # CO2 growth of the 2020s in ppm a year in the C1 IMPs of AR6

# The rows of Climate Daily: name, unit, start of the record, source, and the plausible range of the last change
ROWS = {
    "air": ("Air, 12 months", "°C", "1850–1900", "ERA5, ECMWF and C3S", (0.5, 3)),
    "human_caused": ("Human-caused warming", "°C", "1850–1900", "IGCC, Forster et al. (2026)", (1, 2.5)),
    "enso": ("ENSO (RONI)", "°C", None, "NOAA CPC", (-4, 4)),
    "sea_surface": ("Sea surface, 60°S–60°N", "°C", "1980s", "ERA5, ECMWF and C3S", (0, 2)),
    "ocean_heat": ("Ocean heat", "ZJ", "1971", "IGCC, Forster et al. (2026)", (400, 1500)),
    "sea_level": ("Sea level", "mm", "1901", "IGCC, Forster et al. (2026)", (200, 500)),
    "ocean_ph": ("Ocean pH", "", "1985", "Copernicus Marine Service", (-0.2, 0)),
    "arctic": ("Arctic sea ice", "million km²", "1980s", "NSIDC", (-6, 0)),
    "antarctic": ("Antarctic sea ice", "million km²", "1980s", "NSIDC", (-5, 2)),
    "glaciers": ("Glacier loss", "mm of sea level", "1975", "WGMS and C3S", (20, 60)),
    "ice_sheets": ("Ice sheet loss", "mm of sea level", "1979", "IMBIE, Otosaka et al. (2026)", (20, 80)),
    "co2": ("CO₂", "ppm", "1850–1900", "NOAA GML, with IGCC for earlier years", (120, 250)),
    "co2_since_2020": ("CO₂ since 2020", "ppm", "2020", "NOAA GML and IGCC", (10, 40)),
    "methane": ("Methane", "ppb", "1850–1900", "IGCC, Forster et al. (2026)", (900, 1600)),
}

COLUMNS = {"value": "the latest value", "decade": "the mean of the last ten full years less the mean of the ten years before",
           "since": "the change since the start of the record, or since 1850–1900"}

# The steps of ENSO Story: name, unit, the sign that stands for El Nino, source, and the plausible range. The key nino34
# holds RONI. It keeps its name because the cards that people have installed read it
STEPS = {
    "trade_winds": ("Trade winds", "m/s", -1, "NOAA CPC", (-25, 25)),
    "warm_water": ("Warm water", "°C", 1, "NOAA CPC", (-4, 4)),
    "nino34": ("RONI", "°C", 1, "NOAA CPC", (-4, 4)),
    "oni": ("Niño 3.4 (ONI)", "°C", 1, "NOAA CPC", (-4, 4)),
    "rain_clouds": ("Rain clouds", "W/m²", -1, "NOAA CPC", (-90, 60)),
    "pressure": ("Pressure", "SOI", -1, "NOAA CPC", (-6, 6)),
    "globe": ("Globe", "°C", 1, "ERA5 less human-caused warming (IGCC)", (-1.5, 1.5)),
}
BACK, AHEAD = 17, 10          # months of the traces before and after the latest three-month mean
MONTHS = BACK + 1 + AHEAD


# READING -------------------------------------------------------------------------------------------------------
def fetch(url, tries=3):
    """The text at an address."""
    request = urllib.request.Request(url, headers={"User-Agent": f"pocket-climate (+{ABOUT})"})
    for left in reversed(range(tries)):
        try:
            with urllib.request.urlopen(request, timeout=60) as reply:
                return reply.read().decode("utf-8", "replace")
        except OSError:
            if not left:
                raise
            time.sleep(10)


def table(text):
    """The rows of a CSV file as dictionaries, without its comments."""
    lines = [line for line in text.splitlines() if line.strip() and not line.startswith("#")]
    return list(csv.DictReader(lines, skipinitialspace=True))


def month(year, number):
    """A month as one whole number, so that months can be counted."""
    return year * 12 + number - 1


def say(k):
    """2026-11 for such a number."""
    return f"{k // 12}-{k % 12 + 1:02d}"


def unsay(text):
    """The number of a month written as 2026-11."""
    return month(int(text[:4]), int(text[5:7]))


def mean(values):
    values = list(values)
    return sum(values) / len(values)


def between(series, first, last):
    """The mean of a series from one month or year to another. A gap is an error."""
    return mean(series[k] for k in range(first, last + 1))


def by_month(text, column):
    """{month: value} of a monthly file of ECMWF."""
    return {unsay(r["date"]): float(r[column]) for r in table(text) if r[column]}


def by_year(text, column):
    """{year: value} of a yearly file of IGCC. A last row without a year stands for the year after the one before."""
    out, year = {}, None
    for r in table(text):
        year = int(float(r["time"])) if r["time"] else year + 1
        if r[column]:
            out[year] = float(r[column])
    return out


def number(text):
    """A value of NOAA, or None for a month that is still to come (-99.9 or -999.9)."""
    text = text.strip()
    return None if not text or float(text) <= -99 else float(text)


def columns(text, *wanted):
    """Monthly series of a NOAA file with a year, a month and values in each row."""
    out = [{} for _ in wanted]
    for line in text.splitlines():
        r = line.split()
        if len(r) > 2 and re.fullmatch(r"(19|20)\d\d", r[0]) and 1 <= int(r[1]) <= 12:
            for series, c in zip(out, wanted):
                if (v := number(r[c])) is not None:
                    series[month(int(r[0]), int(r[1]))] = v
    return out if len(out) > 1 else out[0]


def block(text, title):
    """A monthly series of a NOAA file with one row a year, under the title given. Values take 6 characters each and
    can touch, as in -8.4-999.9."""
    parts = re.split(r"YEAR +JAN[^\n]*\n", text)
    for above, rows in zip(parts, parts[1:]):
        if any(title in line for line in above.splitlines()[-4:]):
            out = {}
            for line in rows.splitlines():
                if re.match(r"(19|20)\d\d", line):
                    for m in range(12):
                        if (v := number(line[4 + 6 * m:10 + 6 * m])) is not None:
                            out[month(int(line[:4]), m + 1)] = v
            return out
    raise ValueError(f"no block {title}")


# CLIMATE DAILY -------------------------------------------------------------------------------------------------
def air_daily(text):
    """The last 365 days above 1850-1900, the record of all earlier years for each date, and the year so far.
    The latest day is preliminary: ECMWF takes its last two hours from forecasts and gives the final value a day later."""
    days = {date.fromisoformat(r["date"]): float(r["anom_1850_1900"]) for r in table(text) if r["status"] in ("FINAL", "PRELIMINARY")}
    last = max(days)
    window = [last - timedelta(days=364 - i) for i in range(365)]

    def record(day):
        n = 28 if (day.month, day.day) == (2, 29) else day.day
        return max(days[d] for y in range(1940, day.year) if (d := date(y, day.month, n)) in days)

    year = (last - timedelta(days=31)).year            # in January it is still the year before
    own = {d: v for d, v in days.items() if d.year == year}
    high, low = max(own, key=own.get), min(own, key=own.get)
    return {
        "unit": "°C above 1850–1900", "source": "ERA5, ECMWF and C3S, latest day preliminary", "last": last.isoformat(), "now": round(days[last], 4),
        "record_now": round(record(last), 4), "year": year, "days_over_2": sum(v >= 2 for v in own.values()),
        "highest": {"day": high.isoformat(), "value": round(own[high], 4)},
        "lowest": {"day": low.isoformat(), "value": round(own[low], 4)},
        "first": window[0].isoformat(), "values": [round(days[d], 3) for d in window],
        "records": [round(record(d), 3) for d in window],
    }


def monthly_change(series, zero=0.0):
    """The mean of the last 12 months less zero, and the mean of the last ten full years less the ten before."""
    last = max(series)
    full = last if last % 12 == 11 else last - last % 12 - 1
    return {"decade": between(series, full - 119, full) - between(series, full - 239, full - 120),
            "since": between(series, last - 11, last) - zero, "end": say(last)}


def yearly_change(series, zero=0.0):
    """The same for a yearly series, with its last year in place of the 12 months."""
    last = max(series)
    return {"decade": between(series, last - 9, last) - between(series, last - 19, last - 10),
            "since": series[last] - zero, "end": str(last)}


def sea_surface(text):
    series = by_month(text, "anom_1991_2020")
    return monthly_change(series, between(series, month(1980, 1), month(1989, 12)))


def sea_ice(text):
    """Extent as the mean of the last 365 days, which takes the seasons out. Days without data, among them every
    second day before 1987 and six weeks at the turn of 1988, are filled in a straight line."""
    points = []
    for line in text.splitlines():
        r = [x.strip() for x in line.split(",")[:4]]
        if re.fullmatch(r"\d{4}", r[0]) and float(r[3]) > 0:
            points.append((date(int(r[0]), int(r[1]), int(r[2])).toordinal(), float(r[3])))
    points.sort()
    days = {}
    for (a, va), (b, vb) in zip(points, points[1:]):
        for d in range(a, b + 1):
            days[d] = va + (vb - va) * (d - a) / (b - a)
    last = points[-1][0]
    full = date.fromordinal(last + 1).year - 1         # the last year that is complete

    def years(first, final):
        return between(days, date(first, 1, 1).toordinal(), date(final, 12, 31).toordinal())

    now = between(days, last - 364, last)
    return {"value": now, "decade": years(full - 9, full) - years(full - 19, full - 10),
            "since": now - years(1980, 1989), "end": date.fromordinal(last).isoformat()}


def carbon(text, yearly, day):
    """CO2 on a day, or on the last day before it, and its rise since the start of 2020."""
    rows = [(date(int(r["year"]), int(r["month"]), int(r["day"])), float(r["trend"])) for r in table(text)]
    end, now = max(r for r in rows if r[0] <= day)

    def start_of(year):                                # yearly means stand in the middle of their year
        return (yearly[year - 1] + yearly[year]) / 2

    then = start_of(2030) if end.year >= 2030 and 2030 in yearly else now
    allowed = [round(10 * v) for v in (min(PATHWAYS.values()), max(PATHWAYS.values()))]
    return ({"value": now, "decade": yearly_change(yearly)["decade"], "since": now - between(yearly, 1850, 1900), "end": end.isoformat()},
            {"value": then - start_of(2020), "since": then - start_of(2020), "end": end.isoformat(), "pathways_2020_2030": allowed})


def latest_enso(text):
    """RONI, NOAA's Relative Oceanic Nino Index: the mean of the latest three months."""
    series = columns(text, 2)
    last = max(series)
    return {"value": between(series, last - 2, last), "since": between(series, last - 2, last), "end": say(last)}


def climate_daily(get, old, warn):
    """The file of Climate Daily. get(name) gives the text of a source."""
    out = {"daily": old.get("daily"), "columns": COLUMNS, "rows": {k: r for k, r in old.get("rows", {}).items() if k in ROWS}}

    def put(names, work):
        try:
            made = work()
            for name, r in zip(names.split(), made if isinstance(made, tuple) else (made,)):
                low, high = ROWS[name][4]
                if not low <= r["since"] <= high:
                    raise ValueError(f"{name} {r['since']:.3f} is outside {low} to {high}")
                before = out["rows"].get(name)
                if before and before["end"] > r["end"]:
                    raise ValueError(f"{name} ends {r['end']}, before the {before['end']} of the last run")
                title, unit, start, source, _ = ROWS[name]
                if name in ("enso", "co2_since_2020"):
                    r.pop("since")
                r = {k: round(v, 5) if isinstance(v, float) else v for k, v in r.items()}    # enough digits to round once more
                numbers = {k: r.pop(k) for k in ("value", "decade", "since") if k in r}
                out["rows"][name] = {"name": title, "unit": unit, **numbers, **({"start": start} if start else {}), **r, "source": source}
        except Exception as error:                     # one source must never take the others down
            warn(names, error)

    try:
        daily = air_daily(get("air_daily"))
        if not all(-1 < v < 4 for v in daily["values"]):
            raise ValueError("a daily temperature is outside -1 to 4")
        if not out["daily"] or daily["last"] >= out["daily"]["last"]:
            out["daily"] = daily
    except Exception as error:
        warn("air_daily", error)
    day = date.fromisoformat(out["daily"]["last"]) if out["daily"] else date.max

    put("air", lambda: monthly_change(by_month(get("air_monthly"), "anom_1850_1900")))
    put("human_caused", lambda: with_range(yearly_change(by_year(get("human_caused"), "Multi-method mean"))))
    put("enso", lambda: latest_enso(get("roni")))
    put("sea_surface", lambda: sea_surface(get("sea_surface")))
    put("ocean_heat", lambda: since_first(by_year(get("ocean_heat"), "ocean_full-depth"), 1971))
    put("sea_level", lambda: since_first(by_year(get("sea_level"), "mean"), 1901))
    put("ocean_ph", lambda: dict(FIXED["ocean_ph"]))
    put("arctic", lambda: sea_ice(get("arctic")))
    put("antarctic", lambda: sea_ice(get("antarctic")))
    put("glaciers", lambda: dict(FIXED["glaciers"]))
    put("ice_sheets", lambda: dict(FIXED["ice_sheets"]))
    put("co2 co2_since_2020", lambda: carbon(get("co2_daily"), by_year(get("gases"), "CO2"), day))
    put("methane", lambda: methane(by_year(get("gases"), "CH4")))
    out["rows"] = {k: out["rows"][k] for k in ROWS if k in out["rows"]}
    return out


def with_range(r):
    """Human-caused warming with its assessed range, which is known for the years in HUMAN_RANGE."""
    return {**r, **({"likely_range": HUMAN_RANGE[r["end"]]} if r["end"] in HUMAN_RANGE else {})}


def since_first(series, year):
    return yearly_change(series, series[year])


def methane(series):
    return {"value": series[max(series)], **yearly_change(series, between(series, 1850, 1900))}


# ENSO STORY ----------------------------------------------------------------------------------------------------
def three(series):
    """Means of three months around each month, as in NOAA's index. They take the weather out."""
    return {k: (series[k - 1] + series[k] + series[k + 1]) / 3 for k in series if k - 1 in series and k + 1 in series}


def tenth(v):
    """To one decimal, as the cards show it."""
    return math.floor(v * 10 + 0.5) / 10


def phase(v):
    """1 for El Nino, -1 for La Nina, 0 for neutral, from the value as shown."""
    return 1 if tenth(v) >= 0.5 else -1 if tenth(v) <= -0.5 else 0


def strongest(index, sign, before):
    """The first years of the three strongest events of one sign from 1979 to the year given. An event runs from June
    to May, and two of them are at least two years apart, as one event can last over two winters."""
    def peak(year):
        return max((index[k] * sign for k in range(month(year, 6), month(year, 6) + 12) if k in index), default=-9)

    out = []
    for year in sorted(range(1979, before), key=peak, reverse=True):
        if len(out) < 3 and all(abs(year - y) > 1 for y in out):
            out.append(year)
    return sorted(out)


def above_human(air, human):
    """Air temperature less human-caused warming, with the mean of 1991-2020 set to 0. Human-caused warming stands in
    the middle of each year and goes on from its last year at the pace of its last ten."""
    last = max(human)
    pace = (human[last] - human[last - 10]) / 10

    def at(x):
        if x >= last + 0.5:
            return human[last] + pace * (x - last - 0.5)
        y = math.floor(x - 0.5)
        return human[y] + (human[y + 1] - human[y]) * (x - 0.5 - y)

    raw = {k: v - at(k / 12 + 1 / 24) for k, v in air.items() if k >= month(1979, 1)}
    zero = between(raw, month(1991, 1), month(2020, 12))
    return {k: v - zero for k, v in raw.items()}


def outlook(html, near):
    """NOAA's official outlook of RONI: the median and the 5 and 95% values of each season to come.
    near: a month close to the middle of its first season."""
    text = re.sub(r"\s+", " ", re.sub(r"<[^>]*>", " ", html))
    rows = re.findall(r"\b([JFMASOND]{3}) [A-Z][a-z]{2} [A-Z][a-z]{2} [A-Z][a-z]{2}((?: -?\d+(?:\.\d+)?){7})", text)
    first = "DJFMAMJJASONDJ".find(rows[0][0]) if len(rows) >= 5 else -1          # the middle month of the season, from 0
    if first < 0:
        raise ValueError("no outlook table")
    values = [[float(x) for x in r[1].split()] for r in rows]
    issued = re.search(r"Issued ([A-Z][a-z]+ \d{4})", text)
    return {"first": say(near + (first - near % 12 + 18) % 12 - 6), "low": [v[0] for v in values], "median": [v[3] for v in values],
            "high": [v[6] for v in values], "issued": issued[1] if issued else None, "source": "NOAA CPC"}


SEASONS = "DJF JFM FMA MAM AMJ MJJ JJA JAS ASO SON OND NDJ".split()


def oceanic(text):
    """NOAA's Oceanic Nino Index by the middle month of its seasons: DJF 1950 stands for January 1950."""
    rows = [line.split() for line in text.splitlines()]
    return {month(int(r[1]), SEASONS.index(r[0]) + 1): float(r[3]) for r in rows if len(r) == 4 and r[0] in SEASONS and float(r[3]) > -90}


def step(name, series, first, event, tops, smooth=three):
    """One step of the story: its latest value, its trace over 28 months, and the strongest events beside it. smooth=dict
    takes a series that is made of three-month means already."""
    title, unit, side, source, (low, high) = STEPS[name]
    q = smooth(series)
    last = min(max(q), first + BACK)
    if last < first + BACK - 4:
        raise ValueError(f"{name} stopped in {say(max(series))}")
    if not low <= q[last] <= high:
        raise ValueError(f"{name} {q[last]:.2f} is outside {low} to {high}")
    trace = [q.get(first + k) if first + k <= last else None for k in range(MONTHS)]
    years = event["compared_with"] if event else []
    shifts = [(event["year"] - y) * 12 for y in years]
    events = [[q.get(first + k - s) for s in shifts] for k in range(MONTHS)]
    known = [[v for v in values if v is not None] for values in events]
    usual = [q[k] for k in range(month(1991, 1), month(2020, 12) + 1) if k in q]

    def furthest(year, sign, end=None):
        """The furthest value on the side of an event, from April of its first year to August of the next."""
        months = [k for k in range(month(year, 4), month(year, 4) + 17) if k in q and (end is None or k <= end)]
        return max((q[k] * side * sign for k in months), default=None), side * sign

    def peak(*args):
        v, s = furthest(*args)
        return None if v is None else round(v * s, 5)

    def short(values, digits=5):
        return [None if v is None else round(v, digits) for v in values]

    return {
        "name": title, "unit": unit, "el_nino_side": side, "source": source, "centre": say(last), "value": round(q[last], 5),
        "standard_deviation": round(math.sqrt(mean(v * v for v in usual) - mean(usual) ** 2), 5), "first": say(first),
        "trace": short(trace, 3), "events_low": short([min(v) if len(v) > 1 else None for v in known], 3),
        "events_high": short([max(v) if len(v) > 1 else None for v in known], 3),
        "same_months": short([q[last]] + [q.get(last - s) for s in shifts]),
        "peak": [peak(event["year"], event["sign"], last)] + [peak(y, event["sign"]) for y in years] if event else None,
        "el_nino_peaks": [peak(y, 1) for y in tops["el_nino"]], "la_nina_peaks": [peak(y, -1) for y in tops["la_nina"]],
    }


def equator(west, centre, east, regions, now):
    """The wind of three boxes (135E-180, 175-140W, 135-120W) and the sea surface of the four Nino regions, as means of
    the same three months."""
    winds, seas = [three(s) for s in (west, centre, east)], [three(s) for s in regions]
    last = min([now] + [max(s) for s in winds + seas])
    if last < now - 3:
        raise ValueError("winds or sea surface along the equator stopped")
    boxes, parts = ("west", "centre", "east"), ("nino4", "nino34", "nino3", "nino12")       # from Indonesia to Peru
    return {"centre": say(last), "wind": {n: round(s[last], 4) for n, s in zip(boxes, winds)},
            "sea_surface": {n: round(s[last], 4) for n, s in zip(parts, seas)}, "source": "NOAA CPC"}


def enso_story(get, old, warn):
    """The file of ENSO Story."""
    out = {k: old.get(k) for k in ("latest", "first", "event", "strongest")}
    nino = None
    try:
        nino = columns(get("roni"), 2)
        index = three(nino)
        now = max(index)
        if old.get("latest") and unsay(old["latest"]["centre"]) > now:
            raise ValueError(f"the index ends {say(now)}, before that of the last run")
        near = [k for k in sorted(index) if now - 12 < k <= now]
        furthest = max(near, key=lambda k: abs(index[k]))
        # the event that is on, or else one of 1 degree or more within the last year
        sign = phase(index[now]) or (int(math.copysign(1, index[furthest])) if abs(index[furthest]) >= 1 else 0)
        year = (max(near, key=lambda k: index[k] * sign) - 5) // 12
        out = {
            "latest": {"centre": say(now), "value": round(index[now], 5)}, "first": say(now - BACK),
            "event": {"sign": sign, "year": year, "compared_with": strongest(index, sign, year)} if sign else None,
            "strongest": {"el_nino": strongest(index, 1, now // 12), "la_nina": strongest(index, -1, now // 12)},
        }
    except Exception as error:
        warn("roni", error)
    if not out["latest"]:
        return out
    now, first = unsay(out["latest"]["centre"]), unsay(out["first"])
    kept = {k: s for k, s in (old.get("steps") or {}).items() if k in STEPS and unsay(s["centre"]) >= now - 4}

    def put(name, read, **how):
        try:
            kept[name] = step(name, read(), first, out["event"], out["strongest"], **how)
        except Exception as error:
            warn(name, error)

    put("trade_winds", lambda: block(get("trade_winds"), "ANOMALY"))
    put("warm_water", lambda: columns(get("warm_water"), 2))
    if nino:
        put("nino34", lambda: nino)
    put("oni", lambda: oceanic(get("oni")), smooth=dict)
    put("rain_clouds", lambda: columns(get("rain_clouds"), 2))
    put("pressure", lambda: block(get("pressure"), "STANDARDIZED"))
    # the difference from 1991-2020: the offset to 1850-1900 changes with the season, and human-caused warming does not
    put("globe", lambda: above_human(by_month(get("air_monthly"), "anom_1991_2020"), by_year(get("human_caused"), "Multi-method mean")))
    out["steps"] = {k: kept[k] for k in STEPS if k in kept}
    try:
        out["outlook"] = outlook(get("outlook"), now + 2)
    except Exception as error:
        warn("outlook", error)
        out["outlook"] = old.get("outlook")
    if out["outlook"] and unsay(out["outlook"]["first"]) + len(out["outlook"]["median"]) - 1 <= now:
        out["outlook"] = None                          # it lies in the past
    try:
        winds = [block(get(n), "ANOMALY") for n in ("winds_west", "trade_winds", "winds_east")]
        out["equator"] = equator(*winds, columns(get("regions"), 4, 5, 3, 2), now)
    except Exception as error:
        warn("equator", error)
        out["equator"] = old.get("equator") if old.get("equator") and unsay(old["equator"]["centre"]) >= now - 3 else None
    return out


# WRITING -------------------------------------------------------------------------------------------------------
def written(value, level=0):
    """JSON with one entry a line and each list on one line, so that a change is easy to see."""
    if isinstance(value, dict) and (level == 0 or any(isinstance(v, dict) or isinstance(v, list) and len(v) > 4 for v in value.values())):
        inner = ",\n".join(" " * (level + 1) + json.dumps(k, ensure_ascii=False) + ": " + written(v, level + 1) for k, v in value.items())
        return "{\n" + inner + "\n" + " " * level + "}"
    return json.dumps(value, ensure_ascii=False)


def save(path, card, content, dry):
    """Write a file if anything but its time has changed. A new file has no pictures to share until draw_views.py has drawn them."""
    old = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    if {k: v for k, v in old.items() if k not in ("card", "about", "made", "views")} == content:
        print(f"\n{path.name}: no change")
        return
    made = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    if not dry:
        path.parent.mkdir(exist_ok=True)
        path.write_text(written({"card": card, "about": ABOUT, "made": made, **content}) + "\n", encoding="utf-8", newline="\n")
    print(f"\n{path.name}: {'would be ' if dry else ''}written")


def show(climate, enso):
    """Every number as the cards show it, to compare with the sites of the providers."""
    def f(v, n, sign=True):                            # a half goes away from 0, as in the cards
        w = "" if v is None else f"{abs(v) + 1e-9:,.{n}f}"
        return w if not (w and sign) else ("-" if v < 0 else "+") + w

    d = climate["daily"]
    print(f"\nCLIMATE DAILY\n{d['last']}: {d['now']:+.2f} °C, record of earlier years for the date {d['record_now']:+.2f}. "
          f"{d['year']}: highest {d['highest']['value']:.2f} on {d['highest']['day']}, lowest {d['lowest']['value']:.2f} on "
          f"{d['lowest']['day']}, {d['days_over_2']} days at 2 °C or more" if d else "\nCLIMATE DAILY\nno daily temperature")
    digits = {"°C": 2, "million km²": 2, "": 2}
    print(f"{'':26}{'value':>10}{'decade':>9}{'since':>9}  start       end")
    for name, r in climate["rows"].items():
        n = digits.get(r["unit"], 0)
        shown = f(r.get("value"), 1 if name in ("enso", "co2") else n, name in ("enso", "co2_since_2020"))
        print(f"{r['name']:26}{shown:>10}{f(r.get('decade'), n):>9}{f(r.get('since'), n):>9}  {r.get('start', ''):11} {r['end']}  {r['unit']}")
    if not enso.get("latest"):
        return print("\nENSO STORY\nno index")
    e, o = enso["event"], enso.get("outlook")
    print(f"\nENSO STORY\n{enso['latest']['value']:+.2f} °C, three months around {enso['latest']['centre']}. Compared with {e['compared_with'] if e else 'none'}")
    for s in enso["steps"].values():
        print(f"{s['name']:26}{s['value']:>+10.2f}  {s['unit']:6} {s['centre']}  same months {s['same_months'][1:]}  peaks {s['peak'] and s['peak'][1:]}")
    if o:
        print(f"Outlook of {o['issued']}, median from {o['first']}: {o['median']}")


def too_old(climate, enso, today):
    """What has not moved for longer than its provider ever takes."""
    age = {"daily temperature": (today - date.fromisoformat(climate["daily"]["last"])).days if climate["daily"] else 999}
    for name in ("co2", "arctic", "antarctic"):
        r = climate["rows"].get(name)
        age[name] = (today - date.fromisoformat(r["end"])).days if r else 999
    limits = {"daily temperature": 12}
    late = [f"{k} is {v} days old" for k, v in age.items() if v > limits.get(k, 30)]
    now = month(today.year, today.month)
    for name in ("air", "enso", "sea_surface"):
        r = climate["rows"].get(name)
        if not r or now - unsay(r["end"]) > 3:
            late.append(f"{name} ends {r['end'] if r else 'nowhere'}")
    if not enso.get("latest") or now - unsay(enso["latest"]["centre"]) > 4:
        late.append("the ENSO index has not moved for three months")
    return late + [f"{name} is missing from ENSO Story" for name in STEPS if name not in enso.get("steps", {})]


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ask = argparse.ArgumentParser(description="Build the data files of the cards.")
    ask.add_argument("--dry-run", action="store_true", help="print the numbers and write nothing")
    ask.add_argument("--save", type=Path, metavar="FOLDER", help="keep a copy of each source")
    ask.add_argument("--from", type=Path, dest="copies", metavar="FOLDER", help="read such copies in place of the web")
    ask.add_argument("--to", type=Path, default=HOME / "data", metavar="FOLDER", help="where the data files go")
    options = ask.parse_args()
    texts, faults = {}, []

    def get(name):
        if name not in texts:
            try:
                texts[name] = (options.copies / name).read_text(encoding="utf-8") if options.copies else fetch(SOURCES[name])
            except Exception as error:
                texts[name] = error
            if options.save and isinstance(texts[name], str):
                options.save.mkdir(parents=True, exist_ok=True)
                (options.save / name).write_text(texts[name], encoding="utf-8")
        if isinstance(texts[name], Exception):
            raise texts[name]
        return texts[name]

    def warn(name, error):
        faults.append(name)
        print(f"::warning title=Last good numbers stay for {name}::{type(error).__name__}: {str(error)[:200]}")

    made = {}
    for file, card, build in (("climate-daily.json", "Climate Daily", climate_daily), ("enso-story.json", "ENSO Story", enso_story)):
        path = options.to / file
        made[file] = build(get, json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}, warn)
    climate, enso = made["climate-daily.json"], made["enso-story.json"]
    show(climate, enso)
    if not climate["daily"] or not enso.get("latest"):
        sys.exit("A headline is missing. Nothing was written.")
    save(options.to / "climate-daily.json", "Climate Daily", climate, options.dry_run)
    save(options.to / "enso-story.json", "ENSO Story", enso, options.dry_run)
    if late := too_old(climate, enso, datetime.now(timezone.utc).date()):
        sys.exit("Too old: " + ", ".join(late))


if __name__ == "__main__":
    main()
