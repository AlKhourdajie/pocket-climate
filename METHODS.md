# Methods

[build_data.py](scripts/build_data.py) works out every number on the cards from the files of the data providers. This page describes each number, the choices behind them, and their limits. [CREDITS.md](CREDITS.md) gives the references.

## Conventions

- Temperature changes are in °C. They refer to 1850–1900 where the record allows it. A shorter record shows its first year in brackets on the card.
- **Decade** is the mean of the last ten full calendar years less the mean of the ten years before. Weather and most of ENSO average out over ten years.
- Air, sea surface and sea ice are means of 12 months, which removes the seasons.
- Every value of ENSO Story is a mean of three months, as in NOAA's official index.
- If a source cannot be read, or gives a value outside its plausible range, the last good number stays on the card with its own date.

## Climate Daily

| Quantity | Calculation | Source |
|---|---|---|
| Headline and line | Daily global mean 2 m temperature above 1850–1900 | ERA5, Climate Pulse |
| Grey area | Highest value of all earlier years since 1940 on the same date | ERA5, Climate Pulse |
| Air, 12 months | Mean of the latest 12 months above 1850–1900 | ERA5, Climate Pulse |
| Human-caused warming | Mean of the assessed attribution methods for the latest year, with its likely range | IGCC |
| ENSO | Mean of the latest three months of the relative Niño 3.4 index | NOAA CPC |
| Sea surface | Mean of the latest 12 months for 60°S–60°N, less the mean of 1980–1989 | ERA5, Climate Pulse |
| Ocean heat | Heat content of the full depth, change since 1971 | IGCC |
| Sea level | Global mean, change since 1901 | IGCC |
| Ocean pH | Global mean surface pH, change since 1985. The decade follows from the trend of −0.0017 a year | Copernicus Marine Service |
| Sea ice | Extent as a mean of the latest 365 days, less the mean of 1980–1989 | NSIDC Sea Ice Index |
| Glacier loss | Mass lost since 1975 in mm of sea level | WGMS and C3S |
| Ice sheet loss | Mass lost by Greenland and Antarctica since 1979 in mm of sea level | IMBIE |
| CO₂ | Global daily trend with the season removed, less the mean of 1850–1900 | NOAA GML, IGCC |
| Methane | Global annual mean, less the mean of 1850–1900 | IGCC |

**Daily temperature.** ECMWF publishes each day's difference from 1991–2020 and an estimated offset between 1991–2020 and 1850–1900. The card shows their sum, as given in ECMWF's file. The latest day is about two days old. Its value is preliminary, because ECMWF takes the last two hours of the day from short-term forecasts, and it changes slightly a day later. 29 February is compared with 28 February. "Days over 2°" counts the days of the calendar year at 2 °C or more.

**The lines at 1.5 and 2 °C** mark the temperature limits of the Paris Agreement. These limits refer to long-term averages. IPCC AR6 uses means of 20 years. The lines help to place a single day or year, which also carries natural variability.

**Sea ice** days without data are filled in a straight line. They include every second day before mid-1987 and six weeks at the turn of 1988.

**CO₂ since 2020** is the daily global trend of the latest day less the level at the start of 2020, taken as the mean of the annual values of 2019 and 2020. NOAA's daily series rests on four observatories and its annual mean on a wider network. The two differ by up to 0.4 ppm, so the rise is shown without decimals.

**The C1 pathways** are three illustrative mitigation pathways of IPCC AR6 that limit warming to 1.5 °C with no or limited overshoot: low demand (LD), renewables (Ren) and shifting pathways (SP). The Met Office gives their mean CO₂ growth in the 2020s as 1.33, 1.75 and 1.79 ppm a year. Ten years at these rates add up to 13–18 ppm. This total is worked out here and does not appear in the AR6 report.

## ENSO Story

| Step | Quantity | Base period | Source |
|---|---|---|---|
| Trade winds | Wind at 850 hPa, 5°N–5°S, 175°W–140°W. A negative value means weaker trade winds | 1981–2010 | NOAA CPC |
| Warm water | Temperature of the upper 300 m along the equator, 130°E–80°W | 1981–2010 | NOAA CPC |
| Niño 3.4 | Sea surface in the central Pacific less that of the whole tropics, rescaled: the relative index (RONI) on ERSSTv6 | 1991–2020 | NOAA CPC |
| Rain clouds | Outgoing longwave radiation, 170°E–140°W. Tall clouds lower it | 1991–2020 | NOAA CPC |
| Pressure | Standardised Southern Oscillation Index, Tahiti less Darwin | 1981–2010 | NOAA CPC |
| Globe | Air temperature less human-caused warming | 1991–2020 | ERA5 and IGCC |

**Base periods.** NOAA gives the base period of the rain clouds, the warm water and the relative index. Those of the trade winds and the pressure were worked out from NOAA's files, whose anomalies average to zero over 1981–2010.

**The relative index.** The tropical ocean warms along with the rest of the globe. A plain Niño 3.4 anomaly adds this background warming to the signal of El Niño, and the share grows with time. Wind and rain respond to the contrast with the rest of the tropics. NOAA has used the relative index as its official measure since February 2026.

**Phase and class.** El Niño starts at +0.5 °C and La Niña at −0.5 °C. The classes are weak from 0.5, moderate from 1, strong from 1.5 and very strong from 2 °C. Phase and class follow the value as shown, with one decimal.

**The grey range** spans the three strongest earlier events of the same kind since 1979, at the same months of their own year. An event runs from June to May and carries the year in which it began. Its rank is its highest three-month mean of the relative index. During an El Niño the range shows El Niños, and during a La Niña it shows La Niñas.

**The outlook** is NOAA's official outlook of the relative index. The dots are its median and the band its 5–95% range.

**The dots at the left** are filled when a step is at least one standard deviation of 1991–2020 away from normal. Niño 3.4 counts from 0.5 °C.

**Globe.** The air temperature is ERA5's difference from the mean of 1991–2020 for the same calendar month, which takes the seasons out. ECMWF's offset to 1850–1900 is not used for this step. It changes with the season, from 0.96 °C in January to 0.80 °C in July, while human-caused warming is given for whole years. The human-caused warming of each month is interpolated between annual values and continues from the last year at the pace of the last ten. The mean of 1991–2020 is set to zero. Measuring from a single earlier year would add the state of ENSO in that year.

**The equator** shows the winds of three boxes (135°E–180°, 175°W–140°W, 135°W–120°W) and the relative sea surface of the regions Niño 4, 3.4, 3 and 1+2. The regions come from NOAA's OISST v2.1 and the index from ERSSTv6, so their values for Niño 3.4 can differ slightly.

## What was left out

- **Values of one and ten years ago.** Single points carry the weather and the ENSO state of their time. Means over ten years serve the comparison.
- **The hottest day on land and marine heatwave days.** Both swing strongly from year to year.
- **Radiative forcing.** It moves closely with the greenhouse gases that the table already shows.
- **The plain Niño 3.4 anomaly**, for the reason given above.

## Limits

- Ten-year means keep some natural variability. In December 2026 the decade column gave +0.38 °C for air temperature and +0.26 °C for human-caused warming.
- ERA5 starts in 1940. Its change since 1850–1900 rests on an offset from other datasets.
- Human-caused warming has a likely range of 1.1–1.7 °C for 2025.
- The globe step holds every influence apart from human-caused warming. ENSO is the largest from year to year. Volcanic eruptions also count, such as El Chichón in 1982.
- The reanalysis behind NOAA's wind index changed on 18 March 2026. The wind agrees with pressure, rain clouds and sea surface across that date. A small step in the series remains possible.
- Annual indicators are published in the course of the following year. The card gives the year of each value.

## Once a year

1. After the new edition of the Indicators of Global Climate Change, usually in June, check that the script still reads its files. Add the likely range of human-caused warming to `HUMAN_RANGE`, and update the reference on the cards and in CREDITS.md.
2. Update `FIXED` in the script.
   - Ocean pH: latest annual value, change since 1985, and ten times the published trend.
   - Glaciers: the cumulative mass change since 1975 from the data file of the [C3S indicator](https://climate.copernicus.eu/climate-indicators/glaciers), with 362.5 Gt for 1 mm of sea level. The decade is the mean of the cumulative loss over the last ten years less that of the ten before.
   - Ice sheets: the combined loss since 1979 from IMBIE. The decade is worked out in the same way from the annual series of the [C3S indicator](https://climate.copernicus.eu/climate-indicators/ice-sheets).
3. Run the tests, then run the script with `--dry-run` and compare the table that it prints with the sites of the providers.
