from pathlib import Path

import numpy as np
from PIL import Image
from rembg import remove

root = Path(__file__).resolve().parents[1] / 'packages' / 'ui' / 'src' / 'assets' / 'chatbot'
src_path = root / 'chatbot image.png'
out_path = root / 'edibot-face.png'

src = Image.open(src_path).convert('RGBA')
print('source', src.size)

cutout = remove(src)
arr = np.array(cutout)
alpha = arr[:, :, 3]
rows = np.where(alpha > 16)[0]
cols = np.where(alpha > 16)[0]
if rows.size == 0 or cols.size == 0:
    raise SystemExit('No opaque pixels found after rembg')

top, bottom = int(rows[0]), int(rows[-1])
left, right = int(cols[0]), int(cols[-1])
print('content bbox', left, top, right, bottom)

pad_top = 28
pad_side = 28
pad_bottom = 48
w, h = cutout.size
left = max(0, left - pad_side)
top = max(0, top - pad_top)
right = min(w - 1, right + pad_side)
bottom = min(h - 1, bottom + pad_bottom)

face = cutout.crop((left, top, right + 1, bottom + 1))
face.save(out_path, optimize=True)
print('saved', out_path, face.size)

a2 = np.array(face)[:, :, 3]
r2 = np.where(a2 > 16)[0]
print('output bottom margin', face.size[1] - 1 - int(r2[-1]))
