"""Convierte dos fotos de una prenda (frente y espalda, apoyada en plano) en las
texturas que usa el visor 3D de la tienda.

    python scripts/prenda3d/prenda3d.py scripts/prenda3d/jordan-unc.json

Necesita: pip install pillow pillow-heif opencv-python numpy "rembg[cpu]"
En el .json van las fotos y unos puntos medidos sobre cada foto llevada a
`ancho_ref` pixeles de ancho: sisas, puntas del ruedo y borde interno del cuello.
"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image, ImageOps
import pillow_heif
from rembg import new_session, remove

pillow_heif.register_heif_opener()
W, H, PX = 1728, 2048, 26.0      # lienzo y pixeles por centimetro
SISA_Y, LARGO = 28.5, 77.5       # altura de la sisa y del ruedo, en cm

cfg = json.load(open(sys.argv[1], encoding="utf8"))
out = cfg["salida"]
os.makedirs(out, exist_ok=True)
ses = new_session("isnet-general-use")


def enderezar(ruta, puntos):
    im = ImageOps.exif_transpose(Image.open(ruta)).convert("RGB")
    k = im.width / cfg["ancho_ref"]
    m = np.asarray(remove(im, session=ses, only_mask=True))
    p = puntos
    src = np.float32([p["sisa"][0], p["sisa"][1], p["ruedo"][1], p["ruedo"][0]]) * k
    sis = np.linalg.norm(np.subtract(*p["sisa"]))
    rue = np.linalg.norm(np.subtract(*p["ruedo"]))
    a = cfg["pecho_cm"] / 2 * PX
    b = a * rue / sis
    c = W / 2
    dst = np.float32([[c - a, SISA_Y * PX], [c + a, SISA_Y * PX], [c + b, LARGO * PX], [c - b, LARGO * PX]])
    M = cv2.getPerspectiveTransform(src, dst)
    return (cv2.warpPerspective(np.asarray(im), M, (W, H), flags=cv2.INTER_AREA),
            cv2.warpPerspective(m, M, (W, H), flags=cv2.INTER_LINEAR), M, k)


def limpiar(m):
    m = (m > 140).astype("uint8")
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), "uint8"))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = (lab == 1 + np.argmax(st[1:, 4])).astype("uint8")
    inv = 1 - m                                  # tapar agujeros internos
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        if st[i, 0] > 0 and st[i, 1] > 0 and st[i, 0] + st[i, 2] < W and st[i, 1] + st[i, 3] < H:
            m[lab == i] = 1
    m = cv2.erode(m, np.ones((5, 5), "uint8"))
    return (cv2.GaussianBlur(m * 255, (0, 0), 2.2) > 127).astype("uint8")


def sangrar(rgb, m):
    """Extiende el color de la prenda mas alla del borde para que no asome el fondo."""
    _, lab = cv2.distanceTransformWithLabels(1 - m, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(m)
    lut = np.zeros((lab.max() + 1, 3), "uint8")
    lut[lab[ys, xs]] = rgb[ys, xs]
    return np.where(m[..., None] > 0, rgb, lut[lab])


def emparejar(rgb, m):
    """Blanco neutro y luz pareja: las sombras las pone el visor, no la foto."""
    f = rgb.astype("float32")
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    tela = ((hsv[..., 1] < 60) & (hsv[..., 2] > 130) & (m > 0)).astype("float32")
    s = 70
    peso = cv2.GaussianBlur(tela, (0, 0), s) + 1e-3
    luz = np.dstack([cv2.GaussianBlur(f[..., i] * tela, (0, 0), s) / peso for i in range(3)])
    med = np.array([np.median(f[..., i][tela > 0]) for i in range(3)])
    luz = np.where(peso[..., None] > 0.03, luz, med)
    luz = luz * 0.8 + med * 0.2
    return np.clip(f / luz * np.array([224, 226, 230]), 0, 255).astype("uint8")


def relieve(rgb, m, fuerza=2.6):
    g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype("float32") / 255
    h = cv2.GaussianBlur(g, (0, 0), 1.1) - cv2.GaussianBlur(g, (0, 0), 14)
    h = np.clip(h, -0.12, 0.12)
    dx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) * fuerza
    dy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) * fuerza
    n = np.dstack([-dx, dy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    n[m == 0] = (0, 0, 1)
    return ((n * 0.5 + 0.5) * 255).astype("uint8")


def guardar(nombre, rgb, m=None, q=88, ancho=W):
    im = Image.fromarray(rgb)
    if m is not None:
        a = cv2.GaussianBlur(m * 255, (0, 0), 1.0)
        im.putalpha(Image.fromarray(a))
    if ancho != W:
        im = im.resize((ancho, round(H * ancho / W)), Image.LANCZOS)
    im.save(f"{out}/{nombre}.webp", quality=q, method=5, exact=True)


frgb, fm, M, k = enderezar(cfg["frente"], cfg["frente_puntos"])
brgb, bm, _, _ = enderezar(cfg["espalda"], cfg["espalda_puntos"])
fm, bm = limpiar(fm), limpiar(bm)
frgb = sangrar(emparejar(frgb, fm), fm)
brgb = sangrar(emparejar(brgb, bm), bm)

# La espalda se espeja y cada renglon se ajusta al ancho del frente: asi coinciden las costuras.
brgb, bm = brgb[:, ::-1], bm[:, ::-1]


def bordes(m):
    ys = np.arange(H)
    hay = m.any(1)
    l = np.where(hay, m.argmax(1), 0).astype("float32")
    r = np.where(hay, W - 1 - m[:, ::-1].argmax(1), 0).astype("float32")
    v = ys[hay]
    return np.interp(ys, v, l[hay]), np.interp(ys, v, r[hay]), v[0], v[-1]


fl, fr, f0, f1 = bordes(fm)
bl, br, b0, b1 = bordes(bm)
ys, sisa = np.arange(H), SISA_Y * PX
yy = np.interp(ys, [f0, sisa, f1], [b0, sisa, b1])
# Solo se corrige la diferencia suavizada: ajustar renglon por renglon ondula las costuras.
suave = lambda d: cv2.GaussianBlur(d.astype("float32")[:, None], (1, 421), 1, sigmaY=70, borderType=cv2.BORDER_REPLICATE)[:, 0]
dl = suave(np.clip(np.interp(yy, ys, bl) - fl, -45, 45))
dr = suave(np.clip(np.interp(yy, ys, br) - fr, -45, 45))
t = np.clip((np.arange(W)[None] - fl[:, None]) / np.maximum(fr - fl, 1)[:, None], 0, 1)
mx = (np.arange(W)[None] + dl[:, None] * (1 - t) + dr[:, None] * t).astype("float32")
my = np.repeat(yy[:, None], W, 1).astype("float32")
brgb = cv2.remap(brgb.copy(), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

pol = cv2.perspectiveTransform((np.float32(cfg["cuello"]) * k)[None], M)
hueco = np.zeros((H, W), "uint8")
cv2.fillPoly(hueco, [pol.astype("int32")], 1)
frente = fm & (1 - hueco)

guardar("frente", frgb, frente)
guardar("espalda", brgb[:, ::-1], fm[:, ::-1])
guardar("interior", frgb, fm, 82, 1024)
guardar("frente_n", relieve(frgb, fm), q=80, ancho=1296)
guardar("espalda_n", relieve(brgb[:, ::-1], fm[:, ::-1]), q=80, ancho=1296)
for f in sorted(os.listdir(out)):
    print(f, os.path.getsize(f"{out}/{f}") // 1024, "KB")
