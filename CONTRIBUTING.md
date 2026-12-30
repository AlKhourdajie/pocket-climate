# Contributing

Corrections and ideas are welcome as [issues](https://github.com/AlKhourdajie/pocket-climate/issues) or pull requests.

## Where things are

| Path | Content |
|---|---|
| `scripts/build_data.py` | Reads the sources, works out every number, writes the files in `data/` |
| `scripts/draw_views.py` | Draws the pictures to share |
| `views/` | These pictures for ENSO Story, one folder for each data file. The GitHub Action writes them, and older folders stay. Those of Climate Daily stand on the branch `daily-views`, which holds the latest 60 folders |
| `share/` | The page that hands a picture to the share sheet of the phone, for GitHub Pages |
| `data/` | The two files that the cards read. The GitHub Action writes them |
| `scriptable/` | One script for each card |
| `claude/` | Code and description of each card for the Claude app |
| `tests/` | Tests of the script and the files, and a preview of the Scriptable edition |
| `pictures/` | Pictures of the cards |

## Before a change goes in

```
python -m unittest discover -s tests
python scripts/build_data.py --dry-run
node tests/preview_scriptable.mjs
```

The first command tests the calculations and the files. The second reads the sources and prints every number, to compare with the sites of the providers. The third draws the Scriptable edition in every size and writes `tests/preview.html`. Python 3.10 or later and Node 18 or later are enough. Neither needs a package.

A change of a card gets a new version number: `VERSION` in both editions, the two tables under Versions in README.md, and CHANGELOG.md. The tests compare them.

After a change of the design of ENSO Story, `python scripts/draw_views.py --again` draws the pictures to share anew. With `--daily` it does so for Climate Daily and sends them to the branch `daily-views`. It needs Google Chrome, the font Inter, and the packages `playwright` and `pillow`.

## Rules

- Every number has a source in CREDITS.md and a description in METHODS.md. A change of a number changes both where needed.
- The words on both editions stay the same. The lines marked SHARED stay the same in both Scriptable scripts.
- Comparisons average over years or months. Single points of earlier years are left out, as METHODS.md explains.
- Texts are in British English, short and plain.
- Each change to the cards gets a line in CHANGELOG.md, under its date.

## The daily run

The workflow `Data` runs several times a day and can be started by hand under **Actions**, **Data**, **Run workflow**. A yellow warning in its log names a source that could not be read. The run fails when a headline is missing or has grown old. GitHub then writes to the owner. GitHub pauses scheduled runs in a public repository after 60 days without activity. They can be switched on again under **Actions**.
