"""アイコンを作る（img/ のレンダリング画像を合成）。  pip install pillow && python tools/icons.py
ストア用 512 と、アダプティブアイコンの背景用の 1 枚絵。前景は透明にする。"""
from PIL import Image, ImageDraw, ImageFilter
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
im = lambda n: Image.open(f'{R}/img/{n}.webp').convert('RGBA')
bg, stand, M150, M108, orange = im('bg'), im('stand'), im('mochi150'), im('mochi108'), im('daidai')

def scene(size, view, cy):
    """view: 画面の幅（ゲーム単位） / cy: 画面中央の高さ（台の上面が 0、上がプラス）"""
    n = size * 2; k = n / view
    X = lambda x: x * k + n / 2
    Y = lambda y: (y + cy) * k + n / 2
    v = view / 2
    out = bg.crop((round(1200 - v), round(980 - cy - v), round(1200 + v), round(980 - cy + v))).resize((n, n), Image.LANCZOS)
    def put(i, x, y, w, h):
        out.alpha_composite(i.resize((round(w * k), round(h * k)), Image.LANCZOS), (round(X(x)), round(Y(y)))) if X(x) >= 0 else \
            out.alpha_composite(i.resize((round(w * k), round(h * k)), Image.LANCZOS).crop((round(-X(x)), 0, round(-X(x)) + n, round(h * k))), (0, round(Y(y))))
    def shade(y, w, h):
        s = Image.new('RGBA', (n, n), (38, 20, 8, 0)); a = Image.new('L', (n, n), 0)
        ImageDraw.Draw(a).ellipse((X(-w / 2), Y(y - h / 2), X(w / 2), Y(y + h / 2)), fill=135)
        s.putalpha(a.filter(ImageFilter.GaussianBlur(3 * k))); out.alpha_composite(s)
    put(stand, -190, -60, 380, 210)
    y = 0
    for i, (p, w) in enumerate(((M150, 150), (M108, 108))):
        h = 24 + w * .14; shade(y - 2, w * (.98 if i == 0 else .9), 14 if i == 0 else 9)
        put(p, -w * .56, y - h / 2 - h * .72, w * 1.12, h * 1.44); y -= h
    shade(y - 1, 44, 8); put(orange, -40, y - 23.25 - 46, 80, 80)
    return out.convert('RGB').resize((size, size), Image.LANCZOS)

def save(i, p): os.makedirs(os.path.dirname(p), exist_ok=True); i.save(p, optimize=True)
full = scene(1024, 236, 52)               # ストア用・古い Android 用
adapt = scene(1024, 236 / .70, 46)        # アダプティブ用（外側は切り取られる）
save(full.resize((512, 512), Image.LANCZOS), f'{R}/docs/store/play/icon-512.png')
save(full, f'{R}/assets/icon-only.png'); save(adapt, f'{R}/assets/icon-background.png')
save(full.resize((192, 192), Image.LANCZOS), f'{R}/img/icon.png')
RES = f'{R}/android/app/src/main/res/'
for d, q in dict(ldpi=.75, mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    a, b = round(48 * q), round(108 * q); D = f'{RES}mipmap-{d}/'
    def cut(rad):
        m = Image.new('L', (a * 4, a * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, a * 4 - 1, a * 4 - 1), rad * a * 4, fill=255)
        i = full.resize((a, a), Image.LANCZOS).convert('RGBA'); i.putalpha(m.resize((a, a), Image.LANCZOS)); return i
    save(cut(.18), D + 'ic_launcher.png'); save(cut(.5), D + 'ic_launcher_round.png')
    save(adapt.resize((b, b), Image.LANCZOS), D + 'ic_launcher_background.png')
    save(Image.new('RGBA', (b, b), (0, 0, 0, 0)), D + 'ic_launcher_foreground.png')
