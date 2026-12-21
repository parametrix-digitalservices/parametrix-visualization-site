# Distracted Death Race - 1987 Brougham-style interior shell for the game.
# Run inside 3ds Max (Scripting > Run Script, or the MCP bridge). Builds the dash,
# gauge binnacle, vents, woodgrain, A-pillars, header, visors, mirror, doors,
# seat, floor, cowl, hood, fenders and hood ornament, then exports a GLB.
# Coordinates in the comments are the game's (three.js): x right, y up, z back.
# Max is Z-up, so P() converts: max = (x, -z, y).
import math, os
from pymxs import runtime as rt

OUT_DIR = os.path.join(os.path.expanduser('~'), 'Documents', 'DDR-assets')
GLB = os.path.join(OUT_DIR, 'car_interior.glb')
MAXF = os.path.join(OUT_DIR, 'ddr_car_interior.max')

def P(x, y, z):
    return rt.Point3(x, -z, y)

MATS = {}
def mat(name, col, rough=.7, metal=0.):
    if name not in MATS:
        m = rt.PhysicalMaterial(name=name)
        m.base_color = rt.Color(*col)
        m.roughness = rough
        m.metalness = metal
        MATS[name] = m
    return MATS[name]

def M(name):
    return {
        'vinyl_dash': mat('vinyl_dash', (70, 28, 30)),
        'vinyl_trim': mat('vinyl_trim', (96, 36, 38)),
        'velour': mat('velour', (120, 40, 48), .95),
        'wood': mat('wood', (120, 70, 38), .5),
        'chrome': mat('chrome', (210, 210, 205), .2, 1.),
        'black_plastic': mat('black_plastic', (22, 20, 20), .6),
        'carpet': mat('carpet', (70, 26, 30), 1.),
        'headliner': mat('headliner', (170, 150, 125), .95),
        'paint': mat('paint', (140, 52, 36), .45),
        'gauge_face': mat('gauge_face', (14, 14, 16), .4),
        'mirror_glass': mat('mirror_glass', (160, 165, 170), .05, 1.),
    }[name]

# --- rotation helpers (three.js Euler XYZ -> Max transform)
def rot3(rx, ry, rz):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    Rx = [[1, 0, 0], [0, cx, -sx], [0, sx, cx]]
    Ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]
    Rz = [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]
    mm = lambda A, B: [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
    return mm(mm(Rx, Ry), Rz)

def xform(obj, pos, r=(0, 0, 0)):
    """Place obj (pivot already at its centre, built in Max local axes = three axes mapped) at three pos/rot."""
    R = rot3(*r)
    C = [[1, 0, 0], [0, 0, -1], [0, 1, 0]]          # three -> max
    Ct = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]
    mm = lambda A, B: [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
    Mx = mm(mm(C, R), Ct)
    col = lambda j: rt.Point3(Mx[0][j], Mx[1][j], Mx[2][j])
    obj.transform = rt.Matrix3(col(0), col(1), col(2), P(*pos))

def box(name, w, h, d, pos, mtl, r=(0, 0, 0), fillet=0.):
    """w along x, h along y (up), d along z (back), centred at pos."""
    if fillet > 0:
        o = rt.ChamferBox(width=w, length=d, height=h, fillet=fillet)
        o.Fillet_Segments = 3
    else:
        o = rt.Box(width=w, length=d, height=h)
    o.name = name
    rt.CenterPivot(o)
    o.objectoffsetpos = rt.Point3(0, 0, -h / 2.)
    xform(o, pos, r)
    o.material = M(mtl)
    return o

def cyl(name, rad, h, pos, mtl, r=(0, 0, 0), sides=16):
    """cylinder along three y, centred at pos"""
    o = rt.Cylinder(radius=rad, height=h, sides=sides, heightsegs=1)
    o.name = name
    o.objectoffsetpos = rt.Point3(0, 0, -h / 2.)
    xform(o, pos, r)
    o.material = M(mtl)
    return o

def torus(name, r1, r2, pos, mtl, r=(0, 0, 0)):
    """ring lying in three xz plane (normal +y) before rotation"""
    o = rt.Torus(radius1=r1, radius2=r2, segs=32, sides=8)
    o.name = name
    xform(o, pos, r)
    o.material = M(mtl)
    return o

def profile(name, pts, x0, x1, mtl, smooth=(), steps=5):
    """closed (z, y) profile extruded along x from x0 to x1"""
    ss = rt.SplineShape(name=name)
    rt.addNewSpline(ss)
    for i, (z, y) in enumerate(pts):
        kt = rt.Name('smooth') if i in smooth else rt.Name('corner')
        rt.addKnot(ss, 1, kt, rt.Name('curve'), rt.Point3(-z, y, 0))
    rt.close(ss, 1)
    ss.steps = steps
    rt.updateShape(ss)
    rt.addModifier(ss, rt.Extrude(amount=x1 - x0, segs=1))
    rt.convertToPoly(ss)
    ss.transform = rt.Matrix3(rt.Point3(0, 1, 0), rt.Point3(0, 0, 1), rt.Point3(1, 0, 0), rt.Point3(x0, 0, 0))
    ss.material = M(mtl)
    return ss

def build():
    rt.resetMaxFile(rt.Name('noPrompt'))
    rt.units.SystemType = rt.Name('meters')
    MATS.clear()
    made = []
    # ---- dashboard
    made.append(profile('dash_main', [(-.50, .56), (-.545, .68), (-.565, .80), (-.575, .885), (-.598, .932), (-.64, .958),
                                      (-.75, .970), (-.90, .968), (-1.00, .960), (-1.02, .93), (-1.02, .56)],
                        -.95, .95, 'vinyl_dash', smooth=(1, 2, 3, 4, 5, 6, 7, 8)))
    made.append(profile('dash_lower', [(-.47, .46), (-.50, .56), (-1.02, .56), (-1.02, .46)], -.95, .95, 'vinyl_trim', smooth=()))
    made.append(profile('binnacle', [(-.588, .84), (-.592, 1.02), (-.552, 1.032), (-.545, 1.048), (-.57, 1.062), (-.68, 1.062), (-.80, 1.0), (-.80, .84)],
                        -.63, -.09, 'vinyl_dash', smooth=(3, 4, 5, 6)))
    made.append(box('gauge_panel', .5, .17, .012, (-.36, .945, -.585), 'black_plastic', r=(-.04, 0, 0)))
    made.append(torus('speedo_bezel', .075, .006, (-.36, .95, -.557), 'chrome', r=(math.pi / 2 - .34, 0, 0)))
    for i, gx in enumerate((-.535, -.185)):
        made.append(cyl('gauge_%d' % i, .042, .008, (gx, .935, -.578), 'gauge_face', r=(math.pi / 2 - .34, 0, 0), sides=24))
        made.append(torus('gauge_bezel_%d' % i, .045, .004, (gx, .935, -.574), 'chrome', r=(math.pi / 2 - .34, 0, 0)))
    # vents: dark recess + slats
    for name, vx, vy, vw in (('vent_l', -.79, .895, .2), ('vent_c1', -.13, .918, .15), ('vent_c2', .05, .918, .15), ('vent_r', .79, .895, .2)):
        made.append(box(name, vw, .06, .03, (vx, vy, -.585), 'black_plastic', r=(-.3, 0, 0), fillet=.006))
        for k in range(3):
            made.append(box('%s_slat%d' % (name, k), vw - .02, .006, .025, (vx, vy - .018 + k * .018, -.572 - k * .005), 'chrome', r=(-.3, 0, 0)))
    # glovebox, woodgrain, chrome strip, defroster
    made.append(box('glovebox', .56, .12, .02, (.52, .765, -.553), 'vinyl_trim', r=(-.12, 0, 0), fillet=.008))
    made.append(box('glovebox_wood', .54, .035, .006, (.52, .80, -.542), 'wood', r=(-.12, 0, 0)))
    made.append(cyl('glovebox_latch', .012, .012, (.52, .745, -.54), 'chrome', r=(math.pi / 2, 0, 0)))
    made.append(box('wood_l', .30, .042, .008, (-.80, .845, -.569), 'wood', r=(-.1, 0, 0)))
    made.append(box('wood_r', .62, .042, .008, (.48, .842, -.566), 'wood', r=(-.1, 0, 0)))
    made.append(cyl('dash_chrome', .0045, 1.9, (0, .934, -.601), 'chrome', r=(0, 0, math.pi / 2), sides=8))
    made.append(box('defrost', 1.4, .006, .06, (0, .97, -.92), 'black_plastic'))
    # ---- cowl, hood, fenders, ornament (outside the glass)
    made.append(profile('cowl', [(-1.0, .962), (-1.13, .905), (-1.13, .86), (-1.0, .90)], -.88, .88, 'black_plastic'))
    hood = rt.Plane(width=1.72, length=1.65, widthsegs=24, lengthsegs=16)
    hood.name = 'hood'
    rt.convertToPoly(hood)
    nv = rt.polyop.getNumVerts(hood)
    for i in range(1, nv + 1):
        v = rt.polyop.getVert(hood, i)
        x = v.x
        z = -1.13 - (v.y + .825)            # plane y -.825..+.825 -> three z -1.13..-2.78
        t = (-1.13 - z) / 1.65
        y = .895 - t * .085
        y += .018 * math.exp(-(x * x) / .004)          # centre crease
        y -= .045 * max(0., (abs(x) - .70) / .16) ** 2  # rolls down at the edges
        y -= .025 * max(0., (t - .9) / .1) ** 2          # front edge
        rt.polyop.setVert(hood, i, P(x, y, z))
    hood.material = M('paint')
    made.append(hood)
    for sx in (-1, 1):
        made.append(box('fender_%d' % sx, .12, .06, 1.62, (sx * .905, .865, -1.95), 'paint', r=(-.052, 0, 0), fillet=.025))
        made.append(cyl('fender_chrome_%d' % sx, .006, 1.4, (sx * .905, .898, -2.0), 'chrome', r=(math.pi / 2 - .052, 0, 0), sides=8))
    made.append(box('orn_base', .05, .02, .07, (0, .843, -2.62), 'chrome', fillet=.008))
    made.append(cyl('orn_post', .005, .05, (0, .87, -2.62), 'chrome', sides=8))
    made.append(torus('orn_ring', .032, .005, (0, .926, -2.62), 'chrome', r=(math.pi / 2, 0, 0)))
    made.append(box('orn_crest', .022, .04, .006, (0, .926, -2.62), 'chrome', fillet=.004))
    # ---- A-pillars, header, headliner, visors, mirror
    for sx in (-1, 1):
        a = (sx * .885, .965, -1.0)
        b = (sx * .862, 1.448, -.20)
        mid = tuple((a[i] + b[i]) / 2 for i in range(3))
        L = math.dist(a, b)
        made.append(box('a_pillar_%d' % sx, .075, L, .065, mid, 'vinyl_dash', r=(1.031, 0, 0), fillet=.02))
        made.append(box('b_pillar_%d' % sx, .07, .42, .09, (sx * .9, 1.28, .56), 'vinyl_trim', fillet=.015))
    made.append(box('header', 1.8, .05, .09, (0, 1.452, -.205), 'vinyl_dash', fillet=.015))
    made.append(box('headliner', 1.9, .03, .82, (0, 1.485, .2), 'headliner', fillet=.01))
    made.append(box('dome_light', .14, .02, .08, (0, 1.465, .25), 'black_plastic', fillet=.006))
    for sx in (-1, 1):
        made.append(box('visor_%d' % sx, .5, .025, .17, (sx * .37, 1.452, -.07), 'headliner', r=(-.12, 0, 0), fillet=.01))
    made.append(cyl('mirror_stem', .007, .05, (-.05, 1.425, -.205), 'black_plastic', r=(.3, 0, 0), sides=8))
    made.append(box('mirror', .25, .065, .035, (-.05, 1.385, -.215), 'black_plastic', r=(-.1, .12, 0), fillet=.012))
    made.append(box('mirror_glass', .23, .05, .004, (-.051, 1.385, -.197), 'mirror_glass', r=(-.1, .12, 0)))
    # ---- doors
    for sx in (-1, 1):
        made.append(box('door_%d' % sx, .04, .95, 1.3, (sx * .945, .605, -.1), 'vinyl_trim'))
        made.append(box('kick_%d' % sx, .05, .5, .35, (sx * .93, .4, -.85), 'vinyl_trim'))
        made.append(box('door_insert_%d' % sx, .012, .3, 1.0, (sx * .922, .73, -.05), 'velour', fillet=.004))
        made.append(box('door_wood_%d' % sx, .01, .045, 1.15, (sx * .921, .945, -.1), 'wood'))
        made.append(box('armrest_%d' % sx, .09, .06, .52, (sx * .88, .80, .2), 'vinyl_trim', fillet=.02))
        made.append(box('sill_%d' % sx, .08, .035, 1.3, (sx * .925, 1.085, -.1), 'vinyl_dash', fillet=.01))
        made.append(cyl('sill_chrome_%d' % sx, .006, 1.3, (sx * .91, 1.10, -.1), 'chrome', r=(math.pi / 2, 0, 0), sides=8))
        made.append(box('door_pull_%d' % sx, .025, .03, .12, (sx * .905, .93, -.35), 'chrome', fillet=.008))
        made.append(cyl('crank_hub_%d' % sx, .018, .02, (sx * .913, .87, .12), 'chrome', r=(0, 0, math.pi / 2)))
        made.append(box('crank_arm_%d' % sx, .012, .012, .09, (sx * .90, .87, .16), 'chrome'))
        made.append(cyl('crank_knob_%d' % sx, .01, .04, (sx * .885, .87, .2), 'black_plastic', r=(0, 0, math.pi / 2)))
        made.append(cyl('lock_knob_%d' % sx, .006, .03, (sx * .925, 1.115, .32), 'chrome', sides=8))
    # ---- floor, seat, pedals
    made.append(box('carpet', 1.86, .03, 1.6, (0, .165, -.2), 'carpet'))
    made.append(box('tunnel', .36, .14, 1.3, (0, .24, -.3), 'carpet', fillet=.05))
    made.append(box('seat_cushion', 1.76, .16, .55, (0, .45, .2), 'velour', r=(-.06, 0, 0), fillet=.05))
    made.append(box('seat_back', 1.76, .62, .14, (0, .80, .5), 'velour', r=(.22, 0, 0), fillet=.05))
    for k in range(5):
        made.append(box('seat_pleat_%d' % k, 1.7, .012, .5, (0, .535 - .0, .02 + k * .1), 'velour', r=(-.06, 0, 0), fillet=.005))
    made.append(box('gas_pedal', .07, .11, .015, (-.22, .27, -.86), 'black_plastic', r=(-.55, 0, 0), fillet=.005))
    made.append(box('brake_arm', .015, .26, .015, (-.48, .45, -.82), 'chrome', r=(.2, 0, 0)))
    # UVs: box mapping at 0.4 m so tiling textures line up
    for o in made:
        rt.addModifier(o, rt.Uvwmap(maptype=4, length=.4, width=.4, height=.4))
        rt.convertToPoly(o)
    return made

def export(objs):
    rt.select(objs)
    rt.exportFile(GLB, rt.Name('noPrompt'), selectedOnly=True, using=rt.GLTF_Export)
    rt.saveMaxFile(MAXF, quiet=True)
    return os.path.exists(GLB), os.path.getsize(GLB) if os.path.exists(GLB) else 0

if __name__ == '__main__':
    print(export(build()))
