from PIL import Image
import os
import math

# Paths
script_dir = os.path.dirname(os.path.abspath(__file__))
public_dir = os.path.normpath(os.path.join(script_dir, '..', 'public'))
input_name = 'WhatsApp Image 2026-09-04 at 10.32.20.jpeg'
input_path = os.path.join(public_dir, input_name)
output_png = os.path.join(public_dir, 'roadnet-logo.png')
output_png_2x = os.path.join(public_dir, 'roadnet-logo@2x.png')
backup_path = os.path.join(public_dir, input_name + '.backup')

if not os.path.exists(input_path):
    raise SystemExit(f"Input image not found: {input_path}")

# Backup original (if not already backed up)
if not os.path.exists(backup_path):
    try:
        Image.open(input_path).save(backup_path)
        print('Backed up original to', backup_path)
    except Exception as e:
        print('Warning: could not backup original:', e)

# Open image
img = Image.open(input_path).convert('RGBA')
w, h = img.size
print('Original size:', w, h)

# 1) Trim white-ish border
# Create a mask of non-white pixels
threshold_white = 250
mask = Image.new('L', img.size, 0)
px = img.load()
mask_px = mask.load()
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if r < threshold_white or g < threshold_white or b < threshold_white:
            mask_px[x, y] = 255

bbox = mask.getbbox()
if bbox:
    img = img.crop(bbox)
    print('Cropped to bbox:', bbox)
else:
    print('No crop performed (no non-white pixels found)')

# 2) Remove purple-ish color by making it transparent
# Choose a reference purple color and a distance threshold
# The purple in the image is around RGB (93,25,70) — we allow a radius
ref_purple = (90, 30, 70)
threshold_purple = 100  # Euclidean distance

img_px = img.load()
w, h = img.size
for y in range(h):
    for x in range(w):
        r, g, b, a = img_px[x, y]
        # compute distance to purple
        d = math.sqrt((r - ref_purple[0]) ** 2 + (g - ref_purple[1]) ** 2 + (b - ref_purple[2]) ** 2)
        if d < threshold_purple:
            # make transparent
            img_px[x, y] = (r, g, b, 0)

# 3) Optional: soften small noisy transparent islands — skipped for simplicity

# 4) Upscale to make logo clear — scale longer side to 512
max_side = 512
w, h = img.size
scale = max_side / max(w, h)
new_w = max(1, int(w * scale))
new_h = max(1, int(h * scale))
img_resized = img.resize((new_w, new_h), Image.LANCZOS)
print('Resized to:', new_w, new_h)

# Save outputs
img_resized.save(output_png)
print('Saved cleaned logo to', output_png)
# Also save 2x (double size) for high DPI
img_resized_2x = img_resized.resize((new_w * 2, new_h * 2), Image.LANCZOS)
img_resized_2x.save(output_png_2x)
print('Saved high-DPI logo to', output_png_2x)

print('Processing complete.')
