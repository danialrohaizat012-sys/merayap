# Paints Danial's face texture (front of the head) at 4x and downsamples for smooth edges.
from PIL import Image, ImageDraw, ImageFilter
import random
W, H, S = 1024, 800, 3
SKIN = (219, 163, 112); SKIN_D = (203, 144, 96); BLUSH = (226, 140, 110)

def poly_bezier(p0, p1, p2, n=24):
    return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0], (1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]

def make(path):
    im = Image.new('RGB', (W*S, H*S), SKIN); d = ImageDraw.Draw(im, 'RGBA')
    X = lambda v: v*S
    # soft cheek blush and forehead shade
    mask = Image.new('L', im.size, 0); md = ImageDraw.Draw(mask)
    for cx in (250, 774): md.ellipse([X(cx-95), X(470), X(cx+95), X(600)], fill=90)
    mask = mask.filter(ImageFilter.GaussianBlur(40*S)); im.paste(Image.new('RGB', im.size, BLUSH), (0,0), mask); d = ImageDraw.Draw(im, 'RGBA')
    for side in (-1, 1):
        cx = 512 + side*215; cy = 380
        # eye: dark almond iris with white corners, thick upper lid, sparkle
        top = poly_bezier((cx-92, cy+8), (cx, cy-70), (cx+92, cy+8))
        bot = poly_bezier((cx+92, cy+8), (cx, cy+62), (cx-92, cy+8))
        d.polygon([(X(x), X(y)) for x, y in top+bot], fill=(244, 238, 228))
        ix = cx + side*-6 + 8*side*-1  # iris sits slightly toward the nose
        d.ellipse([X(ix-54), X(cy-66), X(ix+54), X(cy+58)], fill=(46, 28, 22))
        d.ellipse([X(ix-32), X(cy-40), X(ix+32), X(cy+34)], fill=(30, 18, 14))
        d.ellipse([X(ix+10), X(cy-42), X(ix+36), X(cy-16)], fill=(255, 255, 255))   # big sparkle
        d.ellipse([X(ix-30), X(cy+10), X(ix-18), X(cy+22)], fill=(255, 255, 255, 190))  # small sparkle
        # eyelid: thick, tapering outward
        lid = poly_bezier((cx-96, cy+14), (cx, cy-84), (cx+96, cy+10), 30)
        lid2 = poly_bezier((cx+96, cy+10), (cx, cy-58), (cx-96, cy+14), 30)
        if side < 0: lid = [(x, y) for x, y in lid]; 
        tail = (cx + side*118, cy + 26)
        d.polygon([(X(x), X(y)) for x, y in lid + [tail] + lid2], fill=(22, 14, 12))
        # eyebrow: thick, rising a little toward the outside
        bx, by = cx + side*6, cy - 128
        brow = [(bx-side*92, by+22), (bx-side*30, by-16), (bx+side*92, by-30), (bx+side*100, by-6), (bx+side*20, by+12), (bx-side*92, by+38)]
        d.polygon([(X(x), X(y)) for x, y in brow], fill=(20, 14, 12))
    # moustache: short, brown, stippled edge
    mx, my = 512, 560
    must = poly_bezier((mx-86, my+14), (mx, my-34), (mx+86, my+14), 24) + poly_bezier((mx+86, my+14), (mx, my+2), (mx-86, my+14), 12)
    d.polygon([(X(x), X(y)) for x, y in must], fill=(104, 78, 58))
    # smile: curved line, slightly open at the middle
    sm = poly_bezier((mx-92, my+58), (mx, my+128), (mx+92, my+58), 28)
    d.line([(X(x), X(y)) for x, y in sm], fill=(168, 88, 66), width=X(9), joint='curve')
    d.line([(X(x), X(y)) for x, y in sm], fill=(150, 76, 56), width=X(4), joint='curve')
    # stubble on the chin
    random.seed(4)
    for _ in range(520):
        x = random.gauss(512, 52); y = random.gauss(722, 20)
        if abs(x-512) < 78 and 660 < y < 780: d.ellipse([X(x), X(y), X(x+4), X(y+4)], fill=(86, 66, 52, 200))
    im = im.resize((W, H), Image.LANCZOS); im.save(path); return im

if __name__ == '__main__': make('/tmp/prev/face.png')
