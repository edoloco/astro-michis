"""Genera los iconos y la pantalla de carga de Android a partir de www/img.
Uso: python3 scripts/iconos_android.py  (desde la raíz del repo, tras `npx cap add android`)"""
import glob
from PIL import Image

RES = 'android/app/src/main/res'
FONDO = (38, 43, 91, 255)
icono = Image.open('www/img/icono.png').convert('RGBA')
titulo = Image.open('www/img/titulo.png').convert('RGBA')

for f in glob.glob(f'{RES}/mipmap-*/ic_launcher*.png'):
    w, h = Image.open(f).size
    if f.endswith('_foreground.png'):
        # el contenido debe quedar en el 66% central del icono adaptable
        lienzo = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        lado = int(w * 0.66)
        lienzo.paste(icono.resize((lado, lado), Image.NEAREST), ((w - lado) // 2, (h - lado) // 2))
        lienzo.save(f)
    else:
        icono.resize((w, h), Image.NEAREST).save(f)

for f in glob.glob(f'{RES}/drawable*/splash.png'):
    w, h = Image.open(f).size
    lienzo = Image.new('RGBA', (w, h), FONDO)
    esc = max(1, min(w // titulo.width, h // titulo.height))
    t = titulo.resize((titulo.width * esc, titulo.height * esc), Image.NEAREST)
    lienzo.paste(t, ((w - t.width) // 2, (h - t.height) // 2))
    lienzo.save(f)
print('iconos y splash listos')
