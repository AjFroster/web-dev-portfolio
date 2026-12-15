"""Greybox 3D assets for "The Send" climbing wall, built headless with Blender's Python module.

Run (from design/assets):
    LD_LIBRARY_PATH=~/.local/share/bpy-libs/root/usr/lib/x86_64-linux-gnu \
      ~/.local/share/bpy-env/bin/python build_assets.py

Writes build/*.glb and previews/*.png. Everything is procedural so it can be regenerated;
the final art pass happens in the Blender UI on top of these files.
"""
import math
import os
import random

import bpy
from mathutils import Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "build")
PREV = os.path.join(HERE, "previews")
os.makedirs(OUT, exist_ok=True)
os.makedirs(PREV, exist_ok=True)

CATEGORY = {  # matches mockups.html
    "hockey": "#4cc9f0", "ai": "#a77bf3", "tool": "#ff7a3d",
    "game": "#3ddc97", "web": "#c9ccd1", "school": "#f5c542",
}


def srgb(hexcol):
    h = hexcol.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*lin, 1.0)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, rough=0.7, metal=0.0, emit=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color) if isinstance(color, str) else color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = srgb(color)
        b.inputs["Emission Strength"].default_value = emit
    return m


def assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def export(path, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True,
        export_apply=True, export_animations=True, export_yup=True,
    )
    return os.path.getsize(path)


# ---------------------------------------------------------------- wall panels
def make_panel(name, angle_deg, w=2.4, h=2.4, t=0.06):
    """Plywood panel with a bevelled edge, tilted back by angle_deg (overhang)."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    p = bpy.context.object
    p.name = name
    p.scale = (w, t, h)
    bpy.ops.object.transform_apply(scale=True)
    bev = p.modifiers.new("bevel", "BEVEL")
    bev.width, bev.segments = 0.012, 2
    bpy.ops.object.modifier_apply(modifier="bevel")
    # T-nut grid as a shallow inset texture would be a normal map later; greybox: small studs.
    p.rotation_euler.x = math.radians(-angle_deg)
    assign(p, material("plywood", "#2a2520" if True else "#d8c39a", rough=0.85))
    return p


# ---------------------------------------------------------------- holds
HOLD_SHAPES = {
    #            radius, squash z, squash y(depth), noise, flat back
    "jug":      (0.11, 0.75, 0.65, 0.35, True),
    "crimp":    (0.08, 0.35, 0.40, 0.20, True),
    "sloper":   (0.15, 0.80, 0.45, 0.10, True),
    "pinch":    (0.09, 1.30, 0.70, 0.25, True),
    "pocket":   (0.10, 0.85, 0.55, 0.30, True),
    "volume":   (0.30, 0.90, 0.55, 0.00, True),
    "macro":    (0.22, 0.70, 0.60, 0.30, True),
}


def make_hold(kind, color="#c9ccd1", seed=1):
    r, sz, sy, noise, flat = HOLD_SHAPES[kind]
    if kind == "volume":
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=r, depth=r * 0.9)
        o = bpy.context.object
        o.rotation_euler.x = math.radians(-90)
        bpy.ops.object.transform_apply(rotation=True)
    else:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r)
        o = bpy.context.object
        rnd = random.Random(seed)
        for v in o.data.vertices:
            n = v.co.normalized()
            bump = 1 + noise * (math.sin(n.x * 5 + seed) * math.cos(n.z * 4 + seed * 0.7) * 0.5
                                + (rnd.random() - 0.5) * 0.25)
            v.co = n * r * bump
            v.co.z *= sz
            v.co.y *= sy
            if flat and v.co.y > 0:  # flat back against the wall (+Y is into the wall)
                v.co.y *= 0.15
        if kind == "pocket":  # carve a dent on the front face
            for v in o.data.vertices:
                if v.co.y < -r * 0.25 and abs(v.co.x) < r * 0.45 and v.co.z > -r * 0.1:
                    v.co.y *= 0.35
        bpy.ops.object.shade_smooth()
    o.name = f"hold_{kind}"
    assign(o, material(f"hold_{color}", color, rough=0.55))
    return o


def make_flag():
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.012, depth=0.7, location=(0, -0.05, 0.35))
    pole = bpy.context.object
    assign(pole, material("chalk", "#eceae4", rough=0.9))
    bpy.ops.mesh.primitive_plane_add(size=0.3, location=(0.15, -0.05, 0.6))
    cloth = bpy.context.object
    cloth.rotation_euler.x = math.radians(90)
    cloth.scale = (1, 0.6, 1)
    assign(cloth, material("accent", "#ff7a3d", rough=0.6))
    bpy.ops.object.select_all(action="DESELECT")
    cloth.select_set(True)
    pole.select_set(True)
    bpy.context.view_layer.objects.active = pole
    bpy.ops.object.join()
    pole.name = "summit_flag"
    return pole


# ---------------------------------------------------------------- stickman rig
# Planar rig: the climber faces the camera (-Y) with his back to the wall, limbs in the XZ plane.
JOINTS = {  # rest pose = standing, arms down. metres (figure ~1.0 m tall; scaled in-scene)
    "hip": (0, 0, 0.50), "neck": (0, 0, 0.86), "head": (0, 0, 0.98),
    "shoulder": (0, 0, 0.84),
    "elbow.L": (-0.08, 0, 0.66), "hand.L": (-0.12, 0, 0.48),
    "elbow.R": (0.08, 0, 0.66), "hand.R": (0.12, 0, 0.48),
    "knee.L": (-0.08, 0, 0.27), "foot.L": (-0.10, 0, 0.02),
    "knee.R": (0.08, 0, 0.27), "foot.R": (0.10, 0, 0.02),
}
BONES = [  # name, head joint, tail joint, parent
    ("spine", "hip", "neck", None),
    ("head", "neck", "head", "spine"),
    ("upper_arm.L", "shoulder", "elbow.L", "spine"), ("forearm.L", "elbow.L", "hand.L", "upper_arm.L"),
    ("upper_arm.R", "shoulder", "elbow.R", "spine"), ("forearm.R", "elbow.R", "hand.R", "upper_arm.R"),
    ("thigh.L", "hip", "knee.L", "spine"), ("shin.L", "knee.L", "foot.L", "thigh.L"),
    ("thigh.R", "hip", "knee.R", "spine"), ("shin.R", "knee.R", "foot.R", "thigh.R"),
]

# Poses: degrees of rotation in the picture plane, relative to the parent (positive = counter-
# clockwise as seen from the camera). "root" is (dx, dz, tilt) for the whole figure.
POSES = {
    "rest":   {},
    "hang":   {"upper_arm.L": -136, "forearm.L": -8, "upper_arm.R": 136, "forearm.R": 8,
               "thigh.L": -15, "shin.L": 20, "thigh.R": 20, "shin.R": -30},
    "hang_b": {"upper_arm.L": -134, "forearm.L": -10, "upper_arm.R": 140, "forearm.R": 4,
               "thigh.L": -10, "shin.L": 15, "thigh.R": 25, "shin.R": -35, "root": (0.01, 0, 3)},
    "reach":  {"upper_arm.L": -136, "forearm.L": -8, "upper_arm.R": 120, "forearm.R": 5,
               "thigh.L": -10, "shin.L": 25, "thigh.R": 50, "shin.R": -70, "root": (0.02, 0.03, -6)},
    "crouch": {"upper_arm.L": -140, "forearm.L": 30, "upper_arm.R": 140, "forearm.R": -30,
               "thigh.L": -50, "shin.L": 85, "thigh.R": 50, "shin.R": -85, "root": (0, -0.10, 0)},
    "dyno":   {"upper_arm.L": -150, "forearm.L": 0, "upper_arm.R": 150, "forearm.R": 0,
               "thigh.L": -25, "shin.L": 40, "thigh.R": 15, "shin.R": -20, "root": (0, 0.35, 0)},
    "top":    {"upper_arm.L": -110, "forearm.L": -15, "upper_arm.R": 110, "forearm.R": 15,
               "thigh.L": -5, "thigh.R": 5, "root": (0, 0.30, 0)},
    "fall":   {"upper_arm.L": -100, "forearm.L": 40, "upper_arm.R": 70, "forearm.R": -30,
               "thigh.L": -40, "shin.L": 30, "thigh.R": 35, "shin.R": -20, "root": (0.05, -0.25, -25)},
    "swing":  {"upper_arm.L": -130, "forearm.L": 10, "upper_arm.R": 130, "forearm.R": -10,
               "thigh.L": -20, "shin.L": 30, "thigh.R": 20, "shin.R": -30, "root": (-0.04, -0.10, 12)},
    "celly":  {"upper_arm.L": -30, "forearm.L": 60, "upper_arm.R": 125, "forearm.R": -10,
               "thigh.L": -10, "thigh.R": 60, "shin.R": -90, "root": (0, 0.05, 0)},
    "celly_b": {"upper_arm.L": -40, "forearm.L": 70, "upper_arm.R": 140, "forearm.R": 0,
                "thigh.L": -10, "thigh.R": 65, "shin.R": -95, "root": (0.03, 0.08, -4)},
}

CLIPS = {  # name: [(frame, pose)], 24 fps; loop clips end on their first pose
    "idle_hang": [(1, "hang"), (24, "hang_b"), (48, "hang")],
    "reach":     [(1, "hang"), (10, "reach")],
    "dyno":      [(1, "hang"), (6, "crouch"), (12, "dyno"), (19, "hang")],
    "top_out":   [(1, "hang"), (14, "dyno"), (29, "top")],
    "fall_catch": [(1, "hang"), (8, "fall"), (20, "swing"), (36, "hang")],
    "goal_celly": [(1, "hang"), (10, "celly"), (24, "celly_b"), (38, "celly"), (48, "hang")],
}


def make_stickman():
    bpy.ops.object.armature_add(enter_editmode=True)
    arm = bpy.context.object
    arm.name = "stickman_rig"
    eb = arm.data.edit_bones
    eb.remove(eb[0])
    for name, a, b, parent in BONES:
        bone = eb.new(name)
        bone.head, bone.tail = Vector(JOINTS[a]), Vector(JOINTS[b])
        bone.roll = 0
        if parent:
            bone.parent = eb[parent]
            bone.use_connect = False
    bpy.ops.object.mode_set(mode="OBJECT")

    chalk = material("chalk", "#eceae4", rough=0.9)
    parts = []
    for name, a, b, _ in BONES:
        h, t = Vector(JOINTS[a]), Vector(JOINTS[b])
        if name == "head":
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.075, location=t)
        else:
            d = t - h
            bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.018, depth=d.length, location=(h + t) / 2)
            bpy.context.object.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        o = bpy.context.object
        o.name = f"limb_{name}"
        assign(o, chalk)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        # skin each limb fully to its bone (rigid stick figure)
        vg = o.vertex_groups.new(name=name)
        vg.add(range(len(o.data.vertices)), 1.0, "REPLACE")
        parts.append(o)
    # joint caps so elbows/knees look continuous
    for j in ("hip", "neck", "elbow.L", "elbow.R", "knee.L", "knee.R", "hand.L", "hand.R", "foot.L", "foot.R"):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=4, radius=0.02, location=JOINTS[j])
        o = bpy.context.object
        owner = {"hip": "spine", "neck": "spine", "elbow.L": "forearm.L", "elbow.R": "forearm.R",
                 "knee.L": "shin.L", "knee.R": "shin.R", "hand.L": "forearm.L", "hand.R": "forearm.R",
                 "foot.L": "shin.L", "foot.R": "shin.R"}[j]
        assign(o, chalk)
        o.vertex_groups.new(name=owner).add(range(len(o.data.vertices)), 1.0, "REPLACE")
        parts.append(o)
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    body = bpy.context.object
    body.name = "stickman"
    mod = body.modifiers.new("rig", "ARMATURE")
    mod.object = arm
    body.parent = arm

    # planar rotation axis (world Y) expressed in each bone's rest frame
    axes = {b.name: (b.matrix_local.to_3x3().inverted() @ Vector((0, 1, 0))).normalized()
            for b in arm.data.bones}

    def apply_pose(pose_name):
        pose = POSES[pose_name]
        for pb in arm.pose.bones:
            pb.rotation_mode = "QUATERNION"
            # camera looks along +Y, so a counter-clockwise turn on screen is negative about +Y
            pb.rotation_quaternion = Quaternion(axes[pb.name], math.radians(-pose.get(pb.name, 0)))
        dx, dz, tilt = pose.get("root", (0, 0, 0))
        arm.location = (dx, 0, dz)
        arm.rotation_euler = (0, math.radians(-tilt), 0)

    arm.animation_data_create()
    for clip, keys in CLIPS.items():
        action = bpy.data.actions.new(clip)
        arm.animation_data.action = action
        for frame, pose_name in keys:
            apply_pose(pose_name)
            for pb in arm.pose.bones:
                pb.keyframe_insert("rotation_quaternion", frame=frame)
            arm.keyframe_insert("location", frame=frame)
            arm.keyframe_insert("rotation_euler", frame=frame)
        track = arm.animation_data.nla_tracks.new()
        track.name = clip
        track.strips.new(clip, 1, action)
        arm.animation_data.action = None
    return arm, body, apply_pose


# ---------------------------------------------------------------- preview rendering
def setup_render(w, h, samples=24):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.film_transparent = False
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = srgb("#0e1013")
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.3
    return sc


def camera(loc, target, ortho=None, lens=50):
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.object
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    if ortho:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = ortho
    else:
        cam.data.lens = lens
    bpy.context.scene.camera = cam
    return cam


def light(loc, energy, size=2, color="#ffffff", kind="AREA", target=(0, 0, 1)):
    bpy.ops.object.light_add(type=kind, location=loc)
    lt = bpy.context.object
    lt.data.energy = energy
    lt.data.color = srgb(color)[:3]
    if kind == "AREA":
        lt.data.size = size
    lt.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return lt


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


# ================================================================= build
sizes = {}

# 1) wall panel kit
reset()
panels = [make_panel("panel_vertical", 0), make_panel("panel_overhang15", 15), make_panel("panel_overhang30", 30)]
for i, p in enumerate(panels):
    p.location.x = i * 2.6
sizes["wall_panels.glb"] = export(os.path.join(OUT, "wall_panels.glb"), panels)

# 2) hold set (shapes, neutral colour: the site tints them per category at runtime)
reset()
holds = []
for i, kind in enumerate(HOLD_SHAPES):
    h = make_hold(kind, "#c9ccd1", seed=i + 3)
    h.location = (i * 0.5, 0, 0)
    holds.append(h)
flag = make_flag()
flag.location = (len(holds) * 0.5, 0, -0.2)
holds.append(flag)
sizes["holds.glb"] = export(os.path.join(OUT, "holds.glb"), holds)

# 3) stickman rig + clips
reset()
arm, body, _ = make_stickman()
sizes["stickman.glb"] = export(os.path.join(OUT, "stickman.glb"), [arm, body])

# ---- preview A: hold lineup in category colours
reset()
setup_render(1600, 500)
cats = list(CATEGORY)
for i, kind in enumerate(HOLD_SHAPES):
    h = make_hold(kind, CATEGORY[cats[i % len(cats)]], seed=i + 3)
    h.location = (i * 0.55 - 1.65, 0, 0)
    h.rotation_euler = (0, 0, 0)
bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0.06, 0), rotation=(math.radians(90), 0, 0))
assign(bpy.context.object, material("plywood", "#2a2520", rough=0.9))
camera((0, -4.2, 0.25), (0, 0, 0), ortho=4.4)
light((-2, -3, 3), 900, 4)
light((3, -2, -1), 200, 3, "#4cc9f0")
render(os.path.join(PREV, "holds.png"))

# ---- preview B: stickman pose sheet
reset()
setup_render(1800, 520, samples=16)
arm, body, apply_pose = make_stickman()
bpy.data.objects.remove(arm, do_unlink=True)  # rebuild one rig per pose for a still sheet
bpy.data.objects.remove(body, do_unlink=True)
sheet = ["hang", "reach", "crouch", "dyno", "top", "fall", "celly"]
for i, pose in enumerate(sheet):
    a, b, ap = make_stickman()
    a.animation_data_clear()
    ap(pose)
    a.location.x += i * 0.95 - 2.85
    if pose in ("hang", "reach", "dyno"):
        hold = make_hold("jug", CATEGORY[cats[i % len(cats)]], seed=i)
        hold.location = (a.location.x - 0.02, 0.03, a.location.z + (1.24 if pose != "dyno" else 1.42))
bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0.08, 0), rotation=(math.radians(90), 0, 0))
assign(bpy.context.object, material("plywood", "#2a2520", rough=0.9))
camera((0, -6, 0.85), (0, 0, 0.85), ortho=7.0)
light((-2, -4, 4), 1300, 5)
light((4, -2, 0), 300, 3, "#ff7a3d")
render(os.path.join(PREV, "stickman_poses.png"))

# ---- preview C: hero scene (also the OG share image / reduced-motion still)
reset()
setup_render(1200, 630, samples=32)
rng = random.Random(4)
for i, ang in enumerate((0, 0, 0)):
    p = make_panel(f"p{i}", ang, w=2.4, h=2.4)
    p.location = (i * 2.42 - 2.42, 0.1, 1.2)
route = [("hockey", "jug"), ("web", "crimp"), ("ai", "sloper"), ("hockey", "pinch"), ("tool", "macro"),
         ("tool", "pocket"), ("game", "jug"), ("hockey", "crimp"), ("ai", "pocket"), ("web", "sloper"),
         ("school", "crimp"), ("tool", "jug"), ("game", "pinch"), ("ai", "jug")]
pts = []
route = route * 2
for i, (cat, kind) in enumerate(route):
    x = -3.0 + (i % 14) * 0.45 + rng.uniform(-0.15, 0.15)
    z = 0.25 + (i // 14) * 1.0 + rng.uniform(0, 0.9)
    h = make_hold(kind, CATEGORY[cat], seed=i * 7)
    h.location = (x, 0.02, z)
    pts.append((x, z))
v = make_hold("volume", "#3a3f48", seed=2)
v.location = (1.7, 0.02, 0.6)
a, b, ap = make_stickman()
a.animation_data_clear()
ap("reach")
tx, tz = 0.35, 0.75
h = make_hold("jug", CATEGORY["hockey"], seed=99)
h.location = (tx, 0.02, tz + 1.0)
a.location = (tx + 0.02, -0.06, tz)
camera((0.2, -5.2, 1.3), (0.2, 0, 1.3), lens=40)
light((-3, -3, 4), 1500, 5)
light((3, -1.5, 3), 500, 2, "#ff7a3d")
light((0, -2, -1), 120, 3, "#4cc9f0")
render(os.path.join(PREV, "hero_scene.png"))

# ---- preview D: portrait hero still for the site's first screen (right column)
reset()
setup_render(900, 1100, samples=32)
rng = random.Random(11)
for i in range(2):
    p = make_panel(f"pp{i}", 0, w=2.4, h=2.4)
    p.location = (i * 2.42 - 1.21, 0.1, 1.2 + 0 * i)
for i in range(2):
    p = make_panel(f"pq{i}", 0, w=2.4, h=2.4)
    p.location = (i * 2.42 - 1.21, 0.1, 3.62)
cats_cycle = ["hockey", "ai", "tool", "game", "hockey", "web", "ai", "tool", "school", "hockey", "game", "web"]
kinds = ["jug", "crimp", "sloper", "pinch", "pocket", "macro"]
# a route that zig-zags up the wall, plus scattered extras
route_pts = []
for i in range(11):
    x = -0.55 + (0.55 if i % 2 else -0.15) + rng.uniform(-0.2, 0.2)
    z = 0.35 + i * 0.42
    h = make_hold(kinds[i % len(kinds)], CATEGORY[cats_cycle[i % len(cats_cycle)]], seed=40 + i)
    h.location = (x, 0.02, z)
    route_pts.append((x, z))
for i in range(16):
    h = make_hold(kinds[(i * 5) % len(kinds)], CATEGORY[cats_cycle[(i * 7) % len(cats_cycle)]], seed=90 + i)
    h.location = (rng.uniform(-1.6, 1.4), 0.02, rng.uniform(0.2, 4.6))
    h.scale = (0.8, 0.8, 0.8)
v = make_hold("volume", "#3a3f48", seed=5)
v.location = (0.9, 0.02, 1.4)
a, b, ap = make_stickman()
a.animation_data_clear()
ap("reach")
hx, hz = route_pts[7]
grab = make_hold("jug", CATEGORY["hockey"], seed=7)
grab.location = (hx, 0.02, hz)
a.location = (hx + 0.02, -0.06, hz - 1.02)
cam = camera((-0.1, -6.2, 2.5), (-0.1, 0, 2.5), ortho=3.9)
light((-3, -3, 5), 1700, 5)
light((3, -1.5, 2.5), 600, 2, "#ff7a3d")
light((0, -2, -1), 150, 3, "#4cc9f0")
render(os.path.join(PREV, "hero_portrait.png"))

with open(os.path.join(OUT, "sizes.txt"), "w") as f:
    for k, s in sizes.items():
        f.write(f"{k}\t{s}\n")
print("SIZES", sizes)
