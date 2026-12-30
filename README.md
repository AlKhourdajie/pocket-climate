# Pocket Climate

[![Data](https://github.com/AlKhourdajie/pocket-climate/actions/workflows/data.yml/badge.svg)](https://github.com/AlKhourdajie/pocket-climate/actions/workflows/data.yml)
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25289487.svg)](https://doi.org/10.5281/zenodo.25289487)

Two free cards on the state of the climate, for the Home Screen of the iPhone and iPad.

- **Climate Daily** shows how far each part of the climate system has moved: heat, water, ice and gases.
- **ENSO Story** follows El Niño and La Niña step by step, from the trade winds to the global temperature.

Both update every day from the data of ECMWF and the Copernicus Climate Change Service, NOAA, NSIDC, the Indicators of Global Climate Change and other providers. [CREDITS.md](CREDITS.md) names every source and [METHODS.md](METHODS.md) describes every number.

<p align="center">
  <img src="pictures/climate-daily-extra-large.png" width="338" alt="Climate Daily in the extra large size, 27 December 2026: global air temperature 2.05 °C above 1850–1900, a record for the date, with the last 12 months as a line and a table of heat, water, ice and gases">
  &nbsp;
  <img src="pictures/enso-story-extra-large.png" width="338" alt="ENSO Story in the extra large size, September to November 2026: a very strong El Niño at plus 2.2 °C, with the wind and sea surface along the equator and six steps from the trade winds to the globe">
</p>

## Get the cards

The menus of iOS call such a card a widget, so the steps below use that word where the phone does.

There are two editions with the same design and the same numbers.

| | Scriptable edition | Claude edition |
|---|---|---|
| Cost | Free | Part of the paid plans Pro, Max and Ultra, in beta |
| Needs | iOS or iPadOS 17 and the free app [Scriptable](https://apps.apple.com/app/scriptable/id1405459188), version 1.8.3 or later | iOS or iPadOS 26.4 and the newest [Claude app](https://claude.com/download) |
| Set-up | Copy and paste a script | Paste a prompt |

### Scriptable edition

1. Install [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) from the App Store.
2. Open [Climate Daily.js](scriptable/Climate%20Daily.js) or [ENSO Story.js](scriptable/ENSO%20Story.js) here on GitHub. On an iPhone tap the three dots just above the code, then **Copy**. On an iPad tap the button **Copy raw file**.
3. In Scriptable tap **+**, paste the script, and name it Climate Daily or ENSO Story.
4. Touch and hold the Home Screen, tap **Edit**, then **Add Widget**, and choose Scriptable. Swipe to the size that you want and tap **Add Widget**.
5. Touch and hold the new card, tap **Edit Widget**, and choose the script.

Run the script in the app to preview each size first.

### Claude edition

A card made with Claude belongs to one account and [cannot be shared](https://support.claude.com/en/articles/18999074-make-your-own-home-screen-widgets-with-claude-for-ios), so each person makes their own with a prompt.

1. Open a new chat in the Claude app and paste one of the two prompts below.
2. Open the finished card from the chat and tap **Allow**. It reads one file from raw.githubusercontent.com.
3. Touch and hold the Home Screen, tap **Edit**, then **Add Widget**, and choose Claude. Swipe to **Widgets** in the size that you want and tap **Add Widget**.
4. Tap **Choose**, then the name of the card.

<details>
<summary><b>Prompt for Climate Daily</b></summary>

```text
Make me an iPhone Home Screen widget from the open repository github.com/AlKhourdajie/pocket-climate (design and code © Alaa Al Khourdajie, MIT licence).

The widget is Climate Daily. It shows the latest daily global air temperature above 1850–1900, the last 12 months against the record of all earlier years, and a table of heat, water, ice and gases with their change over the last decade and since 1850–1900. Behind the i it explains how to read it, what each quantity means and how each number is made.

Download these two files into the folder of the widget and use them as they are:
https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/claude/climate-daily/widget.js
https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/claude/climate-daily/widget.json

The widget reads one file, which is updated daily:
https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/data/climate-daily.json

Keep the design, the words, every size, the Lock Screen, the tabs behind the i and the credits at the foot. Change a line only where your checks call it broken, and tell me which line.
```

</details>

<details>
<summary><b>Prompt for ENSO Story</b></summary>

```text
Make me an iPhone Home Screen widget from the open repository github.com/AlKhourdajie/pocket-climate (design and code © Alaa Al Khourdajie, MIT licence).

The widget is ENSO Story. It follows El Niño and La Niña step by step: trade winds, warm water below, sea surface, rain clouds, pressure and the global temperature, on one time axis, beside the three strongest earlier events and NOAA's outlook. Behind the i it explains how to read it, what each step means, how each number is made, and how the numbers compare with those events.

Download these two files into the folder of the widget and use them as they are:
https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/claude/enso-story/widget.js
https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/claude/enso-story/widget.json

The widget reads one file, which is updated daily:
https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/data/enso-story.json

Keep the design, the words, every size, the Lock Screen, the tabs behind the i and the credits at the foot. Change a line only where your checks call it broken, and tell me which line.
```

</details>

### Sizes

| Size | Climate Daily | ENSO Story | Needs |
|---|---|---|---|
| Small | Headline and the last 12 months | Headline, class and outlook | |
| Medium | The same, with the range of the year, human-caused warming, ENSO and CO₂ | The same, with the latest value of each step | |
| Large | Headline, chart and seven quantities. The i opens the explanations, and the share button a picture | Headline and five steps. The i opens the explanations, and the share button a picture | |
| Extra large | The whole table of 14 quantities | The equator and all six steps | iOS 27, or iPadOS 27 with the Scriptable edition |
| Extra large on an iPad, landscape | Scriptable edition | Both editions | |
| Lock Screen | Rectangle, circle and top line | Rectangle, circle and top line | |

For the Lock Screen, touch and hold it, tap **Customise**, choose the Lock Screen and tap the row under the clock. Add a widget from Scriptable or from Claude, then tap it to choose the script or the card.

<p align="center">
  <img src="pictures/climate-daily-small.png" width="158" alt="Climate Daily, small">
  <img src="pictures/climate-daily-medium.png" width="338" alt="Climate Daily, medium">
  <br>
  <img src="pictures/enso-story-small.png" width="158" alt="ENSO Story, small">
  <img src="pictures/enso-story-medium.png" width="338" alt="ENSO Story, medium">
  <br>
  <img src="pictures/climate-daily-large.png" width="338" alt="Climate Daily, large">
  <img src="pictures/enso-story-large.png" width="338" alt="ENSO Story, large">
</p>

The pictures are drawn from the code with the data of 29 December 2026.

## How to read them

The i in the large and extra large sizes opens the explanations on the card itself: how to read it, what each quantity means, and how each number is made. ENSO Story adds a table of the strongest events.

<p align="center">
  <img src="pictures/climate-daily-meaning.png" width="338" alt="Climate Daily, the side Meaning: what each quantity is">
  <img src="pictures/enso-story-events.png" width="338" alt="ENSO Story, the side Events: the steps of 2026 beside those of 1982, 1997 and 2015">
</p>

Two choices matter for the reading.

- **Comparisons average out noise.** The column Decade gives the mean of the last ten full years less the mean of the ten years before. Every value of ENSO Story is a three-month mean, as in NOAA's official index.
- **ENSO is measured against the rest of the tropics.** Both cards use RONI, NOAA's Relative Oceanic Niño Index. It takes the mean of the whole tropics away from the anomaly of the Niño 3.4 region, which removes the background warming of the tropical ocean. ENSO Story shows the plain index of the region, ONI, beside it under the name Niño 3.4. [METHODS.md](METHODS.md) explains the difference.

## Share a card

The share button opens a picture of the view on the card, in the browser. There the share button of the phone sends it to any app, such as WhatsApp, Mail, LinkedIn or Bluesky, or saves it to Photos. The medium, large and extra large sizes have the button, and the table of the strongest events in ENSO Story has the line **Share this view**. Each picture carries its date and its credits.

Share the picture itself where you can. An address of ENSO Story keeps showing the same data after the card has moved on, and one of Climate Daily does so for about a month. The pictures are in [views](views) and on the branch [daily-views](https://github.com/AlKhourdajie/pocket-climate/tree/daily-views).

## Versions

| Card | Latest version | Date |
|---|---|---|
| Climate Daily | **1.4** | 30 December 2026 |
| ENSO Story | **1.4** | 30 December 2026 |

To check yours, tap the i on the large or extra large size, then **Methods**. The last row gives the version. The preview in the Scriptable app names it too. A card without that row is older than 1.3.

The numbers update by themselves. A new design needs the new code: copy the script again in the Scriptable edition, or paste the prompt again in the Claude edition.

| Version | Date | Climate Daily | ENSO Story |
|---|---|---|---|
| 1.4 | 30 December 2026 | The side Read says why the daily record starts in 1940 | RONI and Niño 3.4 have a graph each in the extra large size, on one scale |
| 1.3 | 30 December 2026 | More room for the graphs, version number under Methods | Niño 3.4 as a thin line beside RONI in the extra large size, more room for the graphs, version number under Methods |
| 1.2 | 29 December 2026 | ENSO index named RONI, share button, headline of the medium size keeps to its column | Index named RONI, Niño 3.4 (ONI) beside it, share button |
| 1.1 | 17 December 2026 | Time of the reading after a refresh, ocean pH for 2025, dates in the UK style | Time of the reading after a refresh, dates in the UK style |
| 1.0 | 16 December 2026 | First release | First release |

[CHANGELOG.md](CHANGELOG.md) has the details.

## How it works

A [GitHub Action](.github/workflows/data.yml) runs [build_data.py](scripts/build_data.py) several times a day. The script reads the files of the providers, works out every number, checks it against a plausible range, and saves two small files. The cards read these files.

| File | Content |
|---|---|
| [data/climate-daily.json](data/climate-daily.json) | The last 365 days with the record for each date, and 14 quantities with their change |
| [data/enso-story.json](data/enso-story.json) | Six steps over 28 months, the strongest events, NOAA's outlook and the equator |

When the data change, [draw_views.py](scripts/draw_views.py) draws the pictures to share.

You are welcome to use these files. Please cite the original providers, as listed in [CREDITS.md](CREDITS.md).

## Credits

The data come from ECMWF and the Copernicus Climate Change Service, NOAA's Climate Prediction Center and Global Monitoring Laboratory, NSIDC, the Indicators of Global Climate Change (Forster et al. 2026), the Copernicus Marine Service, the World Glacier Monitoring Service and IMBIE (Otosaka et al. 2026). The CO₂ benchmark uses the illustrative mitigation pathways of IPCC AR6 with the growth rates published by the Met Office. Full references, licences and links are in [CREDITS.md](CREDITS.md).

The idea of a compact daily view of the climate builds on the [Climate Dashboard](https://github.com/hausfath/climate-dashboard) by Zeke Hausfather. The code was written with Claude by Anthropic. Scriptable is an app by Simon B. Støvring.

## Licence and citation

Design, code and texts © 2026 Alaa Al Khourdajie, under the [MIT licence](LICENSE). The data stay under the terms of their providers. To cite this repository, use **Cite this repository** at the side of the GitHub page, [CITATION.cff](CITATION.cff) or the DOI [10.5281/zenodo.25289487](https://doi.org/10.5281/zenodo.25289487), which stands for all versions.

This is a personal project. Views and errors are the author's own. Corrections and ideas are welcome as [issues](https://github.com/AlKhourdajie/pocket-climate/issues).
