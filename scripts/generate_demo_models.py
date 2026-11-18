"""Generate non-sale 3D examples for checking the storefront viewer.

Run after: pip install trimesh shapely mapbox_earcut
These shapes illustrate the viewer; they are not models of any listed SKU.
"""

from pathlib import Path

import numpy as np
import trimesh
from shapely.geometry import Polygon


OUT = Path(__file__).resolve().parents[1] / "Chatbot-Frontend/public/assets/models"
OUT.mkdir(parents=True, exist_ok=True)


def box(extents, position, color):
    mesh = trimesh.creation.box(extents=extents)
    mesh.apply_translation(position)
    mesh.visual.vertex_colors = color
    return mesh


shirt_outline = Polygon([
    (-0.48, 0.8), (-0.18, 0.8), (-0.1, 0.68), (0.1, 0.68),
    (0.18, 0.8), (0.48, 0.8), (0.82, 0.47), (0.59, 0.19),
    (0.46, 0.32), (0.46, -0.8), (-0.46, -0.8), (-0.46, 0.32),
    (-0.59, 0.19), (-0.82, 0.47),
])
shirt = trimesh.creation.extrude_polygon(shirt_outline, height=0.12, engine="earcut")
shirt.apply_translation((0, 0, -0.06))
shirt.visual.vertex_colors = [35, 92, 68, 255]
shirt_scene = trimesh.Scene()
shirt_scene.add_geometry(shirt)
shirt_scene.add_geometry(box((0.27, 0.04, 0.016), (0, -0.22, 0.069), [218, 189, 126, 255]))
shirt_scene.add_geometry(box((0.12, 0.08, 0.016), (0, 0.43, 0.069), [245, 230, 192, 255]))
shirt_scene.export(OUT / "demo-shirt.glb")

desk_scene = trimesh.Scene()
desk_scene.add_geometry(box((1.04, 1.42, 0.12), (-0.27, 0, 0), [24, 76, 57, 255]))
desk_scene.add_geometry(box((0.84, 1.18, 0.014), (-0.22, 0, 0.068), [244, 234, 207, 255]))
desk_scene.add_geometry(box((0.06, 1.42, 0.14), (-0.77, 0, 0), [194, 151, 84, 255]))
desk_scene.add_geometry(box((0.48, 0.12, 0.016), (-0.22, 0.34, 0.078), [187, 153, 98, 255]))
pen = trimesh.creation.cylinder(radius=0.045, height=1.18, sections=24)
pen.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, (1, 0, 0)))
pen.apply_translation((0.71, -0.12, 0.02))
pen.visual.vertex_colors = [48, 70, 78, 255]
desk_scene.add_geometry(pen)
tip = trimesh.creation.cone(radius=0.046, height=0.13, sections=24)
tip.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, (1, 0, 0)))
tip.apply_translation((0.71, -0.78, 0.02))
tip.visual.vertex_colors = [202, 171, 106, 255]
desk_scene.add_geometry(tip)
desk_scene.export(OUT / "demo-study-set.glb")

print("Created illustrative GLB files in", OUT)
