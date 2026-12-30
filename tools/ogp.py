"""シェア用画像 img/ogp.jpg（1200×630・全言語共通なので文字は入れない）を素材から合成する。
pip install pillow && python tools/ogp.py"""
from PIL import Image, ImageDraw, ImageFilter
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
im = lambda n: Image.open(f'{R}/img/{n}.webp').convert('RGBA')
W, H = 1200, 630
VIEW, TOP = 760, 305               # 画面の幅（ゲーム単位）と、台の上面から画面上端までの高さ
k = 2 * W / VIEW                   # 2 倍で描いて縮める
X = lambda x: x * k + W
Y = lambda y: (y + TOP) * k
v, h = VIEW / 2, VIEW * H / W
out = im('bg').crop((round(1200 - v), round(980 - TOP), round(1200 + v), round(980 - TOP + h))).resize((W * 2, H * 2), Image.LANCZOS)

def put(i, x, y, w, h):
    out.alpha_composite(i.resize((round(w * k), round(h * k)), Image.LANCZOS), (round(X(x)), round(Y(y))))
def shade(x, y, w, h):
    s = Image.new('RGBA', out.size, (38, 20, 8, 0)); a = Image.new('L', out.size, 0)
    ImageDraw.Draw(a).ellipse((X(x - w / 2), Y(y - h / 2), X(x + w / 2), Y(y + h / 2)), fill=135)
    s.putalpha(a.filter(ImageFilter.GaussianBlur(3 * k))); out.alpha_composite(s)

put(im('stand').crop((0, 0, 1140, min(630, int((h - TOP + 60) * 3)))), -190, -60, 380, min(210, int((h - TOP + 60) * 3) / 3))
y = 0
# 少しだけずらして、積み上げるゲームだと分かるようにする
for i, (w, n, x) in enumerate(((150, 150, 0), (134, 130, 5), (118, 130, -5), (104, 108, 4), (90, 84, -2))):
    t = 24 + w * .14
    shade(x, y - 2, w * (.98 if i == 0 else .88), 14 if i == 0 else 9)
    put(im(f'mochi{n}'), x - w * .56, y - t / 2 - t * .72, w * 1.12, t * 1.44); y -= t
shade(0, y - 1, 44, 8); put(im('daidai'), -40, y - 23.25 - 46, 80, 80)
out.convert('RGB').resize((W, H), Image.LANCZOS).save(f'{R}/img/ogp.jpg', quality=90, optimize=True, progressive=True)
