#!/usr/bin/env python3
"""Fix unmapped *Icon-suffixed imports left by the first migration pass."""
import re
from pathlib import Path

SRC = Path("/home/z/my-project/src")

MAP = {
    "ChevronDown": "CaretDown",
    "ChevronLeft": "CaretLeft",
    "ChevronRight": "CaretRight",
    "ChevronUp": "CaretUp",
    "Check": "Check",
    "Circle": "Circle",
    "Minus": "Minus",
    "MoreHorizontal": "DotsThree",
    "PanelLeft": "SidebarSimple",
    "Search": "MagnifyingGlass",
    "GripVertical": "DotsSixVertical",
    "X": "X",
    "Archive": "Archive",
    "Settings": "Gear",
}

import_re = re.compile(
    r'import\s*\{([^}]*)\}\s*from\s*["\']@phosphor-icons/react["\'];?', re.S
)

changed = 0
for path in list(SRC.rglob("*.tsx")) + list(SRC.rglob("*.ts")):
    text = path.read_text()
    if "@phosphor-icons/react" not in text:
        continue

    def repl(m):
        parts = []
        for raw in m.group(1).split(","):
            raw = raw.strip()
            if not raw:
                continue
            if " as " in raw:
                old, alias = [p.strip() for p in raw.split(" as ", 1)]
            else:
                old, alias = raw, raw
            if old.endswith("Icon"):
                base = old[:-4]
                new = MAP.get(base)
                if new:
                    parts.append(f"{new} as {alias}")
                    continue
            parts.append(raw if alias == old else f"{old} as {alias}")
        return 'import { ' + ', '.join(parts) + ' } from "@phosphor-icons/react";'

    new_text = import_re.sub(repl, text)
    if new_text != text:
        path.write_text(new_text)
        changed += 1
        print(f"fixed {path.relative_to(SRC)}")

print(f"\nfiles fixed: {changed}")
