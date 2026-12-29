"""Draw the views of ENSO Story that the cards offer to share, as pictures.

Each new data file gets a folder of its own in views/, named after the time at which the file was made. The folder
stays when newer data arrive, so that a picture or an address that somebody has posted goes on showing the same view.
The name of the folder goes into the data file last. Until then the cards show no share icon.

    python scripts/draw_views.py                  draw the views of the present data, if they are missing
    python scripts/draw_views.py --again          draw them anew, after a change of the design

Needs Node 18 or later, Google Chrome, the font Inter, and the packages playwright and pillow.

(c) 2026 Alaa Al Khourdajie, MIT licence. The data belong to their providers: see CREDITS.md.
"""
import argparse
import io
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

HOME = Path(__file__).resolve().parent.parent
DATA, VIEWS = HOME / "data" / "enso-story.json", HOME / "views"
# the name of each picture, as in the addresses on the cards, and the figure of the preview that it shows
FIGURES = {
    "medium": "ENSO Story, iPhone 16, medium",
    "large": "ENSO Story, iPhone 16, large",
    "extra-large": "ENSO Story, iPhone 16, extraLargePortrait",
    "ipad": "ENSO Story, iPad Air, extraLarge",
    "large-events": "ENSO Story, iPhone 16, large, events",
    "extra-large-events": "ENSO Story, iPhone 16, extraLargePortrait, events",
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


def draw(folder, months):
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
            for name, title in FIGURES.items():
                picture = Image.open(io.BytesIO(page.locator(f'figure[data-title="{title}"] > .s').screenshot()))
                picture.convert("RGB").quantize(128, dither=Image.Dither.NONE).save(folder / f"{name}.png", optimize=True)
            browser.close()


def main():
    ask = argparse.ArgumentParser(description="Draw the views of ENSO Story to share.")
    ask.add_argument("--again", action="store_true", help="draw them also if they are there")
    again = ask.parse_args().again
    text = DATA.read_text(encoding="utf-8")
    data = json.loads(text)
    name = folder_of(data["made"])
    if data.get("views") == name and not again:
        return print("The views are there")
    draw(VIEWS / name, season(data["latest"]["centre"]))
    if data.get("views") != name:
        text = re.sub(r'\n "views": "[^"]*",', "", text)
        text = re.sub(r'(\n "made": "[^"]*",)', rf'\1\n "views": "{name}",', text, count=1)
        DATA.write_text(text, encoding="utf-8", newline="\n")
    print(f"{len(FIGURES)} views in views/{name}")


if __name__ == "__main__":
    main()
