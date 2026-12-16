import re
from pathlib import Path

root = Path(r"apps/auth-web/src/components/homepage")
# Remove any filter prop that includes blur(...)
patterns = [
    re.compile(r",\s*filter:\s*'[^']*blur\([^']*\)[^']*'"),
    re.compile(r"filter:\s*'[^']*blur\([^']*\)[^']*',\s*"),
    re.compile(r"filter:\s*'[^']*blur\([^']*\)[^']*'"),
]

count = 0
for p in root.rglob("*.tsx"):
    text = p.read_text(encoding="utf-8")
    new = text
    for pat in patterns:
        new = pat.sub("", new)
    new = re.sub(r",\s*,", ",", new)
    new = re.sub(r"\{\s*,", "{", new)
    new = re.sub(r",\s*\}", "}", new)
    if new != text:
        p.write_text(new, encoding="utf-8")
        count += 1
        print("updated", p.as_posix())
print("files", count)
