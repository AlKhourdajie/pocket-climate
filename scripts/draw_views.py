"""Draw the views that the cards offer to share, as pictures.

Each new data file gets a folder of its own, named after the time at which the file was made. The name goes into the
data file last. Until then the cards show no share icon.

ENSO Story changes once a month. Its folders stand in views/ and stay, so that an address that somebody has posted goes
on showing the same view. Climate Daily changes once or twice a day. Its folders stand on the branch daily-views, which
is written anew each time and holds the latest 60, about a month, so that the repository stays small.

    python scripts/draw_views.py                  draw the views of the present data, if they are missing
    python scripts/draw_views.py --again          draw them anew, after a change of the design
    python scripts/draw_views.py --daily          the same for Climate Daily, and send them to the branch daily-views

Needs Node 18 or later, Google Chrome, the font Inter, and the packages playwright and pillow.

(c) 2026 Alaa Al Khourdajie, MIT licence. The data belong to their providers: see CREDITS.md.
"""
import argparse
import io
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

HOME = Path(__file__).resolve().parent.parent
VIEWS, BRANCH, KEEP = HOME / "views", "daily-views", 60
# the name of each picture, as in the addresses on the cards, and the figure of the preview that it shows
FIGURES = {
    "medium": "ENSO Story, iPhone 16, medium",
    "large": "ENSO Story, iPhone 16, large",
    "extra-large": "ENSO Story, iPhone 16, extraLargePortrait",
    "ipad": "ENSO Story, iPad Air, extraLarge",
    "large-events": "ENSO Story, iPhone 16, large, events",
    "extra-large-events": "ENSO Story, iPhone 16, extraLargePortrait, events",
}
DAILY = {
    "medium": "Climate Daily, iPhone 16, medium",
    "large": "Climate Daily, iPhone 16, large",
    "extra-large": "Climate Daily, iPhone 16, extraLargePortrait",
    "ipad": "Climate Daily, iPad Air, extraLarge",
}
CREDIT = "© Alaa Al Khourdajie. Data: NOAA, ECMWF, IGCC"
# a picture has square corners and no buttons
STYLE = "body{margin:0}figure>.s{border-radius:0!important}.tool{visibility:hidden}figcaption,ul{display:none}"


def folder_of(made):
    """2026-12-16T08:22Z becomes 2026-12-16-0822."""
    return made.rstrip("Z").replace("T", "-").replace(":", "")


def season(centre):
    """2026-10 becomes Sep–Nov 2026, with the year of the last month, as on the cards."""
    k, names = int(centre[:4]) * 12 + int(centre[5:]) - 1, "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    return f"{names[(k - 1) % 12]}–{names[(k + 1) % 12]} {(k + 1) // 12}"


def draw(folder, figures, months):
    from PIL import Image
    from playwright.sync_api import sync_playwright

    with tempfile.TemporaryDirectory() as place:
        page_file = Path(place) / "preview.html"
        subprocess.run(["node", HOME / "tests" / "preview_scriptable.mjs", HOME / "data", page_file], check=True)
        folder.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=shutil.which("google-chrome"))
            page = browser.new_page(device_scale_factor=3, viewport={"width": 1600, "height": 1200})
            page.goto(page_file.as_uri())
            page.add_style_tag(content=STYLE)
            # the line that asks to share gives its place to the credit, and the tabs above a table to the title
            page.evaluate("""([words, months]) => { document.querySelectorAll(".t").forEach(t => {
                if (t.textContent === "Share this view") { t.textContent = words; t.style.color = "#8798A1"; t.style.fontSize = "11px"; } });
                document.querySelectorAll('figure[data-title$=", events"] > .s > .s > .s:first-child').forEach(tabs => {
                    tabs.style.justifyContent = "flex-start"; tabs.style.alignItems = "baseline";
                    tabs.innerHTML = `<span class="t one" style="font-size:17px;font-weight:600;color:#F5F1E8">ENSO Story</span><span style="flex:0 0 8px"></span><span class="t one" style="font-size:13px;color:#B1BEC5">${months}</span>`; }); }""", [CREDIT, months])
            page.evaluate("document.fonts.ready")
            for name, title in figures.items():
                picture = Image.open(io.BytesIO(page.locator(f'figure[data-title="{title}"] > .s').screenshot()))
                picture.convert("RGB").quantize(128, dither=Image.Dither.NONE).save(folder / f"{name}.png", optimize=True)
            browser.close()


def send(folder, name):
    """Add a folder of Climate Daily to its branch and drop the oldest. The branch holds one commit without a past."""
    with tempfile.TemporaryDirectory() as place:
        env = {**os.environ, "GIT_INDEX_FILE": str(Path(place) / "index")}

        def git(*words, **more):
            return subprocess.run(["git", *words], cwd=HOME, env=env, check=True, capture_output=True, text=True, encoding="utf-8", **more).stdout

        there = git("ls-remote", "origin", f"refs/heads/{BRANCH}").strip()
        if there:
            git("fetch", "--depth=1", "origin", f"refs/heads/{BRANCH}")
            git("read-tree", "FETCH_HEAD")
        for picture in sorted(folder.glob("*.png")):
            blob = git("hash-object", "-w", str(picture)).strip()
            git("update-index", "--add", "--cacheinfo", f"100644,{blob},climate-daily/{name}/{picture.name}")
        files = [f for f in git("ls-files").splitlines() if f.startswith("climate-daily/")]
        for old in sorted({f.split("/")[1] for f in files})[:-KEEP]:
            git("update-index", "--force-remove", *[f for f in files if f.startswith(f"climate-daily/{old}/")])
        blob = git("hash-object", "-w", "--stdin", input="# Views of Climate Daily\n\nThe pictures that the card offers to share. scripts/draw_views.py on the branch main writes this branch anew each time and keeps the latest 60 folders.\n").strip()
        git("update-index", "--add", "--cacheinfo", f"100644,{blob},README.md")
        commit = git("commit-tree", git("write-tree").strip(), "-m", f"Views of {name}").strip()
        # only over the state that was read, so that nothing is lost if two runs meet
        git("push", f"--force-with-lease=refs/heads/{BRANCH}:{there.split()[0] if there else ''}", "origin", f"{commit}:refs/heads/{BRANCH}")


def main():
    ask = argparse.ArgumentParser(description="Draw the views to share.")
    ask.add_argument("--again", action="store_true", help="draw them also if they are there")
    ask.add_argument("--daily", action="store_true", help="those of Climate Daily, and send them to their branch")
    options = ask.parse_args()
    DATA, figures = HOME / "data" / ("climate-daily.json" if options.daily else "enso-story.json"), DAILY if options.daily else FIGURES
    text = DATA.read_text(encoding="utf-8")
    data = json.loads(text)
    name = folder_of(data["made"])
    if data.get("views") == name and not options.again:
        return print("The views are there")
    if options.daily:
        with tempfile.TemporaryDirectory() as place:
            draw(Path(place) / name, figures, "")
            send(Path(place) / name, name)
    else:
        draw(VIEWS / name, figures, season(data["latest"]["centre"]))
    if data.get("views") != name:
        text = re.sub(r'\n "views": "[^"]*",', "", text)
        text = re.sub(r'(\n "made": "[^"]*",)', rf'\1\n "views": "{name}",', text, count=1)
        DATA.write_text(text, encoding="utf-8", newline="\n")
    print(f"{len(figures)} views in " + (f"climate-daily/{name} on {BRANCH}" if options.daily else f"views/{name}"))


if __name__ == "__main__":
    main()
