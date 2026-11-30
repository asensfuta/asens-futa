#!/usr/bin/env python3
"""Migrate lucide-react icon imports/usages to @phosphor-icons/react."""
import re
from pathlib import Path

SRC = Path("/home/z/my-project/src")

# Lucide name -> Phosphor name (rounded corner set, matches rounded buttons)
MAP = {
    "Archive": "Archive",
    "ArrowLeft": "ArrowLeft",
    "ArrowRight": "ArrowRight",
    "BadgeCheck": "SealCheck",
    "CalendarDays": "Calendar",
    "Camera": "Camera",
    "Check": "Check",
    "CheckCircle2": "CheckCircle",
    "ChevronDown": "CaretDown",
    "ChevronRight": "CaretRight",
    "ChevronUp": "CaretUp",
    "Circle": "Circle",
    "Crown": "Crown",
    "Download": "DownloadSimple",
    "ExternalLink": "ArrowUpRight",
    "Filter": "Funnel",
    "Github": "GithubLogo",
    "Globe": "Globe",
    "GripVertical": "DotsSixVertical",
    "Home": "House",
    "IdCard": "IdentificationCard",
    "ImagePlus": "ImageSquare",
    "LayoutDashboard": "SquaresFour",
    "Loader2": "CircleNotch",
    "Lock": "Lock",
    "LogOut": "SignOut",
    "MessageSquare": "ChatCircle",
    "Minus": "Minus",
    "Moon": "Moon",
    "MoreHorizontal": "DotsThree",
    "PanelLeft": "SidebarSimple",
    "Plus": "Plus",
    "RefreshCcw": "ArrowsClockwise",
    "Rocket": "Rocket",
    "Search": "MagnifyingGlass",
    "SearchX": "MagnifyingGlass",
    "SendHorizonal": "PaperPlaneRight",
    "Settings": "Gear",
    "Shield": "Shield",
    "ShieldAlert": "ShieldWarning",
    "ShieldCheck": "ShieldCheck",
    "Sparkles": "Sparkle",
    "Sun": "Sun",
    "Trash2": "Trash",
    "Trophy": "Trophy",
    "Upload": "UploadSimple",
    "User": "User",
    "X": "X",
}

import_re = re.compile(
    r'import\s*\{([^}]*)\}\s*from\s*["\']lucide-react["\'];?', re.S
)

changed_files = 0
total_icons = 0

for path in list(SRC.rglob("*.tsx")) + list(SRC.rglob("*.ts")):
    text = path.read_text()
    if "lucide-react" not in text:
        continue

    renamed = []  # (old_name, new_name) for JSX replacement

    def repl(m):
        global total_icons
        body = m.group(1)
        parts = []
        for raw in body.split(","):
            raw = raw.strip()
            if not raw:
                continue
            # handle "X as XIcon" / "XIcon"
            if " as " in raw:
                old, alias = [p.strip() for p in raw.split(" as ", 1)]
            else:
                old, alias = raw, raw
            new = MAP.get(old)
            if new is None:
                # keep unknown names as-is but flag
                new = old
                print(f"  !! unmapped icon {old} in {path.name}")
            parts.append(f"{new} as {alias}" if alias != new else new)
            if alias != old:
                renamed.append((old, alias))  # usage uses alias
            else:
                renamed.append((old, new))
            total_icons += 1
        return 'import { ' + ', '.join(parts) + ' } from "@phosphor-icons/react";'

    text = import_re.sub(repl, text)

    # rename usages: <OldName, </OldName>, and bare identifiers in code
    for old, new in set(renamed):
        if old == new:
            continue
        text = re.sub(rf"<{old}(?=[\s/>])", f"<{new}", text)
        text = re.sub(rf"</{old}>", f"</{new}>", text)
        text = re.sub(rf"(?<![\w>\"']){old}(?![\w\"'])", new, text)

    # Lucide strokeWidth prop -> Phosphor weight
    text = re.sub(r"strokeWidth=\{[\d.]+\}", 'weight="bold"', text)

    path.write_text(text)
    changed_files += 1
    print(f"migrated {path.relative_to(SRC)}")

print(f"\nfiles changed: {changed_files}, icons migrated: {total_icons}")
