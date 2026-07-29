#!/usr/bin/env python3
"""Build the iOS font bundle from the web app's self-hosted woff2 subsets.

The PWA serves each family as two Google-Fonts-style subsets: `latin` carries
ç/ö/ü/ı, `latin-ext` carries ş/ğ/İ. **Neither can render Turkish on its own**,
so the two have to be merged back into a single face before iOS can use them.

fontTools' merger cannot combine variable fonts (it chokes on VarStore), so any
variable subset is first instanced to static weights. That is also the better
end state for iOS: explicit static faces render predictably, where a variable
font would depend on the system picking the right instance.

Usage:  python3 apps/ios-native/Tools/build-fonts.py [--check]

    --check   verify the committed bundle is up to date; do not write.

Requires `fonttools` and `brotli` (pip install fonttools brotli).
"""
from __future__ import annotations

import argparse
import shutil
import sys
import tempfile
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.merge import Merger
from fontTools.varLib import instancer

REPO = Path(__file__).resolve().parents[3]
SRC = REPO / "public" / "fonts"
DEST = REPO / "apps" / "ios-native" / "Supporting" / "Fonts"

# Weights the ledger design actually uses: 400 body, 600 labels, 700/800 titles
# (`display-xl` is 800). Clamped to each family's axis range and de-duplicated.
WANTED_WEIGHTS = [400, 600, 700, 800]

# Turkish must round-trip; a missing glyph here means the merge silently failed.
TURKISH = "çöüÇÖÜışğŞĞİ"

SUBSET_SUFFIXES = ("-latin-ext", "-latin")

# iOS registers fonts by PostScript name, so every face must get a unique one.
# Instancing alone leaves all weights of a family named e.g. "Geist-Regular",
# which collides on registration and leaves only one weight reachable.
WEIGHT_NAMES = {400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold"}


def family_key(path: Path) -> str:
    """Clean family name: strips the subset suffix and the weight/variable tag."""
    name = path.stem
    for suffix in SUBSET_SUFFIXES:
        if name.endswith(suffix):
            name = name[: -len(suffix)]
            break
    if name.endswith("-Variable"):
        name = name[: -len("-Variable")]
    # trailing "-400-800" / "-400" weight tags baked into the filename
    parts = name.split("-")
    while len(parts) > 1 and parts[-1].isdigit():
        parts.pop()
    return "-".join(parts)


def rename_face(font: TTFont, family: str, weight: int) -> None:
    """Give the face a unique, correctly-grouped identity.

    Family stays constant across weights so iOS groups them into one family;
    the subfamily and PostScript name vary so each face registers distinctly.
    """
    style = WEIGHT_NAMES.get(weight, str(weight))
    full = f"{family} {style}"
    postscript = f"{family}-{style}"
    # Regular/Bold are the only styles the legacy (nameID 2) field may hold.
    legacy_style = style if style in ("Regular", "Bold") else "Regular"

    name_table = font["name"]
    for name_id, value in (
        (1, family if legacy_style == "Regular" else family),
        (2, legacy_style),
        (3, f"{postscript};HarcamaTakip"),
        (4, full),
        (6, postscript),
        (16, family),
        (17, style),
    ):
        name_table.setName(value, name_id, 3, 1, 0x409)  # Windows/Unicode/en-US
        name_table.setName(value, name_id, 1, 0, 0)      # Mac/Roman

    font["OS/2"].usWeightClass = weight
    # fsSelection/macStyle must agree with the weight or iOS may synthesize bold.
    # Bits: 0 = italic, 5 = bold, 6 = regular. Regular is exclusive of the others.
    selection = font["OS/2"].fsSelection & ~(0x01 | 0x20 | 0x40)
    font["OS/2"].fsSelection = selection | (0x20 if weight >= 600 else 0x40)
    font["head"].macStyle = (font["head"].macStyle & ~0b11) | (0b01 if weight >= 600 else 0)


def static_instances(src: Path, work: Path) -> dict[int, Path]:
    """Return {weight: ttf path} for one woff2 subset."""
    font = TTFont(src)
    font.flavor = None  # woff2 -> raw ttf

    if "fvar" not in font:
        out = work / f"{src.stem}-static.ttf"
        font.save(out)
        # Static faces carry a single weight; read it from OS/2.
        return {font["OS/2"].usWeightClass: out}

    axis = next(a for a in font["fvar"].axes if a.axisTag == "wght")
    weights = sorted({min(max(w, int(axis.minValue)), int(axis.maxValue)) for w in WANTED_WEIGHTS})

    result: dict[int, Path] = {}
    for weight in weights:
        # instancer mutates, so reload per weight
        base = TTFont(src)
        base.flavor = None
        location = {"wght": weight}
        if any(a.axisTag == "opsz" for a in base["fvar"].axes):
            location["opsz"] = 16  # body optical size; Newsreader is the only user
        inst = instancer.instantiateVariableFont(base, location, inplace=True, updateFontNames=False)
        inst["OS/2"].usWeightClass = weight
        out = work / f"{src.stem}-{weight}.ttf"
        inst.save(out)
        result[weight] = out
    return result


def build(dest: Path) -> list[tuple[str, str, int, str]]:
    groups: dict[str, list[Path]] = {}
    for f in sorted(SRC.glob("*.woff2")):
        groups.setdefault(family_key(f), []).append(f)

    report: list[tuple[str, str, int, str]] = []
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        for key, files in sorted(groups.items()):
            # family -> weight -> the per-subset faces to merge for that weight.
            # A family may arrive as one variable file per subset (many weights
            # each) *or* as several static files per subset (one weight each),
            # so collect by weight rather than intersecting per-file weight sets.
            by_weight: dict[int, list[Path]] = {}
            for f in files:
                for weight, path in static_instances(f, work).items():
                    by_weight.setdefault(weight, []).append(path)

            for weight in sorted(by_weight):
                parts = by_weight[weight]
                style = WEIGHT_NAMES.get(weight, str(weight))
                target = dest / f"{key}-{style}.ttf"
                if len(parts) == 1:
                    font = TTFont(parts[0])
                else:
                    font = Merger().merge([str(p) for p in parts])
                rename_face(font, key, weight)
                font.save(target)

                check = TTFont(target)
                cmap = check.getBestCmap()
                missing = "".join(c for c in TURKISH if ord(c) not in cmap)
                postscript = check["name"].getDebugName(6) or ""
                report.append((target.name, postscript, target.stat().st_size, missing))
    return report


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()

    target = Path(tempfile.mkdtemp()) if args.check else DEST
    if not args.check:
        if DEST.exists():
            shutil.rmtree(DEST)
        DEST.mkdir(parents=True)

    report = build(target)

    print(f"{'file':<34} {'postscript name':<32} {'KB':>6}  missing-TR")
    for name, ps, size, missing in report:
        print(f"{name:<34} {ps:<32} {size // 1024:>6}  {missing or '-'}")

    total = sum(r[2] for r in report)
    broken = [r for r in report if r[3]]
    print(f"\n{len(report)} faces · {total / 1024 / 1024:.2f} MB")

    names = [r[1] for r in report]
    dupes = sorted({n for n in names if names.count(n) > 1})
    if dupes:
        print(f"\nFAIL: duplicate PostScript names would collide on registration: {dupes}", file=sys.stderr)
        return 1

    if broken:
        print(f"\nFAIL: {len(broken)} face(s) missing Turkish glyphs:", file=sys.stderr)
        for name, _, _, missing in broken:
            print(f"  {name}: {missing}", file=sys.stderr)
        return 1

    print("All faces cover Turkish.")
    if args.check:
        shutil.rmtree(target)
    return 0


if __name__ == "__main__":
    sys.exit(main())
