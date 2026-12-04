"""Fit the credited ginkgos and potted plants to the existing café planting positions."""
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
models = ROOT / "models/sketch-fab"
parts = []
bpy.ops.wm.read_factory_settings(use_empty=True)


def import_meshes(filename):
    bpy.ops.import_scene.gltf(filepath=str(filename))
    meshes = [obj for obj in bpy.context.selected_objects if obj.type == "MESH"]
    for obj in meshes:
        world = obj.matrix_world.copy()
        obj.parent = None
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        obj.data.transform(world)
        obj.matrix_world = Matrix.Identity(4)
    return meshes


def place(obj, name, position, scale, turn=0):
    obj.name = name
    obj.data.transform(Matrix.Translation(Vector(position)) @ Matrix.Rotation(turn, 4, 'Z')
                       @ Matrix.Diagonal(Vector((*scale, 1))))
    parts.append(obj)


def export_model(name):
    for image in bpy.data.images:
        if max(image.size) > 1024:
            ratio = 1024 / max(image.size)
            image.scale(*(max(1, round(d * ratio)) for d in image.size))
    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts:
        obj.select_set(True)
    with TemporaryDirectory() as folder:
        raw = Path(folder) / "model.glb"
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", use_selection=True,
                                  export_image_format="WEBP", export_image_quality=80)
        subprocess.run(["node", ROOT / "scripts/pack-model.mjs", raw,
                        ROOT / "public/models" / name], check=True)
    parts.clear()


main_tree = import_meshes(next(models.glob("ginkgo_-*.glb")))
for obj in main_tree:
    foliage = "Yellow" in obj.material_slots[0].name
    modifier = obj.modifiers.new("Near-tree detail", "DECIMATE")
    modifier.ratio = 0.38 if foliage else 0.12
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    place(obj, "Ginkgo canopy" if foliage else "Window ginkgo branches",
          (-3.91, 5.18, 0), (0.72, 0.63, 0.84))

for obj in import_meshes(models / "ginkgo_tree_autumnfall.glb"):
    foliage = "Leaves" in obj.name
    if foliage:
        obj.active_material.alpha_threshold = 0.45
    other = obj.copy()
    other.data = obj.data.copy()
    bpy.context.collection.objects.link(other)
    for tree, pos, scale, turn in [(obj, (0.96, 8.70, 0), 0.041, 0.3),
                                   (other, (8.29, 8.73, 0), 0.045, 2.1)]:
        place(tree, "Ginkgo canopy" if foliage else "Autumn ginkgo trunk", pos,
              (scale * 0.81, scale * 0.81, scale), turn)

export_model("ginkgos.glbbr")

for filename, name, height, max_width in [
    ("palm_plant.glb", "Palm", 1.30, 1.05),
    ("rhyzome_plant.glb", "Rhyzome", 0.38, 0.44),
]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    meshes = import_meshes(models / filename)
    vertices = [vertex.co for obj in meshes for vertex in obj.data.vertices]
    low = Vector([min(v[axis] for v in vertices) for axis in range(3)])
    high = Vector([max(v[axis] for v in vertices) for axis in range(3)])
    span = high - low
    scale = min(height / span.z, max_width / max(span.x, span.y))
    center = Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z))
    for obj in meshes:
        obj.data.transform(Matrix.Translation(-center))
        place(obj, name + " " + obj.name, (0, 0, 0), (scale, scale, scale))
    export_model(name.lower() + ".glbbr")
