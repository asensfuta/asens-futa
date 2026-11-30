"""Generate a synthetic FUTA student ID card for testing the verification pipeline."""
from PIL import Image, ImageDraw, ImageFont

W, H = 800, 500
img = Image.new("RGB", (W, H), (245, 247, 248))
d = ImageDraw.Draw(img)

d.rectangle((0, 0, W, 70), fill=(15, 60, 80))
d.rectangle((0, H - 40, W, H), fill=(15, 60, 80))

def font(size):
    for p in [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            continue
    return ImageFont.load_default()

d.text((20, 18), "FEDERAL UNIVERSITY OF TECHNOLOGY, AKURE", font=font(26), fill=(255, 255, 255))
d.text((20, 88), "STUDENT IDENTITY CARD", font=font(22), fill=(15, 60, 80))

d.rectangle((20, 140, 240, 340), outline=(15, 60, 80), width=3)
d.text((70, 220), "PHOTO", font=font(26), fill=(120, 130, 140))

d.text((270, 150), "NAME: ADEYEMI TOLUWALASE GRACE", font=font(24), fill=(20, 20, 20))
d.text((270, 200), "MATRIC NO: SEN/21/4102", font=font(24), fill=(20, 20, 20))
d.text((270, 250), "DEPT: SOFTWARE ENGINEERING", font=font(22), fill=(20, 20, 20))
d.text((270, 300), "LEVEL: 400", font=font(22), fill=(20, 20, 20))
d.text((270, 350), "FACULTY: ENG & ENG TECH", font=font(20), fill=(60, 60, 60))
d.text((20, 420), "VALID: 2022 - 2027", font=font(20), fill=(90, 90, 90))
d.text((600, 420), "REGISTRAR", font=font(20), fill=(90, 90, 90))

img.save("/tmp/test_id_card.png")
print("saved /tmp/test_id_card.png")
