"""Fit the supplied Sketchfab MacBook to the café hinge and live display."""
import math
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import bmesh
import bpy
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / "models/sketch-fab/macbook.glb"))
shell = bpy.data.objects["Object_6"]
keys = bpy.data.objects["Object_7"]
for obj in (shell, keys):
    obj.data.transform(obj.matrix_world)
    obj.parent = None
    obj.matrix_world = Matrix.Identity(4)

# Identify the two upright shell components without welding their exported UV seams.
def coordinate_key(co):
    return tuple(round(component, 6) for component in co)


connected = bmesh.new()
connected.from_mesh(shell.data)
bmesh.ops.remove_doubles(connected, verts=list(connected.verts), dist=1e-6)
upright = {vert for vert in connected.verts if vert.co.z > 0.01}
pending = list(upright)
while pending:
    for edge in pending.pop().link_edges:
        for vert in edge.verts:
            if vert not in upright:
                upright.add(vert)
                pending.append(vert)
lid_positions = {coordinate_key(vert.co) for vert in upright}
connected.free()

lid = shell.copy()
lid.data = shell.data.copy()
bpy.context.collection.objects.link(lid)
shell.name = "MacBook chassis"
keys.name = "MacBook keyboard"
lid.name = "MacBook display shell"

for obj, is_lid in ((shell, False), (lid, True)):
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    outside = [face for face in mesh.faces
               if (sum(coordinate_key(v.co) in lid_positions for v in face.verts) >= 2) != is_lid]
    bmesh.ops.delete(mesh, geom=outside, context="FACES")
    mesh.to_mesh(obj.data)
    mesh.free()

scale = 0.377 / 0.31
origin = Vector((0, 0.1085, 0))
pivot = Vector((0, 0.1085, 0.007))
base = bpy.data.objects.new("MacBookBase", None)
cover = bpy.data.objects.new("MacBookLid", None)
for group in (base, cover):
    bpy.context.collection.objects.link(group)

# Keep the keyboard and lid detail. Reduce the dense chassis and undersurface.
modifier = shell.modifiers.new("Chassis detail", "DECIMATE")
modifier.ratio = 0.35
bpy.context.view_layer.objects.active = shell
bpy.ops.object.modifier_apply(modifier=modifier.name)

for obj in (shell, keys, lid):
    is_lid = obj == lid
    transform = Matrix.Translation(-pivot if is_lid else -origin)
    if is_lid:
        # Match the closed lid's depth to the chassis, keeping the hinge at its rear.
        closed_depth = Matrix.Diagonal(Vector((1, 1.0177, 1, 1)))
        transform = closed_depth @ Matrix.Rotation(math.pi / 2, 4, 'X') @ transform
    obj.data.transform(Matrix.Scale(scale, 4) @ transform)
    obj.parent = cover if is_lid else base

    # Remove collapsed triangles and their unused edges after decimation.
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    collapsed = [face for face in mesh.faces if face.calc_area() <= 1e-12]
    if collapsed:
        bmesh.ops.delete(mesh, geom=collapsed, context="FACES")
        mesh.to_mesh(obj.data)
    mesh.free()

for image in bpy.data.images:
    if max(image.size) > 2048:
        ratio = 2048 / max(image.size)
        image.scale(*(max(1, round(size * ratio)) for size in image.size))

bpy.ops.object.select_all(action="DESELECT")
for obj in (base, cover, shell, keys, lid):
    obj.select_set(True)
with TemporaryDirectory() as tmp:
    raw = Path(tmp) / "macbook.glb"
    bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", use_selection=True,
                              export_image_format="WEBP", export_image_quality=88)
    subprocess.run(["node", root / "scripts/pack-model.mjs", raw,
                    root / "public/models/macbook.glbbr"], check=True)
