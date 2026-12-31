"""Íconos de la app: una ilustración arriba y el sello PIIYAAK debajo, siempre en el mismo lugar.
Uso: python3 scripts/generar-iconos.py <carpeta con las ilustraciones PNG>
Lienzo de 432 px (108 dp). Todo queda dentro del círculo que nunca se recorta (radio 132)."""
import json, sys, os, glob
from PIL import Image, ImageChops
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T, CX = 432, 216
base = Image.open(f"{AQUI}/assets/icon.png").convert("RGBA")
fondo = base.getpixel((8, 8))
def sin_fondo(im):
    if fondo[3] == 0: return im
    d = ImageChops.difference(im.convert("RGB"), Image.new("RGB", im.size, fondo[:3])).convert("L").point(lambda v: min(255, v * 4))
    im = im.copy(); im.putalpha(d); return im
sello = sin_fondo(base.crop((0, 760, 1024, 1000))); sello = sello.crop(sello.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
simbolo = sin_fondo(base.crop((0, 0, 1024, 750))); simbolo = simbolo.crop(simbolo.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
SW = 184; sello = sello.resize((SW, round(sello.height * SW / sello.width)), Image.LANCZOS); SY = 282
def armar(im, w=196, h=158):
    a = im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox(); im = im.crop(a)
    k = min(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    c = Image.new("RGBA", (T, T), (0, 0, 0, 0)); c.alpha_composite(im, (CX - im.width // 2, 112 + (h - im.height) // 2)); c.alpha_composite(sello, (CX - SW // 2, SY)); return c
lista = json.load(open(f"{AQUI}/assets/iconos/lista.json"))
for v in glob.glob(f"{AQUI}/assets/iconos/*.webp"): os.remove(v)
for x in lista:
    n = x["id"]
    if n == "simbolo": im = simbolo
    elif n == "sxita": im = Image.open(f"{AQUI}/assets/icon-sxita-fg.png").convert("RGBA")
    else: im = Image.open(glob.glob(f"{sys.argv[1]}/{n}.png")[0]).convert("RGBA")
    armar(im).save(f"{AQUI}/assets/iconos/{n}.webp", quality=90, method=6)
# Ícono de siempre: el símbolo con el sello, también en PNG para Expo.
s = armar(simbolo).resize((1024, 1024), Image.LANCZOS); s.save(f"{AQUI}/assets/icon-launcher-fg.png", optimize=True)
print(len(lista))
