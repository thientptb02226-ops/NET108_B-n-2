"""Generate a stylized 3D isometric Autumn Maple Tree on a Stone Courtyard (.glb).

Pure Python (no external dependencies) -> outputs valid glTF 2.0 binary (.glb)
with PBR vertex-colored geometry matching the user's reference image:
- 11x11 isometric stone-tiled courtyard slab with bevel sides
- Golden autumn grass blade tufts along the 4 edges & corners
- Fallen 5-pointed maple leaves scattered on the courtyard tiles
- Tapering brown trunk + multi-level branching limbs
- Dense 3D canopy of 5-pointed maple leaf meshes in warm autumn shades
"""

import json
import math
import os
import random
import struct

OUT_PATH = r"C:\Net108Khai\Chatbot-Frontend\public\models\autumn_maple_courtyard.glb"


class MeshBuilder:
    def __init__(self):
        self.positions = []
        self.normals = []
        self.colors = []
        self.indices = []

    def add_tri(self, p0, p1, p2, color):
        base = len(self.positions)
        ux, uy, uz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        vx, vy, vz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
        nx = uy * vz - uz * vy
        ny = uz * vx - ux * vz
        nz = ux * vy - uy * vx
        ln = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
        n = (nx / ln, ny / ln, nz / ln)
        self.positions.extend([p0, p1, p2])
        self.normals.extend([n, n, n])
        self.colors.extend([color, color, color])
        self.indices.extend([base, base + 1, base + 2])

    def add_quad(self, p0, p1, p2, p3, color):
        self.add_tri(p0, p1, p2, color)
        self.add_tri(p0, p2, p3, color)

    def add_box(self, cx, cy, cz, sx, sy, sz, color):
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        v = [
            (cx - hx, cy - hy, cz - hz),
            (cx + hx, cy - hy, cz - hz),
            (cx + hx, cy + hy, cz - hz),
            (cx - hx, cy + hy, cz - hz),
            (cx - hx, cy - hy, cz + hz),
            (cx + hx, cy - hy, cz + hz),
            (cx + hx, cy + hy, cz + hz),
            (cx - hx, cy + hy, cz + hz),
        ]
        # Top, Bottom, Front, Back, Right, Left
        self.add_quad(v[3], v[2], v[6], v[7], color)
        self.add_quad(v[0], v[4], v[5], v[1], color)
        self.add_quad(v[4], v[7], v[6], v[5], color)
        self.add_quad(v[0], v[1], v[2], v[3], color)
        self.add_quad(v[1], v[5], v[6], v[2], color)
        self.add_quad(v[0], v[3], v[7], v[4], color)

    def add_tapered_cylinder(self, p0, p1, r0, r1, segs, color):
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        ln = math.sqrt(dx * dx + dy * dy + dz * dz)
        if ln < 1e-6:
            return
        ux, uy, uz = dx / ln, dy / ln, dz / ln
        # Pick orthogonal basis
        if abs(uy) < 0.9:
            ax, ay, az = 0.0, 1.0, 0.0
        else:
            ax, ay, az = 1.0, 0.0, 0.0
        bx = uy * az - uz * ay
        by = uz * ax - ux * az
        bz = ux * ay - uy * ax
        bl = math.sqrt(bx * bx + by * by + bz * bz) or 1.0
        bx, by, bz = bx / bl, by / bl, bz / bl
        cx = uy * bz - uz * by
        cy = uz * bx - ux * bz
        cz = ux * by - uy * bx

        ring0, ring1 = [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a), math.sin(a)
            ox = bx * ca + cx * sa
            oy = by * ca + cy * sa
            oz = bz * ca + cz * sa
            ring0.append((p0[0] + ox * r0, p0[1] + oy * r0, p0[2] + oz * r0))
            ring1.append((p1[0] + ox * r1, p1[1] + oy * r1, p1[2] + oz * r1))

        for i in range(segs):
            j = (i + 1) % segs
            self.add_quad(ring0[i], ring0[j], ring1[j], ring1[i], color)

    def add_maple_leaf(self, center, scale, rx, ry, rz, color):
        # Stylized 5-lobed maple leaf polygon (2-sided for rich visibility)
        pts_2d = [
            (0.0, 0.0),
            (-0.35, 0.18), (-0.85, 0.12), (-0.52, 0.45),
            (-0.92, 0.78), (-0.42, 0.80), (-0.28, 1.05),
            (0.0, 1.38),
            (0.28, 1.05), (0.42, 0.80), (0.92, 0.78),
            (0.52, 0.45), (0.85, 0.12), (0.35, 0.18),
        ]
        cx, sx = math.cos(rx), math.sin(rx)
        cy, sy = math.cos(ry), math.sin(ry)
        cz, sz = math.cos(rz), math.sin(rz)

        def xform(x, z):
            x *= scale
            z *= scale
            y = 0.0
            # Rot X
            y, z = y * cx - z * sx, y * sx + z * cx
            # Rot Y
            x, z = x * cy + z * sy, -x * sy + z * cy
            # Rot Z
            x, y = x * cz - y * sz, x * sz + y * cz
            return (center[0] + x, center[1] + y, center[2] + z)

        hub = xform(0.0, 0.45)
        ring = [xform(px, pz) for (px, pz) in pts_2d]
        for i in range(len(ring)):
            p1 = ring[i]
            p2 = ring[(i + 1) % len(ring)]
            self.add_tri(hub, p1, p2, color)
            self.add_tri(hub, p2, p1, color)

    def add_grass_blade(self, x, y, z, h, w, yaw, tilt, color):
        cy, sy = math.cos(yaw), math.sin(yaw)
        p0 = (x - w * cy, y, z - w * sy)
        p1 = (x + w * cy, y, z + w * sy)
        tip = (x + math.sin(tilt) * h * (-sy), y + math.cos(tilt) * h, z + math.sin(tilt) * h * cy)
        self.add_tri(p0, p1, tip, color)
        self.add_tri(p1, p0, tip, color)


def srgb_to_linear(c):
    return (c / 255.0) ** 2.2


def hex_col(h):
    h = h.lstrip("#")
    return (
        srgb_to_linear(int(h[0:2], 16)),
        srgb_to_linear(int(h[2:4], 16)),
        srgb_to_linear(int(h[4:6], 16)),
    )


def build_scene():
    rng = random.Random(2026)
    mb = MeshBuilder()

    # 1. Courtyard stone slab base (3.2 x 3.2)
    slab_col = hex_col("#B9B4AA")
    mb.add_box(0.0, -0.09, 0.0, 3.26, 0.16, 3.26, slab_col)

    # 2. 11x11 stone tiles on top
    n = 11
    tile_step = 3.18 / n
    tile_colors = [hex_col("#E4E0D8"), hex_col("#DBD6CD"), hex_col("#CFCAC0"), hex_col("#EAE6DF")]
    for ix in range(n):
        for iz in range(n):
            tx = -1.59 + (ix + 0.5) * tile_step
            tz = -1.59 + (iz + 0.5) * tile_step
            col = tile_colors[rng.randrange(len(tile_colors))]
            mb.add_box(tx, 0.005, tz, tile_step * 0.94, 0.03, tile_step * 0.94, col)

    # 3. Golden autumn grass tufts around the 4 corners and edges
    grass_cols = [hex_col("#EAB308"), hex_col("#F59E0B"), hex_col("#D97706"), hex_col("#FACC15")]
    for ix in range(n):
        for iz in range(n):
            is_edge = ix in (0, n - 1) or iz in (0, n - 1)
            is_corner = (ix in (0, 1, n - 2, n - 1)) and (iz in (0, 1, n - 2, n - 1))
            if not (is_edge or is_corner):
                continue
            if not is_corner and rng.random() < 0.42:
                continue
            tx = -1.59 + (ix + 0.5) * tile_step
            tz = -1.59 + (iz + 0.5) * tile_step
            blades = 11 if is_corner else 7
            for _ in range(blades):
                bx = tx + rng.uniform(-0.11, 0.11)
                bz = tz + rng.uniform(-0.11, 0.11)
                bh = rng.uniform(0.18, 0.34)
                bw = rng.uniform(0.022, 0.036)
                mb.add_grass_blade(bx, 0.02, bz, bh, bw, rng.uniform(0, math.tau), rng.uniform(0.08, 0.38), rng.choice(grass_cols))

    # 4. Tapering dark-brown trunk + multi-level branching limbs
    bark_dark = hex_col("#5C3A21")
    bark_mid = hex_col("#6E4627")
    mb.add_tapered_cylinder((0.0, 0.0, 0.0), (0.02, 0.75, -0.01), 0.135, 0.105, 8, bark_dark)
    mb.add_tapered_cylinder((0.02, 0.75, -0.01), (0.0, 1.55, 0.02), 0.105, 0.072, 8, bark_mid)
    mb.add_tapered_cylinder((0.0, 1.55, 0.02), (-0.03, 2.35, 0.0), 0.072, 0.036, 7, bark_mid)
    mb.add_tapered_cylinder((-0.03, 2.35, 0.0), (0.02, 3.05, -0.02), 0.036, 0.014, 6, bark_dark)

    branch_tips = []
    main_branches = [
        ((0.02, 0.95, 0.0), (-0.82, 1.38, 0.55), 0.055, 0.018),
        ((0.02, 1.05, 0.0), (0.88, 1.48, 0.42), 0.055, 0.018),
        ((0.01, 1.15, 0.0), (0.45, 1.62, -0.78), 0.052, 0.018),
        ((0.01, 1.25, 0.0), (-0.68, 1.72, -0.62), 0.052, 0.018),
        ((0.0, 1.55, 0.02), (-0.92, 2.15, 0.18), 0.048, 0.016),
        ((0.0, 1.65, 0.02), (0.85, 2.25, -0.15), 0.048, 0.016),
        ((-0.02, 1.95, 0.0), (0.25, 2.65, 0.68), 0.042, 0.014),
        ((-0.02, 2.05, 0.0), (-0.42, 2.75, -0.45), 0.042, 0.014),
        ((-0.03, 2.35, 0.0), (0.48, 2.95, 0.22), 0.032, 0.012),
        ((0.02, 2.55, -0.02), (-0.28, 3.22, 0.18), 0.028, 0.010),
    ]
    for p0, p1, r0, r1 in main_branches:
        mb.add_tapered_cylinder(p0, p1, r0, r1, 6, bark_dark)
        branch_tips.append(p1)
        # Add 2 sub-twigs per branch
        mid = ((p0[0] + p1[0]) * 0.55, (p0[1] + p1[1]) * 0.55, (p0[2] + p1[2]) * 0.55)
        for _ in range(2):
            twig = (
                mid[0] + rng.uniform(-0.42, 0.42),
                mid[1] + rng.uniform(0.18, 0.48),
                mid[2] + rng.uniform(-0.42, 0.42),
            )
            mb.add_tapered_cylinder(mid, twig, r1 * 1.1, 0.008, 5, bark_mid)
            branch_tips.append(twig)

    # 5. Dense 3D canopy of crisp 5-pointed maple leaves
    leaf_cols = [
        hex_col("#FDE047"),  # bright sunlit yellow
        hex_col("#FBBF24"),  # golden amber
        hex_col("#F59E0B"),  # rich amber
        hex_col("#FB923C"),  # soft tangerine
        hex_col("#F97316"),  # warm orange
        hex_col("#EA580C"),  # deep autumn orange
    ]

    # Cluster leaves around every branch tip + crown apex
    crown_centers = branch_tips + [
        (0.0, 3.32, 0.0),
        (0.0, 2.78, 0.0),
        (0.0, 2.25, 0.0),
        (-0.55, 2.35, 0.45),
        (0.55, 2.35, 0.45),
        (-0.55, 2.35, -0.45),
        (0.55, 2.35, -0.45),
    ]
    for cx, cy, cz in crown_centers:
        count = 16
        for _ in range(count):
            lx = cx + rng.uniform(-0.36, 0.36)
            ly = cy + rng.uniform(-0.26, 0.30)
            lz = cz + rng.uniform(-0.36, 0.36)
            sc = rng.uniform(0.13, 0.22)
            mb.add_maple_leaf(
                (lx, ly, lz),
                sc,
                rng.uniform(-0.85, 0.85),
                rng.uniform(0, math.tau),
                rng.uniform(-0.65, 0.65),
                rng.choice(leaf_cols),
            )

    # 6. Fallen maple leaves scattered on the stone tiles
    for _ in range(28):
        ang = rng.uniform(0, math.tau)
        rad = rng.uniform(0.18, 1.15)
        fx = math.cos(ang) * rad
        fz = math.sin(ang) * rad
        mb.add_maple_leaf(
            (fx, 0.025, fz),
            rng.uniform(0.08, 0.13),
            0.0,
            rng.uniform(0, math.tau),
            0.0,
            rng.choice(leaf_cols),
        )

    return mb


def export_glb(mb: MeshBuilder, path: str):
    pos_bytes = b"".join(struct.pack("<fff", *p) for p in mb.positions)
    nrm_bytes = b"".join(struct.pack("<fff", *n) for n in mb.normals)
    col_bytes = b"".join(struct.pack("<fff", *c) for c in mb.colors)
    idx_bytes = b"".join(struct.pack("<I", i) for i in mb.indices)

    def pad4(b):
        rem = len(b) % 4
        return b + (b"\x00" * (4 - rem) if rem else b"")

    pos_bytes = pad4(pos_bytes)
    nrm_bytes = pad4(nrm_bytes)
    col_bytes = pad4(col_bytes)
    idx_bytes = pad4(idx_bytes)

    bin_blob = pos_bytes + nrm_bytes + col_bytes + idx_bytes

    xs = [p[0] for p in mb.positions]
    ys = [p[1] for p in mb.positions]
    zs = [p[2] for p in mb.positions]

    gltf = {
        "asset": {"version": "2.0", "generator": "Net108Khai Autumn Maple Generator"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "AutumnMapleCourtyard"}],
        "materials": [
            {
                "name": "VertexColorMat",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.82,
                },
                "doubleSided": True,
            }
        ],
        "meshes": [
            {
                "name": "AutumnMapleMesh",
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "COLOR_0": 2},
                        "indices": 3,
                        "material": 0,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": 0, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": len(pos_bytes), "byteLength": len(nrm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": len(pos_bytes) + len(nrm_bytes), "byteLength": len(col_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": len(pos_bytes) + len(nrm_bytes) + len(col_bytes), "byteLength": len(idx_bytes), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(mb.positions),
                "type": "VEC3",
                "min": [min(xs), min(ys), min(zs)],
                "max": [max(xs), max(ys), max(zs)],
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": len(mb.normals),
                "type": "VEC3",
            },
            {
                "bufferView": 2,
                "componentType": 5126,
                "count": len(mb.colors),
                "type": "VEC3",
            },
            {
                "bufferView": 3,
                "componentType": 5125,
                "count": len(mb.indices),
                "type": "SCALAR",
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    rem = len(json_bytes) % 4
    if rem:
        json_bytes += b" " * (4 - rem)

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total_len))
        f.write(struct.pack("<I4s", len(json_bytes), b"JSON"))
        f.write(json_bytes)
        f.write(struct.pack("<I4s", len(bin_blob), b"BIN\x00"))
        f.write(bin_blob)


if __name__ == "__main__":
    mesh = build_scene()
    export_glb(mesh, OUT_PATH)
    print(f"Generated {OUT_PATH} ({os.path.getsize(OUT_PATH):,} bytes, {len(mesh.indices)//3:,} triangles)")
