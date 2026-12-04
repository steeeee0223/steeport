"""Attach the browser's café props to their corresponding Blender preview anchors."""
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import bpy


def add_replacements(models):
    imported = set()
    # The room's baked AO group predates the glTF importer's full settings group.
    room_ao = bpy.data.node_groups.get("glTF Material Output")
    rename_ao = room_ao is not None and not any(
        item.name == "Iridescence Factor" for item in room_ao.interface.items_tree
    )
    if rename_ao:
        room_ao.name = "Café baked occlusion"
    with TemporaryDirectory() as directory:
        for name, anchor in (
            ("ginkgos", "Street"),
            ("palm", "Rear floor plant"),
            ("rhyzome", "Table plant"),
            ("macbook", "Laptop"),
            ("charger", "Charger"),
        ):
            raw = Path(directory) / f"{name}.glb"
            subprocess.run(["node", Path(__file__).with_name("pack-model.mjs"),
                            models / f"{name}.glbbr", raw], check=True)
            bpy.ops.import_scene.gltf(filepath=str(raw), import_pack_images=True)
            objects = set(bpy.context.selected_objects)
            imported.update(objects)
            for obj in objects:
                if obj.parent not in objects:
                    obj.parent = bpy.data.objects[anchor]
    if rename_ao:
        imported_settings = bpy.data.node_groups.get("glTF Material Output")
        if imported_settings is not None:
            imported_settings.name = "Replacement material settings"
        room_ao.name = "glTF Material Output"

    base = bpy.data.objects["MacBookBase"]
    base.location.z -= 0.021
    hinge = bpy.data.objects["LaptopHinge"]
    hinge.location.z = base.location.z + 0.012
    hinge.location.y -= 0.00272
    bpy.data.objects["MacBookLid"].parent = hinge
    bpy.data.objects["DeskCableLoose"].parent = bpy.data.objects["CableLoose"]
    connected_cable = bpy.data.objects["DeskCablePlugged"]
    connected_cable.parent = bpy.data.objects["CablePlugged"]
    for obj in (connected_cable, *connected_cable.children_recursive):
        obj.hide_render = True
    return imported
