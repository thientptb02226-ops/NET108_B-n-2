"""Create clearly labeled pen models for the local camera interaction showcase."""

from pathlib import Path

import numpy as np
import trimesh


OUTPUT = Path(__file__).resolve().parents[1] / "Chatbot-Frontend/public/assets/models"


def part(mesh: trimesh.Trimesh, color: tuple[int, int, int, int], y: float) -> trimesh.Trimesh:
    mesh.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
    mesh.apply_translation([0, y, 0])
    mesh.visual.vertex_colors = color
    return mesh


def pen(name: str, color: tuple[int, int, int, int]) -> None:
    scene = trimesh.Scene()
    pieces = [
        (trimesh.creation.cylinder(radius=0.06, height=1.2, sections=32), color, 0.05),
        (trimesh.creation.cylinder(radius=0.068, height=0.09, sections=32), (219, 183, 112, 255), 0.65),
        (trimesh.creation.cone(radius=0.06, height=0.17, sections=32), (205, 206, 197, 255), -0.64),
        (trimesh.creation.cylinder(radius=0.012, height=0.08, sections=24), (34, 37, 39, 255), -0.76),
    ]
    for index, (mesh, shade, y) in enumerate(pieces):
        scene.add_geometry(part(mesh, shade, y), node_name=f"pen-{index}")
    (OUTPUT / name).write_bytes(scene.export(file_type="glb"))


OUTPUT.mkdir(parents=True, exist_ok=True)
pen("camera-demo-pen-green.glb", (26, 86, 61, 255))
pen("camera-demo-pen-blue.glb", (37, 81, 134, 255))
