"""Optional font refresh. Supply the two original Google Fonts variable TTFs."""
import json
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = Path(__file__).resolve().parent
ROOT = FONTS.parents[1]


def write_font(source, name, text, weight=None):
    font = TTFont(source, recalcTimestamp=False)
    options = subset.Options()
    options.hinting = False
    options.layout_features = []
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    selected = subset.Subsetter(options=options)
    selected.populate(text=text)
    selected.subset(font)
    if weight is not None:
        instantiateVariableFont(font, {"wght": weight}, inplace=True)
    font.flavor = "woff2"
    font.save(FONTS / (name + ".woff2"))


if __name__ == "__main__":
    sans, serif = sys.argv[1:]
    files = ["gallery.json", "scripts/site.json", "scripts/layout.html", *sorted(ROOT.glob("scripts/*.js"))]
    text = "".join((ROOT / file).read_text(encoding="utf-8") for file in files)
    text = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m[1], 16)), text)
    scenes = json.loads((ROOT / "gallery.json").read_text(encoding="utf-8"))
    titles = "泊光" + "".join(s["title"] for s in scenes)
    write_font(sans, "ui", "".join(c for c in text if ord(c) > 255))
    write_font(serif, "titles", titles)
    write_font(sans, "controls", "场景馆", 500)
    write_font(serif, "clock", "HAPPY NEW YEAR 0123456789天小时分钟秒倒计新年快乐", 500)
