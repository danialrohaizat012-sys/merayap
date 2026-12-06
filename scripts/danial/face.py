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
        cx = 512 + side*205; cy = 352
        L = lambda pts: [(X(x), X(y)) for x, y in pts]
        # almond eye: sclera, big iris looking a little toward the viewer's right, sparkles
        top = poly_bezier((cx-100, cy+16), (cx-6, cy-78), (cx+100, cy+4), 28)
        bot = poly_bezier((cx+100, cy+4), (cx, cy+66), (cx-100, cy+16), 28)
        d.polygon(L(top+bot), fill=(246, 240, 230))
        ix = cx + 16; iw, ih = 62, 62
        d.ellipse([X(ix-iw), X(cy-ih-6), X(ix+iw), X(cy+ih-6)], fill=(58, 36, 28))
        d.ellipse([X(ix-iw+16), X(cy-ih+8), X(ix+iw-16), X(cy+ih-16)], fill=(30, 18, 14))
        d.ellipse([X(ix+4), X(cy-ih), X(ix+40), X(cy-ih+34)], fill=(255, 255, 255))
        d.ellipse([X(ix-34), X(cy+ih-48), X(ix-18), X(cy+ih-32)], fill=(255, 255, 255, 200))
        # clip anything that spills above/below the almond: repaint skin outside, then lids
        # (iris is mostly inside the eye shape, lids cover the top edge)
        lid_out = poly_bezier((cx-108, cy+20), (cx-6, cy-100), (cx+104, cy-2), 30)
        lid_in = poly_bezier((cx+104, cy-2), (cx, cy-70), (cx-108, cy+20), 30)
        tail = [(cx + side*125 + 14*side, cy - 6), (cx + side*118 + 16*side, cy + 10)]
        poly = lid_out + ([tail[0]] if side > 0 else []) + lid_in
        d.polygon(L(lid_out + lid_in), fill=(20, 12, 10))
        d.polygon(L([(cx+104, cy-2), (cx+134, cy-14), (cx+112, cy+14)]), fill=(20, 12, 10)) if side > 0 else d.polygon(L([(cx-104, cy+6), (cx-134, cy-6), (cx-112, cy+22)]), fill=(20, 12, 10))
        low = poly_bezier((cx-92, cy+34), (cx, cy+78), (cx+92, cy+26), 20)
        d.line(L(low), fill=(120, 80, 60, 160), width=X(4))
        # eyebrow: thick, arched, tapering at both ends
        bx, by = cx + side*4, cy - 122
        arch = poly_bezier((bx-side*104, by+30), (bx, by-46), (bx+side*104, by+6), 20)
        arch2 = poly_bezier((bx+side*100, by+30), (bx, by+6), (bx-side*104, by+44), 20)
        d.polygon(L(arch + arch2), fill=(20, 14, 12))
    # moustache: thick and wide, ragged lower edge
    mx, my = 512, 580
    must = poly_bezier((mx-118, my+22), (mx, my-50), (mx+118, my+22), 28) + poly_bezier((mx+118, my+22), (mx, my+16), (mx-118, my+22), 14)
    d.polygon(L(must), fill=(96, 72, 54))
    random.seed(9)
    for _ in range(90):
        x = random.uniform(mx-100, mx+100); y = my + 14 + random.uniform(0, 14) - abs(x-mx)*.12
        d.ellipse([X(x), X(y), X(x+6), X(y+6)], fill=(96, 72, 54))
    # wide smirk, higher toward the viewer's right, with small cheek ticks
    sm = poly_bezier((mx-112, my+82), (mx+8, my+140), (mx+124, my+60), 30)
    d.line(L(sm), fill=(176, 96, 72), width=X(10), joint='curve')
    d.line(L([(mx+124, my+60), (mx+138, my+46)]), fill=(176, 96, 72), width=X(8))
    d.line(L(poly_bezier((mx+136, my+34), (mx+150, my+60), (mx+138, my+84), 8)), fill=(190, 130, 96, 160), width=X(5))
    # stubble: chin patch plus a faint shadow around the mouth
    random.seed(4)
    for _ in range(620):
        x = random.gauss(512, 60); y = random.gauss(738, 18)
        if abs(x-512) < 92 and 675 < y < 790: d.ellipse([X(x), X(y), X(x+4), X(y+4)], fill=(86, 66, 52, 200))
    im = im.resize((W, H), Image.LANCZOS); im.save(path); return im

if __name__ == '__main__': make('/tmp/prev/face.png')
