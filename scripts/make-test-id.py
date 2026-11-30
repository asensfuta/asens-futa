#!/usr/bin/env python3
"""Generate a synthetic FUTA student ID card for OCR pipeline testing."""
from PIL import Image, ImageDraw, ImageFont

W, H = 1000, 620
img = Image.new("RGB", (W, H), "#f5f6f7")
d = ImageDraw.Draw(img)

d.rectangle([0, 0, W, 90], fill="#0b3d91")
f_head = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 34)
f_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)
f_label = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 24)
f_val = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 30)
f_small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)

d.text((W // 2, 34), "FEDERAL UNIVERSITY OF TECHNOLOGY, AKURE", font=f_head, fill="white", anchor="mm")
d.text((W // 2, 72), "STUDENT IDENTITY CARD", font=f_sub, fill="#cfe0ff", anchor="mm")

# Photo placeholder
d.rectangle([70, 140, 310, 430], fill="#d8dbe0", outline="#9aa0a8", width=3)
d.text((190, 285), "PHOTO", font=f_sub, fill="#6b7280", anchor="mm")

rows = [
    ("NAME:", "ARIYO OLUWAFEMI DAVID", 160),
    ("MATRIC NO:", "SEN/21/0487", 245),
    ("DEPT:", "SOFTWARE ENGINEERING", 330),
    ("LEVEL:", "500", 405),
]
for label, value, y in rows:
    d.text((360, y), label, font=f_label, fill="#4b5563")
    d.text((360, y + 32), value, font=f_val, fill="#111827")

d.text((W // 2, 545), "VALID UNTIL: 10/2027          REGISTRAR", font=f_small, fill="#6b7280", anchor="mm")
img.save("/tmp/test-id.png")
print("saved /tmp/test-id.png")
