"""鏡餅と床の間を Blender (Cycles) でレンダリングする。
  pip install bpy pillow
  python tools/render.py <出力先> <名前...>   名前: bg stand daidai mochi84 mochi108 mochi130 mochi150
単位: 1 BU = ゲーム内 100。三方の上面が z=0。"""
import bpy, math, sys, random
from mathutils import Vector, noise, Matrix

OUT, NAMES = sys.argv[1], sys.argv[2:]
Q = 1.0
ELEV = math.radians(9)
random.seed(4)

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, rough=.5, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m

def bump(m, scale, strength, dist=.01, stretch=(1, 1, 1), detail=6):
    t = m.node_tree; n, l = t.nodes, t.links
    c = n.new('ShaderNodeTexCoord'); p = n.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = stretch
    z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = scale; z.inputs['Detail'].default_value = detail
    u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = strength; u.inputs['Distance'].default_value = dist
    l.new(c.outputs['Object'], p.inputs[0]); l.new(p.outputs[0], z.inputs['Vector'])
    l.new(z.outputs[0], u.inputs['Height']); l.new(u.outputs[0], n['Principled BSDF'].inputs['Normal'])
    return z

def tint(m, a, b, scale, stretch, detail=8, dist=0., lo=.35, hi=.65):
    """ノイズで 2 色を混ぜる（木目・土壁）"""
    t = m.node_tree; n, l = t.nodes, t.links
    c = n.new('ShaderNodeTexCoord'); p = n.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = stretch
    z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = scale
    z.inputs['Detail'].default_value = detail; z.inputs['Distortion'].default_value = dist
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    e[0].position, e[1].position = lo, hi; e[0].color, e[1].color = (*a, 1), (*b, 1)
    l.new(c.outputs['Object'], p.inputs[0]); l.new(p.outputs[0], z.inputs['Vector'])
    l.new(z.outputs[0], r.inputs[0]); l.new(r.outputs[0], n['Principled BSDF'].inputs['Base Color'])

def mesh(name, verts, faces, m, smooth=True):
    d = bpy.data.meshes.new(name); d.from_pydata(verts, [], faces); d.update()
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o)
    d.materials.append(m)
    if smooth: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    return o

def lathe(name, prof, m, seg=128, wob=0., freq=1.6, seed=0):
    vs, fs = [], []
    for r, z in prof:
        for i in range(seg):
            a = i / seg * math.tau; v = Vector((r * math.cos(a), r * math.sin(a), z))
            if wob:
                k = noise.noise(v * freq + Vector((seed, seed * 2, 0)))
                v *= 1 + wob * k * min(1, r * 6)
            vs.append(v)
    for j in range(len(prof) - 1):
        for i in range(seg):
            k = (i + 1) % seg
            fs.append((j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i))
    return mesh(name, vs, fs, m)

def box(name, x0, x1, y0, y1, z0, z1, m, bevel=.006):
    vs = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = mesh(name, vs, fs, m, False)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3
    return o

# ---------- もの ----------
def mochi(w, seed):
    h = (24 + w * .14) / 100; r = w / 200
    m = mat('mochi', (.96, .935, .875), .46, Subsurface_Weight=.5, Subsurface_Scale=.09, Coat_Weight=.08, Coat_Roughness=.45)
    m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (1, .75, .55)
    bump(m, 14, .16, .03)
    prof = []
    N = 72
    for i in range(N + 1):
        a = -math.pi / 2 + math.pi * i / N
        c, s = math.cos(a), math.sin(a)
        # 自重で下ぶくれした、角の丸い扁平な形
        rr = r * abs(c) ** (.74 if s > 0 else .50)
        z = h / 2 * math.copysign(abs(s) ** (.92 if s > 0 else .80), s) - .035 * h * (1 - s * s)
        prof.append((max(rr, 1e-4), z))
    lathe('mochi', prof, m, 160, .035, 1.7, seed)

def leaf(cx, cz, ang, L, m, y=0, bend=.3):
    vs, fs = [], []; n = 24
    for i in range(n + 1):
        t = i / n; hw = L * .24 * math.sin(math.pi * t ** .8) ** .8 if 0 < t < 1 else .001
        for j, s in enumerate((-1, -.5, 0, .5, 1)):
            x, yy = L * t, s * hw
            z = abs(s) * hw * .35 - bend * L * t * t + .008 * math.sin(t * 22) * abs(s)
            vs.append((x, yy, z))
    for i in range(n):
        for j in range(4):
            a = i * 5 + j; fs.append((a, a + 1, a + 6, a + 5))
    o = mesh('leaf', vs, fs, m)
    o.location = (cx, y, cz); o.rotation_euler = ang
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .004
    return o

def daidai():
    r = .25
    m = mat('rind', (.90, .24, .012), .34, Subsurface_Weight=.12, Subsurface_Scale=.03, Coat_Weight=.25, Coat_Roughness=.3)
    tint(m, (.80, .17, .008), (.95, .30, .018), 3, (1, 1, 1))
    t = m.node_tree; n, l = t.nodes, t.links
    c = n.new('ShaderNodeTexCoord'); v = n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 42
    q = n.new('ShaderNodeMapRange'); q.inputs['From Max'].default_value = .5
    u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .32; u.inputs['Distance'].default_value = .006
    l.new(c.outputs['Object'], v.inputs['Vector']); l.new(v.outputs['Distance'], q.inputs[0])
    l.new(q.outputs[0], u.inputs['Height']); l.new(u.outputs[0], n['Principled BSDF'].inputs['Normal'])
    prof = []
    for i in range(97):
        a = -math.pi / 2 + math.pi * i / 96
        z = r * .93 * math.sin(a); rr = r * math.cos(a)
        if a > 0: z -= .03 * math.exp(-(rr / .05) ** 2)
        prof.append((max(rr, 1e-4), z))
    lathe('daidai', prof, m, 160, .03, 5, 3)
    g = mat('calyx', (.16, .24, .06), .7); top = r * .93 - .025
    vs = [(0, 0, top + .014)]
    for i in range(40):
        a = i / 40 * math.tau; q = .042 + .02 * abs(math.cos(a * 2.5))
        vs.append((q * math.cos(a), q * math.sin(a), top + .012))
    o = mesh('calyx', vs, [(0, i + 1, (i + 1) % 40 + 1) for i in range(40)], g)
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .012
    st = mat('stem', (.13, .15, .05), .75)
    lathe('stem', [(.0001, top), (.014, top), (.011, top + .06), (.013, top + .085), (.0001, top + .087)], st, 24)
    lf = mat('leaf', (.035, .13, .02), .32, Coat_Weight=.3)
    tint(lf, (.025, .10, .015), (.06, .19, .03), 5, (1, 1, 1))
    leaf(.0, top + .05, (.5, -.25, -.35), .34, lf, -.01, .35)
    leaf(.0, top + .05, (.35, -.5, 2.7), .25, lf, .0, .3)

def fern(side, m):
    """裏白。中軸の両側に羽片が並ぶ"""
    vs, fs = [], []
    n = 26; L = 1.02
    def spine(t):
        x = side * (.36 + L * t); return Vector((x, -.62 - .22 * t, .075 - .75 * max(0, t - .42) ** 1.5))
    for i in range(n):
        t = i / n; p = spine(t); d = (spine(t + .02) - p).normalized()
        l = .40 * math.sin(math.pi * min(1, .22 + .80 * t)) ** .8 + .015
        for s in (-1, 1):
            out = (Vector((0, s * .92, -.12 - (.35 if s < 0 else .0))) + d * .42).normalized()
            w = d * .0165
            k = 14
            base = len(vs)
            for j in range(k + 1):
                u = j / k; q = p + out * l * u + Vector((0, 0, -.09 * u * u))
                hw = (1 - u ** 2.2) * (1 + .28 * (j % 2)) + .03
                vs += [q - w * hw, q + Vector((0, 0, .004)), q + w * hw]
            for j in range(k):
                a = base + j * 3
                fs += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    mesh('fern', vs, fs, m)
    b = len(vs); rod = []
    c = bpy.data.curves.new('r', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .006
    sp = c.splines.new('POLY'); sp.points.add(20)
    for i in range(21): sp.points[i].co = (*spine(i / 21), 1)
    o = bpy.data.objects.new('r', c); bpy.context.collection.objects.link(o); c.materials.append(m)

def shide(x, y, z, m, flip=1):
    """紙垂。互い違いに折り下げた白い紙"""
    s = .125; hh = .15
    for i in range(4):
        x0 = x + flip * i * s * .42; z0 = z - i * hh * .86
        yy = y - .010 * (i % 2) - i * .006
        vs = [(x0, yy, z0), (x0 + flip * s, yy - .012, z0 - .012), (x0 + flip * s, yy - .02, z0 - hh - .012), (x0, yy - .004, z0 - hh)]
        o = mesh('shide', vs, [(0, 1, 2, 3)], m, False)
        t = o.modifiers.new('s', 'SOLIDIFY'); t.thickness = .003

def panel(name, w, z0, z1, y, th, m, hole=True):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = th / 2; c.bevel_depth = .003
    def poly(pts):
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
    poly([(-w, z0), (w, z0), (w, z1), (-w, z1)])
    if hole:   # 眼象（宝珠形の透かし）
        cz = (z0 + z1) / 2 - .02; pts = []
        for i in range(64):
            a = i / 64 * math.tau - math.pi / 2; q = .125
            px, pz = q * 1.12 * math.cos(a), q * math.sin(a)
            if math.sin(a) > 0: pz += .085 * math.exp(-(px / .042) ** 2) * math.sin(a)
            pts.append((px, cz + pz))
        poly(pts[::-1])
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); c.materials.append(m)
    o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0)
    return o

def sanpo():
    hin = mat('hinoki', (.72, .50, .29), .48)
    tint(hin, (.62, .39, .20), (.80, .59, .36), 2.2, (.5, 5, 9), 9, .5, .3, .7); bump(hin, 9, .12, .006, (.5, 6, 14))
    W = 1.0
    # 折敷（盆）: 低い縁をめぐらせる
    box('tray', -W, W, -W, W, -.17, -.12, hin)
    for s in (-1, 1):
        box('rx', s * W - .02, s * W + .02, -W - .02, W + .02, -.17, -.025, hin)
        box('ry', -W - .02, W + .02, s * W - .02, s * W + .02, -.17, -.025, hin)
    # 胴
    b = .66
    for s in (-1, 1): panel('p', b, -.70, -.17, s * b, .035, hin)
    for s in (-1, 1): box('q', s * b - .018, s * b + .018, -b, b, -.70, -.17, hin)
    for s in (-1, 1):
        box('f', -b - .03, b + .03, s * b - .035, s * b + .035, -.74, -.69, hin)
        box('f', s * b - .035, s * b + .035, -b, b, -.74, -.69, hin)
    # 四方紅: 紅で縁どった和紙。盆の縁から前に角を垂らす
    pap = mat('washi', (.90, .885, .85), .85, Subsurface_Weight=.1, Subsurface_Scale=.02); bump(pap, 60, .12, .004)
    red = mat('beni', (.62, .018, .016), .8); bump(red, 60, .12, .004)
    box('pad', -.93, .93, -.93, .93, -.12, -.014, pap, .02)
    def sheet(k, m, dz, drop, inner=0):
        pts = [Vector((-k, -.9)), Vector((k, -.9))]
        vs, fs = [], []; n = 40; rows = 40
        for i in range(rows + 1):
            v = i / rows
            for j in range(n + 1):
                u = j / n * 2 - 1
                # 上面は四角、縁を越えて三角に垂れる
                s = v * 1.60
                if s < .70: x, y, z = u * k, -.35 - s, dz
                else:
                    d = s - .70; hw = k * (1 - d / .90)
                    x = u * max(hw, 0)
                    c = min(d, .06) / .06
                    y = -1.05 - .012 * c; z = dz - d * drop / .90
                vs.append((x, y - (.004 if inner else 0), z))
        for i in range(rows):
            for j in range(n):
                a = i * (n + 1) + j; fs.append((a, a + 1, a + n + 2, a + n + 1))
        mesh('sheet', vs, fs, m)
    sheet(.95, red, -.008, .40); sheet(.84, pap, -.004, .345, 1)
    fr = mat('urajiro', (.10, .20, .06), .5)
    tint(fr, (.07, .16, .045), (.20, .29, .10), 6, (1, 1, 1))
    fern(1, fr); fern(-1, fr)
    sh = mat('shide', (.92, .91, .89), .8, Subsurface_Weight=.1, Subsurface_Scale=.01)
    shide(.70, -1.12, -.01, sh, 1); shide(-.70, -1.12, -.01, sh, -1)

def room():
    wall = mat('juraku', (.30, .22, .13), .95)
    tint(wall, (.235, .165, .092), (.315, .228, .135), 2.2, (1, 1, 1), 12, 0, .3, .7); bump(wall, 55, .35, .012, detail=10)
    box('wall', -16, 16, 2.6, 2.8, -3, 14, wall, 0)
    fl = mat('tokoita', (.2, .08, .03), .2, Coat_Weight=.5, Coat_Roughness=.12)
    tint(fl, (.055, .019, .007), (.21, .085, .032), 1.5, (.35, 5, 1), 10, 1.4, .3, .72)
    box('toko', -16, 16, -2.2, 2.7, -.80, -.74, fl, .01)
    bk = mat('urushi', (.008, .006, .006), .12, Coat_Weight=1, Coat_Roughness=.04)
    box('kamachi', -16, 16, -2.45, -2.2, -1.35, -.735, bk, .03)
    ta = mat('tatami', (.52, .44, .22), .8)
    tint(ta, (.42, .37, .17), (.60, .52, .28), 4, (.6, 26, 1), 6)
    t = ta.node_tree; n, l = t.nodes, t.links
    c = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexWave'); w.bands_direction = 'Y'; w.inputs['Scale'].default_value = 7
    u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .5; u.inputs['Distance'].default_value = .02
    l.new(c.outputs['Object'], w.inputs['Vector']); l.new(w.outputs[0], u.inputs['Height']); l.new(u.outputs[0], n['Principled BSDF'].inputs['Normal'])
    box('tatami', -16, 16, -34, -2.45, -1.5, -1.38, ta, 0)
    heri = mat('heri', (.02, .035, .025), .7); box('heri', -16, 16, -4.2, -3.2, -1.39, -1.372, heri, 0)
    # 床柱（磨き丸太）と、左の明かり障子
    lg = mat('log', (.36, .17, .07), .28, Coat_Weight=.35, Coat_Roughness=.2)
    tint(lg, (.23, .095, .036), (.45, .23, .10), 1.6, (7, 7, .35), 9, .8, .3, .7)
    o = lathe('pillar', [(.36, -.75), (.355, 3), (.35, 7), (.345, 14)], lg, 96, .04, 1.1, 5); o.location = (4.3, 1.6, 0)
    wd = mat('kumiko', (.30, .16, .075), .5); tint(wd, (.22, .11, .05), (.38, .21, .10), 2, (6, 6, .5))
    sp = mat('shoji', (.9, .87, .8), .9); b = sp.node_tree.nodes['Principled BSDF']
    b.inputs['Emission Color'].default_value = (1, .86, .66, 1); b.inputs['Emission Strength'].default_value = 1.15
    box('paper', -12, -4.6, 1.9, 1.92, -.74, 14, sp, 0)
    box('stile', -4.75, -4.4, 1.6, 2.6, -.74, 14, wd, .02)
    x = -5.65
    while x > -12: box('v', x - .035, x + .035, 1.8, 1.9, -.74, 14, wd, .004); x -= .95
    z = .3
    while z < 14: box('h', -12, -4.6, 1.81, 1.9, z - .03, z + .03, wd, .004); z += 1.15
    # 日差しが格子ごしに壁へ落ちる
    gob = mat('gobo', (.02, .02, .02), 1)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 5.5; sun.angle = math.radians(.35); sun.color = (1, .80, .55)
    so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so)
    d = Vector((.75, .62, -.50)).normalized(); so.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    # 光線に垂直ではなく、壁と平行な面に置いた格子（カメラには写さない）
    k = 40; off = d * (-k / d.y)
    def g(x0, x1, z0, z1):
        o = box('g', x0 + off.x, x1 + off.x, 2.6 - k, 2.65 - k, z0 + off.z, z1 + off.z, gob, 0)
        o.visible_camera = False; o.visible_diffuse = False; o.visible_glossy = False
    X0, X1, Z0, Z1 = -2.4, 2.9, 1.5, 8.6
    g(-90, X0, -60, 60); g(X1, 90, -60, 60); g(X0, X1, -60, Z0); g(X0, X1, Z1, 60)
    for i in range(1, 5): xx = X0 + (X1 - X0) * i / 5; g(xx - .05, xx + .05, Z0, Z1)
    for i in range(1, 7): zz = Z0 + (Z1 - Z0) * i / 7; g(X0, X1, zz - .05, zz + .05)

def lights():
    def area(loc, to, size, e, col):
        a = bpy.data.lights.new('a', 'AREA'); a.energy = e; a.size = size; a.color = col
        o = bpy.data.objects.new('a', a); bpy.context.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
    area((-6, -5, 6), (0, 0, 0), 2.6, 900, (1, .93, .83))
    area((7, -6, 3), (0, 0, 1), 6, 80, (.80, .88, 1))
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .58, .54, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = .34

def shoot(name, x0, x1, z0, z1, ppu, samples, alpha):
    """画面座標（ゲーム単位）の矩形を撮る"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'
    W, H = x1 - x0, z1 - z0
    s.render.resolution_x, s.render.resolution_y = round(W * ppu * Q), round(H * ppu * Q)
    s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = .03; s.cycles.max_bounces = 6
    s.render.film_transparent = alpha
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .68
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(W, H) / 100; c.clip_end = 200
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); s.camera = o
    f = Vector((0, math.cos(ELEV), -math.sin(ELEV))); up = Vector((0, math.sin(ELEV), math.cos(ELEV)))
    o.rotation_euler = (math.pi / 2 - ELEV, 0, 0)
    o.location = Vector(((x0 + x1) / 200, 0, 0)) + up * ((z0 + z1) / 200) - f * 40
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'
    s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    for n in NAMES:
        base, _, q = n.partition('@'); Q = float(q or 1); smp = 20 if Q < 1 else 56
        clear(); lights()
        if base == 'bg': room(); sanpo(); shoot(base, -1200, 1200, -420, 980, 1, smp, False)
        elif base == 'stand': room(); sanpo(); shoot(base, -190, 190, -150, 60, 3, smp, False)
        elif base == 'daidai': daidai(); shoot(base, -40, 40, -34, 46, 4, smp, True)
        else:
            w = int(base[5:]); h = 24 + w * .14; mochi(w, w * .37)
            shoot(base, -w * .56, w * .56, -h * .72, h * .72, 3, smp, True)
