"""Build js/labels.js from ImageNet display names and local translations."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INDEX = Path(r"C:\Users\fahee\AppData\Local\Temp\imagenet_class_index.json")
ROWS = Path(__file__).with_name("labels.tsv")

labels = {}
for line_number, line in enumerate(ROWS.read_text(encoding="utf-8").splitlines(), start=1):
    if not line.strip():
        continue
    parts = line.split("\t")
    if len(parts) != 3:
        raise SystemExit(f"Line {line_number} does not have 3 columns: {line}")
    english, french, spanish = (part.strip() for part in parts)
    labels[english] = (french, spanish)

index = json.loads(INDEX.read_text(encoding="utf-8"))
expected = []
for key in sorted(index, key=lambda item: int(item)):
    expected.append(index[key][1].split(",")[0].replace("_", " "))

missing = sorted({name for name in expected if name not in labels})
extra = sorted(set(labels) - set(expected))
if missing or extra:
    print("MISSING", len(missing))
    for name in missing:
        print(name)
    print("EXTRA", len(extra))
    for name in extra:
        print(name)
    raise SystemExit(1)

lines = ["export const labels = {"]
for name in expected:
    if name in {item for item in expected if expected.count(item) > 1} and lines[-1].startswith(f'  "{name}"'):
        continue
    french, spanish = labels[name]
    lines.append(
        "  "
        + json.dumps(name, ensure_ascii=False)
        + ": ["
        + json.dumps(french, ensure_ascii=False)
        + ", "
        + json.dumps(spanish, ensure_ascii=False)
        + "],"
    )
# The duplicate-skip above is wrong for first occurrence. Rewrite simply.
seen = set()
body = ["export const labels = {"]
for name in expected:
    if name in seen:
        continue
    seen.add(name)
    french, spanish = labels[name]
    body.append(
        "  "
        + json.dumps(name, ensure_ascii=False)
        + ": ["
        + json.dumps(french, ensure_ascii=False)
        + ", "
        + json.dumps(spanish, ensure_ascii=False)
        + "],"
    )
body.append("};")
body.append("")
(ROOT / "js" / "labels.js").write_text("\n".join(body), encoding="utf-8")
print(f"Wrote {len(seen)} labels")
