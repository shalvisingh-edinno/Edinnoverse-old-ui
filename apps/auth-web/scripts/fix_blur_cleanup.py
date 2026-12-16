import re
from pathlib import Path

root = Path(r"apps/auth-web/src/components/homepage")
for p in root.rglob("*.tsx"):
    text = p.read_text(encoding="utf-8")
    new = text
    # Fix destructuring/type annotation: scrub}: { -> scrub }: {
    new = re.sub(r"(\w)\}:\s*\{", r"\1 }: {", new)
    # Fix object literal endings jammed onto values: rotate: 2} -> rotate: 2 }
    new = re.sub(r"(:\s*(?:-?\d+(?:\.\d+)?|true|false|null|'[^']*'|\"[^\"]*\"))\}", r"\1 }", new)
    # Fix }}/, patterns that lost spacing after removing filter lines is fine
    if new != text:
        p.write_text(new, encoding="utf-8")
        print("fixed", p.as_posix())
print("done")
