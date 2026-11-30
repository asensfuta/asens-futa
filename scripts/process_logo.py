"""Process the ASES FUTA logo: circular crop, transparency, favicon sizes."""
from PIL import Image, ImageDraw, ImageOps

SRC = "/home/z/my-project/upload/pasted_image_1796008581580.png"
OUT_DIR = "/home/z/my-project"

img = Image.open(SRC).convert("RGBA")
w, h = img.size
print("original:", img.size)

# The emblem is circular; find the bounding box of non-white content first,
# then crop to that square and apply a circular alpha mask.
gray = img.convert("L")
bbox = ImageOps.invert(gray.point(lambda p: 255 if p < 245 else 0)).getbbox()
print("content bbox:", bbox)

if bbox:
    img = img.crop(bbox)
w, h = img.size
side = min(w, h)
img = img.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))

# Circular mask at full side
mask = Image.new("L", (side, side), 0)
d = ImageDraw.Draw(mask)
d.ellipse((0, 0, side - 1, side - 1), fill=255)
img.putalpha(mask)

# Full logo 512px
logo512 = img.resize((512, 512), Image.LANCZOS)
logo512.save(f"{OUT_DIR}/public/logo.png")

# Favicon 256 + 64
img.resize((256, 256), Image.LANCZOS).save(f"{OUT_DIR}/src/app/icon.png")
img.resize((64, 64), Image.LANCZOS).save(f"{OUT_DIR}/public/logo-64.png")

# Also keep a copy for the winner card
logo512.save(f"{OUT_DIR}/public/logo-512.png")
print("saved: public/logo.png, public/logo-64.png, public/logo-512.png, src/app/icon.png")
