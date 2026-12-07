"""Turns one tuft from ../grass3.3dm into a tiny web model: public/scene/grass.glb.

The Rhino patch is 100 copies of the same 7-blade tuft (about 500,000 triangles).
The site only needs one light tuft, which it draws many times.

    python scripts/build-grass.py     (needs: rhino3dm numpy trimesh fast-simplification scipy)
"""
from pathlib import Path

import numpy as np
import rhino3dm as rh
import trimesh

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/scene/grass.glb"
TRIS_PER_BLADE = 32
CM_TO_INCHES = 1 / 2.54


def to_trimesh(geo):
    sources = [f.GetMesh(rh.MeshType.Any) for f in geo.Faces] if isinstance(geo, rh.Brep) else [geo.GetMesh(rh.MeshType.Any)]
    parts = []
    for m in filter(None, sources):
        v = np.array([[m.Vertices[i].X, m.Vertices[i].Y, m.Vertices[i].Z] for i in range(len(m.Vertices))])
        tris = []
        for i in range(len(m.Faces)):
            a, b, c, d = tuple(m.Faces[i])[:4]
            tris.append((a, b, c))
            if c != d:
                tris.append((a, c, d))
        parts.append(trimesh.Trimesh(v, np.array(tris), process=False))
    return trimesh.util.concatenate(parts)


def main():
    model = rh.File3dm.Read(str(ROOT.parent / "grass3.3dm"))
    blades = {}
    for obj in model.Objects:
        if isinstance(obj.Geometry, (rh.Brep, rh.Extrusion)):
            mesh = to_trimesh(obj.Geometry)
            blades.setdefault(len(mesh.faces), mesh)  # first copy of each of the 7 blade shapes

    light = []
    for mesh in blades.values():
        mesh.merge_vertices()
        if len(mesh.faces) > TRIS_PER_BLADE:
            mesh = mesh.simplify_quadric_decimation(face_count=TRIS_PER_BLADE)
        light.append(mesh)
    tuft = trimesh.util.concatenate(light)

    low, high = tuft.bounds
    tuft.apply_translation([-(low[0] + high[0]) / 2, -(low[1] + high[1]) / 2, -low[2]])
    tuft.apply_scale(CM_TO_INCHES)
    tuft.vertices = np.column_stack((tuft.vertices[:, 0], tuft.vertices[:, 2], -tuft.vertices[:, 1]))
    tuft = trimesh.graph.smooth_shade(tuft, angle=np.radians(40))

    scene = trimesh.Scene()
    scene.add_geometry(tuft, node_name="grass", geom_name="grass")
    OUT.write_bytes(scene.export(file_type="glb", include_normals=True))
    size = tuft.bounds[1] - tuft.bounds[0]
    print(f"{len(blades)} blades, {len(tuft.faces)} triangles, {size.round(2).tolist()} in, {OUT.stat().st_size / 1e3:.0f} KB")


if __name__ == "__main__":
    main()
