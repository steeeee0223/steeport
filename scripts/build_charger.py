"""Fit the outlet, power adapter and USB-C cable to the café desk."""
import json
import math
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "models/sketch-fab"
layout = json.loads((ROOT / "scene/layout.json").read_text())
anchor = layout["props"]["charger"]
case_center = Vector((-0.128, 0.137, -0.003))
case_size = Vector((0.138, 0.052, 0.052))
# The lower window rail projects 0.12 m inward from the front wall center.
rail_face = layout["room"]["depth"] / 2 - 0.12
mount_offset = Vector((
    0,
    rail_face + anchor["z"] - (case_center.y + case_size.y / 2),
    layout["window"]["sill"] - anchor["y"] - case_center.z,
))
bpy.ops.wm.open_mainfile(
    filepath=str(SOURCES / "usb-c-charging-cable/source/usbc_charge.blend"),
    use_scripts=False,
)

cord = bpy.data.objects["cavo.005"]
source_plug = bpy.data.objects["Cube.036"]
# Use one of the identical source plugs for both ends and both cable poses.
plug_objects = (source_plug, *source_plug.children)
plug_meshes = [(obj.data, obj.matrix_world.copy()) for obj in plug_objects]
cord_material = cord.data.materials[0]
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)

def group(name):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    return obj


def box(parent, name, center, dimensions, material=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.parent = parent
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material is not None:
        obj.data.materials.append(material)
    return obj


def rounded_edges(obj, width):
    edge = obj.modifiers.new("Rounded edges", "BEVEL")
    edge.width = width
    edge.segments = 3
    obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")


def finish_material(name, color, metalness=0):
    material = bpy.data.materials.new(name)
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metalness
    shader.inputs["Roughness"].default_value = 0.46
    return material


def plug(parent, tip, angle):
    rotation = Matrix.Rotation(angle, 4, 'Z')
    origin = Vector((-0.25, 0.17497, 0))
    fit = Matrix.Translation(Vector(tip)) @ rotation @ Matrix.Scale(0.12, 4)
    for index, (source, world) in enumerate(plug_meshes):
        obj = bpy.data.objects.new(f"USB-C plug part {index}", source.copy())
        bpy.context.collection.objects.link(obj)
        obj.parent = parent
        obj.data.transform(fit @ Matrix.Translation(-origin) @ world)
    return Vector(tip) + rotation.to_3x3() @ Vector((0, -0.0396, 0))


def cable(name, tip, angle, drape):
    parent = group(name)
    brick_end = plug(parent, Vector((-0.0949, 0.0354, -0.014)) + mount_offset, 0)
    laptop_end = plug(parent, tip, angle)
    curve = bpy.data.curves.new(name + " cord", "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 16
    curve.bevel_depth = 0.0024
    curve.bevel_resolution = 3
    curve.materials.append(cord_material)
    route = [brick_end, *map(Vector, drape), laptop_end]
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(route) - 1)
    for point, coord in zip(spline.bezier_points, route):
        point.co = coord
        point.handle_left_type = point.handle_right_type = "AUTO"
    # Keep the wire tangent to each connector through the molded strain relief.
    for point, direction in (
        (spline.bezier_points[0], Vector((0, -1, 0))),
        (spline.bezier_points[-1], Vector((-math.sin(angle), math.cos(angle), 0))),
    ):
        point.handle_left_type = point.handle_right_type = "FREE"
        point.handle_left = point.co - direction * 0.013
        point.handle_right = point.co + direction * 0.013
    obj = bpy.data.objects.new("USB-C cord", curve)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent


cable("DeskCableLoose", (0.087, 0.098, -0.023), -math.pi / 3,
      [(-0.100, 0.224, -0.023), (-0.079, 0.158, -0.026),
       (-0.023, 0.084, -0.026), (0.033, 0.067, -0.026)])
cable("DeskCablePlugged", (0.2205, 0.167, -0.0164), -math.pi / 2,
      [(-0.100, 0.224, -0.023), (-0.079, 0.158, -0.026),
       (-0.017, 0.094, -0.026), (0.091, 0.095, -0.026),
       (0.147, 0.157, -0.023)])

mount = group("Window rail outlet assembly")
brick = group("DeskPowerAdapter")
brick.parent = mount
brick_scale = 0.058
bpy.ops.import_scene.gltf(filepath=str(SOURCES / "apple_usb_power_adapter.glb"))
for obj in bpy.context.selected_objects:
    if obj.parent is None:
        obj.parent = brick
    if obj.type == "MESH" and obj.name.startswith("Cylinder"):
        # The downloaded hinge caps carry collapsed triangles. Drop just those
        # faces and their orphaned edges before scaling the model for the scene.
        mesh = bmesh.new()
        mesh.from_mesh(obj.data)
        collapsed = [
            face for face in mesh.faces
            if face.calc_area() * brick_scale ** 2 <= 1e-12
            or any(edge.calc_length() * brick_scale <= 1e-9 for edge in face.edges)
        ]
        if collapsed:
            bmesh.ops.delete(mesh, geom=collapsed, context="FACES")
            mesh.to_mesh(obj.data)
        mesh.free()
# Unfold the adapter's existing prongs without changing their mesh.
blades = bpy.data.objects["Blades_Steel_0"]
blade_hinge = Vector((0.259345, 0.435, 0))
blades.matrix_world = (Matrix.Translation(blade_hinge) @ Matrix.Rotation(math.pi / 2, 4, 'Z')
                       @ Matrix.Translation(-blade_hinge) @ blades.matrix_world)
brick.scale = (brick_scale,) * 3
brick.location = (-0.11, 0.08, -0.029)
bpy.context.view_layer.update()

# Cut slots from the posed prongs' bounds so the adapter meets the faceplate
# and the prongs sit inside its recess, with the second receptacle beside it.
outlet = group("Window frame outlet")
outlet.parent = mount
brass = finish_material("Satin brass faceplate", (0.31, 0.22, 0.12), 0.65)
graphite = finish_material("Graphite outlet case", (0.047, 0.043, 0.038))
phenolic = finish_material("Dark socket inserts", (0.025, 0.023, 0.021))
body = box(outlet, "Outlet case", case_center, case_size, graphite)
plate = box(outlet, "Outlet faceplate", (-0.128, 0.1105, -0.003),
            (0.127, 0.003, 0.044), brass)
points = [blades.matrix_world @ vertex.co for vertex in blades.data.vertices]
for offset in (0, -0.064):
    insert = box(outlet, "Socket insert", (-0.095 + offset, 0.1095, -0.014),
                 (0.034, 0.003, 0.030), phenolic)
    for points_in_blade in ([v for v in points if v.z < -0.014],
                            [v for v in points if v.z >= -0.014]):
        x_min, x_max = min(v.x for v in points_in_blade), max(v.x for v in points_in_blade)
        z_min, z_max = min(v.z for v in points_in_blade), max(v.z for v in points_in_blade)
        back = max(v.y for v in points_in_blade) + 0.002
        front = 0.105
        cutter = box(outlet, "Slot cutter",
                     ((x_min + x_max) / 2 + offset, (front + back) / 2, (z_min + z_max) / 2),
                     (x_max - x_min + 0.0008, back - front, z_max - z_min + 0.0008))
        for target in (body, plate, insert):
            bpy.context.view_layer.objects.active = target
            slot = target.modifiers.new("Prong slot", "BOOLEAN")
            slot.operation = "DIFFERENCE"
            slot.object = cutter
            bpy.ops.object.modifier_apply(modifier=slot.name)
        bpy.data.objects.remove(cutter, do_unlink=True)
    rounded_edges(insert, 0.0008)
rounded_edges(body, 0.0028)
rounded_edges(plate, 0.0012)

coupler = group("USB-A to USB-C adapter")
coupler.parent = mount
housing = box(coupler, "USB adapter housing", (-0.0949, 0.039, -0.014),
              (0.016, 0.024, 0.013))
housing_material = finish_material("USB adapter housing", (1, 1, 1), 1)
housing_material.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value = 1
housing.data.materials.append(housing_material)
rounded_edges(housing, 0.0018)
mount.location = mount_offset

bpy.ops.object.select_all(action="SELECT")
with TemporaryDirectory() as temporary:
    raw = Path(temporary) / "charger.glb"
    bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", use_selection=True)
    subprocess.run(["node", ROOT / "scripts/pack-model.mjs", raw,
                    ROOT / "public/models/charger.glbbr"], check=True)
