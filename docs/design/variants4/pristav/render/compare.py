"""The reference and our game side by side: python compare.py reference.jpg game-desktop.webp compare.webp"""
import sys
from PIL import Image
ref, ours = (Image.open(p).convert('RGB') for p in sys.argv[1:3])
H = 900
ref = ref.resize((round(ref.width * H / ref.height), H), Image.LANCZOS)
ours = ours.resize((round(ours.width * H / ours.height), H), Image.LANCZOS)
o = Image.new('RGB', (ref.width + 12 + ours.width, H), 'white')
o.paste(ref, (0, 0))
o.paste(ours, (ref.width + 12, 0))
o.save(sys.argv[3], quality=90, method=6)
