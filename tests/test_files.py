"""Tests that the files of the repository agree with each other."""
import re
import unittest
from pathlib import Path
from urllib.parse import unquote

HOME = Path(__file__).resolve().parent.parent


def text(path):
    return (HOME / path).read_text(encoding="utf-8")


class Files(unittest.TestCase):
    def test_both_scriptable_scripts_share_the_same_lines(self):
        shared = [re.search(r"// SHARED: .*?// END OF THE SHARED LINES", text(f"scriptable/{name}.js"), re.S)[0] for name in ("Climate Daily", "ENSO Story")]
        self.assertEqual(*shared)

    def test_every_file_names_the_same_repository(self):
        addresses = set()
        for path in ("README.md", "CREDITS.md", "CONTRIBUTING.md", "CITATION.cff", "scripts/build_data.py", "scriptable/Climate Daily.js", "scriptable/ENSO Story.js",
                     "claude/climate-daily/widget.js", "claude/enso-story/widget.js"):
            found = re.findall(r"(?:github\.com|raw\.githubusercontent\.com)/([\w-]+/pocket-climate)\b", text(path))
            self.assertTrue(found, path)
            addresses.update(found)
        self.assertEqual(len(addresses), 1, addresses)

    def test_links_between_the_pages_lead_somewhere(self):
        for page in HOME.glob("*.md"):
            for link in re.findall(r"\]\(([^)#\s]+)\)|src=\"([^\"]+)\"", page.read_text(encoding="utf-8")):
                target = unquote(link[0] or link[1])
                if not target.startswith(("http", "mailto")):
                    self.assertTrue((HOME / target).exists(), f"{page.name}: {target}")

    def test_the_words_of_both_editions_agree(self):
        for script, card in (("Climate Daily", "climate-daily"), ("ENSO Story", "enso-story")):
            pairs = [set(re.findall(r'\[\s*"([^"]+)",\s*"([^"]{25,})"', text(path))) for path in (f"scriptable/{script}.js", f"claude/{card}/widget.js")]
            self.assertGreater(len(pairs[0]), 8)
            self.assertEqual(pairs[0] ^ pairs[1], set())

    def test_the_version_of_each_card_is_the_same_everywhere(self):
        for script, card in (("Climate Daily", "climate-daily"), ("ENSO Story", "enso-story")):
            row = re.search(rf"^\| {script} \| \*\*([\d.]+)\*\* \| ([^|]+) \|$", text("README.md"), re.M)
            for path in (f"scriptable/{script}.js", f"claude/{card}/widget.js"):
                self.assertEqual(re.search(r'const VERSION = "([^"]+)"', text(path))[1], f"{row[1]}, {row[2]}", path)
            self.assertIn(f"\n| {row[1]} | {row[2]} | ", text("README.md"))
            self.assertRegex(text("CHANGELOG.md"), rf"\n## Version {re.escape(row[1])}(?: of {script})?, {row[2]}\n")

    def test_every_view_to_share_has_its_picture(self):
        folder = re.search(r'"views": "([^"]+)"', text("data/enso-story.json"))
        drawn = set(re.findall(r'^    "([\w-]+)": "ENSO Story, ', text("scripts/draw_views.py"), re.M))
        for path in ("scriptable/ENSO Story.js", "claude/enso-story/widget.js"):
            offered = set(re.findall(r'"(medium|ipad|(?:extra-)?large(?:-events)?)"', text(path)))
            self.assertEqual(offered, drawn, path)
        daily = set(re.findall(r'^    "([\w-]+)": "Climate Daily, ', text("scripts/draw_views.py"), re.M))
        for path in ("scriptable/Climate Daily.js", "claude/climate-daily/widget.js"):
            offered = set(re.findall(r'"(medium|ipad|(?:extra-)?large)"', text(path)))
            self.assertLessEqual({"medium", "large", "extra-large"}, offered, path)
            self.assertLessEqual(offered, daily, path)
        if folder:                                     # new data have no pictures until draw_views.py has run
            self.assertEqual({p.stem for p in (HOME / "views" / folder[1]).glob("*.png")}, drawn)


if __name__ == "__main__":
    unittest.main()
