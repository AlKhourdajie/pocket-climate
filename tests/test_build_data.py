"""Tests of scripts/build_data.py on short samples in the layouts of the providers. No network is used.

    python -m unittest discover -s tests
"""
import json
import sys
import unittest
from datetime import date, timedelta
from pathlib import Path

HOME = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HOME / "scripts"))
import build_data as b  # noqa: E402

NOAA_BLOCKS = """850 MB TRADE WIND INDEX(175W-140W)5N 5S  CENTRAL PACIFIC
                    ORIGINAL        DATA

YEAR   JAN   FEB   MAR   APR   MAY   JUN   JUL   AUG   SEP   OCT   NOV   DEC
2025   6.3  10.0   9.8   7.9   7.8   9.2   6.9   6.9   6.7   5.9   8.6   7.9
850 MB TRADE WIND INDEX(175W-140W)5N 5S  CENTRAL PACIFIC
                        ANOMALY

YEAR   JAN   FEB   MAR   APR   MAY   JUN   JUL   AUG   SEP   OCT   NOV   DEC
2025   1.1   1.0   0.5   0.5   0.9   0.4   1.2   0.7   0.6   0.8   1.4   0.2
2026   0.4   1.0   0.6  -0.1  -0.6  -1.6  -2.4  -2.5  -7.6  -8.6  -8.4-999.9
2027-999.9-999.9-999.9-999.9-999.9-999.9-999.9-999.9-999.9-999.9-999.9-999.9
"""


def outlook_page(seasons):
    rows = "".join(f'<tr><th scope="row"><abbr>{s} <span role="tooltip">{words}</span></abbr></th><td>-0.1</td><td>0.1</td><td>0.2</td>'
                   f"<td>{m}</td><td>0.6</td><td>0.7</td><td>0.9</td></tr>" for s, words, m in seasons)
    return f"<h2>Issued December 2026</h2><table><tr><th>Season</th><th>5%</th></tr>{rows}</table>"


SEASONS = [("NDJ", "Nov Dec Jan", 2.31), ("DJF", "Dec Jan Feb", 2.2), ("JFM", "Jan Feb Mar", 1.77), ("FMA", "Feb Mar Apr", 1.23), ("MAM", "Mar Apr May", 0.79)]


def daily_file(first, last, value, preliminary=0):
    """The layout of ECMWF's daily file, with a temperature for each day from a function."""
    lines, n = ["# Title: ERA5 daily 2m temperature", "date,t2m,clim_1991_2020,anom_1991_2020,offset_1850_1900,anom_1850_1900,status"], (last - first).days
    for i in range(n + 1):
        d = first + timedelta(days=i)
        lines.append(f"{d},14.0,13.0,1.0,0.9,{value(d):.4f},{'PRELIMINARY' if n - i < preliminary else 'FINAL'}")
    return "\n".join(lines) + "\n"


class Reading(unittest.TestCase):
    def test_columns_that_touch_are_kept_apart(self):
        wind = b.block(NOAA_BLOCKS, "ANOMALY")
        self.assertEqual(wind[b.month(2026, 11)], -8.4)
        self.assertEqual(wind[b.month(2025, 1)], 1.1)
        self.assertNotIn(b.month(2026, 12), wind)
        self.assertRaises(ValueError, b.block, NOAA_BLOCKS, "STANDARDIZED")

    def test_numbers_without_a_leading_zero(self):
        self.assertEqual(b.columns("YR MON 130E-80W 160E-80W\n1979 1 .56 -.09\n1979 2 -99.9 .83\n", 2), {b.month(1979, 1): 0.56})

    def test_a_last_row_without_a_year_follows_the_row_before(self):
        text = "time,timebound_lower,timebound_upper,ocean_full-depth\n2023.5,2023,2024,500.5\n2024.5,2024,2025,508.8\n,,,537.8\n"
        self.assertEqual(b.by_year(text, "ocean_full-depth"), {2023: 500.5, 2024: 508.8, 2025: 537.8})

    def test_outlook_across_the_turn_of_the_year(self):
        o = b.outlook(outlook_page(SEASONS), b.month(2026, 12))
        self.assertEqual((o["first"], o["median"][0], o["low"][0], o["high"][0], o["issued"]), ("2026-12", 2.31, -0.1, 0.9, "December 2026"))
        self.assertEqual(b.outlook(outlook_page(SEASONS[1:] + [("AMJ", "Apr May Jun", 0.36)]), b.month(2027, 1))["first"], "2027-01")
        self.assertRaises(ValueError, b.outlook, "<p>The page has moved</p>", b.month(2026, 12))


class Climate(unittest.TestCase):
    def test_daily_line_and_record(self):
        # each year is 0.01 degrees warmer than the one before, but for 5 March 1990, which holds a record. The latest day is preliminary
        text = daily_file(date(1980, 1, 1), date(2028, 3, 10), lambda d: 3.0 if d == date(1990, 3, 5) else (d.year - 1980) / 100, preliminary=1)
        r = b.air_daily(text)
        self.assertEqual((r["last"], r["first"], len(r["values"]), len(r["records"])), ("2028-03-10", "2027-03-12", 365, 365))
        self.assertEqual((r["now"], r["record_now"], r["year"]), (0.48, 0.47, 2028))
        by_day = dict(zip((date(2027, 3, 12) + timedelta(days=i) for i in range(365)), r["records"]))
        self.assertEqual((by_day[date(2028, 3, 5)], by_day[date(2028, 2, 29)]), (3.0, 0.47))

    def test_the_final_value_of_a_day_takes_the_place_of_the_preliminary_one(self):
        def run(value, preliminary, old):
            text = daily_file(date(1980, 1, 1), date(2026, 12, 14), lambda d: value if d == date(2026, 12, 14) else 1.5, preliminary)
            def get(name):
                if name != "air_daily":
                    raise OSError("not needed here")
                return text
            return b.climate_daily(get, old, lambda *_: None)
        first = run(1.7000, 1, {})
        self.assertEqual((first["daily"]["last"], first["daily"]["now"]), ("2026-12-14", 1.7))
        self.assertEqual(run(1.7050, 0, first)["daily"]["now"], 1.705)

    def test_the_year_so_far_is_the_year_before_in_january(self):
        text = daily_file(date(1980, 1, 1), date(2027, 1, 20), lambda d: 2.1 if d == date(2026, 11, 28) else 1.0 if d == date(2026, 2, 3) else 1.5)
        r = b.air_daily(text)
        self.assertEqual((r["year"], r["highest"]["day"], r["lowest"]["day"], r["days_over_2"]), (2026, "2026-11-28", "2026-02-03", 1))

    def test_decade_is_taken_from_full_years(self):
        series = {k: (k // 12 - 2000) / 10 for k in range(b.month(1990, 1), b.month(2026, 11) + 1)}
        r = b.monthly_change(series)
        self.assertAlmostEqual(r["decade"], 1.0)
        self.assertAlmostEqual(r["since"], (2.6 * 11 + 2.5) / 12)
        self.assertEqual(r["end"], "2026-11")

    def test_sea_ice_fills_the_days_without_data(self):
        lines, d = ["Year, Month, Day, Extent, Missing, Source Data", "YYYY, MM, DD, 10^6 sq km, 10^6 sq km, Source"], date(1979, 1, 1)
        while d <= date(2026, 6, 30):
            lines.append(f"{d.year}, {d.month:02d}, {d.day:02d}, {12 if d.year < 2016 else 11:.3f}, 0.000, ['file']")
            d += timedelta(days=2 if d.year < 1988 else 1)
        r = b.sea_ice("\n".join(lines))
        self.assertAlmostEqual(r["value"], 11)
        self.assertAlmostEqual(r["since"], -1)
        self.assertAlmostEqual(r["decade"], -1, places=2)
        self.assertEqual(r["end"], "2026-06-30")

    def test_carbon_dioxide_on_the_day_of_the_temperature(self):
        years = {y: 290.0 if y < 1901 else 400.0 + (y - 2000) for y in range(1850, 2026)}
        text = "# NOAA GML\nyear,month,day,smoothed,trend\n2026,12,12,  429.5,  428.51\n2026,12,13,  429.5,  428.52\n2026,12,14,  429.5,  428.53\n"
        now, rise = b.carbon(text, years, date(2026, 12, 13))
        self.assertEqual((now["value"], now["end"], rise["pathways_2020_2030"]), (428.52, "2026-12-13", [13, 18]))
        self.assertAlmostEqual(now["since"], 138.52)
        self.assertAlmostEqual(rise["value"], 428.52 - 419.5)

    def test_a_source_that_fails_keeps_its_last_good_numbers(self):
        old = {"rows": {"enso": {"name": "ENSO", "unit": "°C", "value": 1.9, "end": "2026-10", "source": "NOAA CPC"}}}
        faults = []

        def get(name):
            if name == "roni":
                return "YR MTH ANOM\n2026 9 22.07\n2026 10 22.29\n2026 11 22.09\n"      # far outside the plausible range
            raise OSError("unreachable")

        made = b.climate_daily(get, old, lambda name, error: faults.append(name))
        self.assertEqual(made["rows"]["enso"]["value"], 1.9)
        self.assertIsNone(made["daily"])
        self.assertIn("enso", faults)
        self.assertEqual(made["rows"]["ocean_ph"]["value"], 8.04)


class Enso(unittest.TestCase):
    def test_phase_goes_by_the_value_as_shown(self):
        self.assertEqual([b.phase(v) for v in (0.44, 0.45, -0.45, -0.46, -0.56)], [0, 1, 0, -1, -1])

    def test_one_event_counts_once(self):
        index = {k: 0.0 for k in range(b.month(1979, 1), b.month(2026, 12))}
        for year, top in ((1982, 2.4), (1983, 2.39), (1997, 2.3), (2015, 2.2), (2023, 1.5)):
            index[b.month(year, 12)] = top
        self.assertEqual(b.strongest(index, 1, 2026), [1982, 1997, 2015])

    def test_oni_stands_at_the_middle_of_its_seasons_and_is_not_averaged_again(self):
        index = b.oceanic("SEAS  YR   TOTAL   ANOM\n  NDJ 1982  28.66   2.12\n  DJF 1983  28.74   2.14\n")
        self.assertEqual(index, {b.month(1982, 12): 2.12, b.month(1983, 1): 2.14})
        plain = {k: 2.0 if k == b.month(2026, 10) else 0.0 for k in range(b.month(1979, 1), b.month(2026, 11))}
        s = b.step("oni", plain, b.month(2025, 5), None, {"el_nino": [], "la_nina": []}, smooth=dict)
        self.assertEqual((s["centre"], s["value"]), ("2026-10", 2.0))

    def test_globe_is_zero_on_average_in_the_base_period(self):
        human = {y: (y - 1900) / 100 for y in range(1970, 2026)}
        air = {k: (k / 12 + 1 / 24 - 1900.5) / 100 + (0.3 if k == b.month(2026, 6) else 0) for k in range(b.month(1979, 1), b.month(2026, 12))}
        globe = b.above_human(air, human)
        self.assertAlmostEqual(globe[b.month(2005, 6)], 0)
        self.assertAlmostEqual(globe[b.month(2026, 6)], 0.3)

    def test_the_globe_step_carries_no_season(self):
        # air and human-caused warming rise together, and ECMWF's offset to 1850-1900 is larger in January than in July
        offset = (0.96, 0.96, 0.95, 0.91, 0.87, 0.83, 0.80, 0.80, 0.81, 0.85, 0.89, 0.93)
        months = [(y, m) for y in range(1979, 2027) for m in range(1, 13)][:-1]

        def rise(year, m):
            return (year + (m - 0.5) / 12 - 2006) / 50

        texts = {
            "roni": "YR MTH ANOM\n" + "".join(f"{y} {m} {2 if y == 2026 else 0}\n" for y, m in months),
            "air_monthly": "date,t2m,clim_1991_2020,anom_1991_2020,offset_1850_1900,anom_1850_1900\n" + "".join(
                f"{y}-{m:02d}-01,14.0,13.0,{rise(y, m):.6f},{offset[m - 1]},{rise(y, m) + offset[m - 1]:.6f}\n" for y, m in months),
            "human_caused": "time,Multi-method mean\n" + "".join(f"{y}.5,{rise(y, 6.5) + 0.88:.6f}\n" for y in range(1970, 2026)),
        }
        globe = b.enso_story(texts.__getitem__, {}, lambda name, error: None)["steps"]["globe"]
        self.assertEqual(globe["centre"], "2026-10")
        self.assertTrue(all(abs(v) < 0.001 for v in globe["trace"][:b.BACK + 1]), globe["trace"])
        self.assertLess(globe["standard_deviation"], 0.001)

    def test_a_step_stands_beside_the_events_at_the_same_months(self):
        wind = {k: 0.0 for k in range(b.month(1979, 1), b.month(2026, 12))}
        for year, v in ((1982, -6.0), (1997, -8.0), (2015, -4.0), (2026, -7.0)):
            for m in (9, 10, 11):
                wind[b.month(year, m)] = v
        event = {"sign": 1, "year": 2026, "compared_with": [1982, 1997, 2015]}
        s = b.step("trade_winds", wind, b.month(2025, 5), event, {"el_nino": [1982, 1997, 2015], "la_nina": [1988, 2007, 2010]})
        self.assertEqual((s["centre"], s["value"], s["same_months"], s["peak"]), ("2026-10", -7.0, [-7.0, -6.0, -8.0, -4.0], [-7.0, -6.0, -8.0, -4.0]))
        self.assertEqual((s["trace"][17], s["trace"][18], s["events_low"][17], s["events_high"][17]), (-7.0, None, -8.0, -4.0))
        stopped = {k: v for k, v in wind.items() if k < b.month(2026, 5)}
        self.assertRaises(ValueError, b.step, "trade_winds", stopped, b.month(2025, 5), event, {"el_nino": [], "la_nina": []})


class Files(unittest.TestCase):
    """The data files hold all that the cards read."""
    def test_climate_daily(self):
        d = json.loads((HOME / "data" / "climate-daily.json").read_text(encoding="utf-8"))
        self.assertEqual(list(d["rows"]), list(b.ROWS))
        self.assertEqual((len(d["daily"]["values"]), len(d["daily"]["records"])), (365, 365))
        for key in ("last", "now", "record_now", "year", "days_over_2", "highest", "lowest", "first"):
            self.assertIn(key, d["daily"])

    def test_enso_story(self):
        d = json.loads((HOME / "data" / "enso-story.json").read_text(encoding="utf-8"))
        self.assertEqual(list(d["steps"]), [k for k in b.STEPS if k in d["steps"]])      # a new step joins the file at the next run
        self.assertGreaterEqual(len(d["steps"]), 6)
        self.assertTrue(all(len(s[k]) == b.MONTHS for s in d["steps"].values() for k in ("trace", "events_low", "events_high")))
        self.assertTrue(d["latest"] and d["first"] and d["strongest"])


if __name__ == "__main__":
    unittest.main()
