"""Removes the baked-in symbol (circle, triangle, diamond) from a parcel, dock or shop sprite: colour-only look.

Usage: python3 tools/assets/remove_symbols.py <in.webp> <out.webp> [radius_factor=1.75] [symbols=1]
Env: SATMIN=40 for pastel faces, DARK=1 for the obsidian look (parcel-5-*), NOSAT=1 to fit on all face pixels.
Used on 18. 12. 2026: parcels and docks with defaults, shop-parcel-* with symbols=3 and SATMIN=40,
parcel-5-* with DARK=1 (parcel-5-b radius 2.15), shop-parcel-5 with DARK=1 SATMIN=40 radius 2.1.
The symbol and its shadow are replaced by a quadratic surface fitted to the clean face around it.
"""
import cv2, numpy as np, sys, os
SATMIN=float(os.environ.get('SATMIN','110'))
from PIL import Image
def find_symbol(rgb, alpha):
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    white = ((hsv[:,:,1] < 50) & (hsv[:,:,2] > 225) & (alpha > 200)).astype(np.uint8)
    n, lab, stats, cent = cv2.connectedComponentsWithStats(white, 8)
    cands=[]
    for i in range(1,n):
        x,y,w,h,area = stats[i]
        if area < 60: continue
        comp=(lab==i).astype(np.uint8)
        ring = cv2.dilate(comp, np.ones((25,25),np.uint8)) - cv2.dilate(comp, np.ones((9,9),np.uint8))
        sat = hsv[:,:,1][ring>0].mean()
        fill = area/(w*h)
        if sat > SATMIN and fill > 0.3: cands.append((area,i,stats[i]))
    return lab, cands
def clean(src, dst):
    im = Image.open(src).convert('RGBA'); a = np.array(im).astype(np.float32)
    rgb8 = a[:,:,:3].astype(np.uint8); alpha=a[:,:,3]
    lab, cands = find_symbol(rgb8, alpha)
    if not cands: print('none', src); return False
    H,W = alpha.shape
    yy, xx = np.mgrid[0:H,0:W].astype(np.float32)
    out = a.copy()
    cands.sort(key=lambda c:-c[0]); cands=cands[:int(sys.argv[4]) if len(sys.argv)>4 else 1]
    for area,i,(x,y,w,h,_) in cands:
        cx, cy = x+w/2, y+h/2; r = max(w,h)/2
        R0 = r*float(sys.argv[3]) if len(sys.argv)>3 else r*1.7            # covers the symbol, its outline and its drop shadow
        R1 = R0*1.3            # ring of clean face used for the fit
        d = np.hypot(xx-cx, (yy-cy))
        fitm = (d > R0) & (d < R1) & (alpha > 250)
        # keep only face-coloured ring pixels (similar hue to the median)
        X = np.stack([np.ones_like(xx), xx-cx, yy-cy, (xx-cx)**2, (yy-cy)**2, (xx-cx)*(yy-cy)], -1)
        satimg = cv2.cvtColor(rgb8, cv2.COLOR_RGB2HSV)[:,:,1]
        if os.environ.get('DARK'):
            v_img = cv2.cvtColor(rgb8, cv2.COLOR_RGB2HSV)[:,:,2]
            fitm = (d > R0*0.6) & (d < R1*1.2) & (alpha > 250) & (v_img < 95) & (satimg < 120)
        elif not os.environ.get('NOSAT') and (fitm & (satimg > 70)).sum() > 80: fitm = fitm & (satimg > 70)
        A = X[fitm]
        for c in range(3):
            v = a[:,:,c][fitm]
            med = np.median(v); keep = np.abs(v-med) < 40
            coef,*_ = np.linalg.lstsq(A[keep], v[keep], rcond=None)
            surf = X @ coef
            wgt = np.clip((R0*1.12 - d)/(R0*0.25), 0, 1)
            out[:,:,c] = out[:,:,c]*(1-wgt) + surf*wgt
    out = np.clip(out,0,255).astype(np.uint8)
    Image.fromarray(out).save(dst, 'WEBP', quality=92, method=6)
    print('ok', src, len(cands)); return True
if __name__=='__main__': clean(sys.argv[1], sys.argv[2])
