"""Turns ROOM 2.3dm into one light web model: public/scene/room.glb.

Run again whenever the Rhino file changes:
    python scripts/build-room.py            (needs: rhino3dm numpy trimesh fast-simplification scipy scikit-image embreex)

Everything stays in Rhino's inches. Rhino is Z-up, the web is Y-up.
Objects are picked by their order in the Rhino file, so if objects are added or
deleted, update the PARTS table below.
"""
import sys
from pathlib import Path

import numpy as np
import rhino3dm as rh
import trimesh

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/scene/room.glb"

# Set furniture that was modeled above or below the floor down onto it.
def lift(dz):
    return lambda v: v + np.array([0, 0, dz])


def shift(dx):
    return lambda v: v + np.array([dx, 0, 0])


def squeeze(centre, by):
    """Brings a room's side walls in towards `centre` by `by` inches each, shortening its back wall to match."""
    return lambda v: np.column_stack((np.where(v[:, 0] < centre, v[:, 0] + by, v[:, 0] - by), v[:, 1], v[:, 2]))


# name -> (Rhino object indexes, max triangles, optional move)
# The rooms run in a row along x. Skipped on purpose: objects 0-13 are block sources; curves (20, 28-30, 40-44, 48, 50,
# 56-59, 71, 73, 80-82, 90-113, 165); 34, 39, 68-70, 72, 74 repeat parts that are already whole; 114-119 are working
# copies of the finger and phone modelled outside the rooms; 147, 157 and 158 are copies of the bedroom desk (156) and
# would flicker against it; 151 and 152 are the say it back finger, which the site draws so it can wag.
# Drawn in the site code instead: the rugs (21, 22), folding screen (49), the installation floor (128), the say it back
# card (154), the don't judge me laptop (148) and the bedding on CASSI's mattress (143).
# The Film and Installations rooms were moved along in Rhino to make room for the bedroom: they are moved back here,
# so the site's own positions for their screens and lights still line up. The site moves each room into its category row.
# Objects are picked by their order in the Rhino file: if objects are added or deleted, update this table.
FILM_MOVE = shift(-161.0415)
INSTALLATIONS_MOVE = shift(-165.4285)
PARTS = {
    "walls-professional": ([60], None, None),
    "walls-sculptural": ([89], None, None),
    "walls-bedroom": ([130], None, squeeze(260.17, 38)),  # the site draws the bedroom smaller; its walls come in to fit
    "walls-video": ([127], None, FILM_MOVE),
    "walls-installations": ([129], None, INSTALLATIONS_MOVE),
    "tv-stand": ([19], None, None),
    "log": ([52], None, None),
    "tv": ([16], None, None),
    "polaroid-table": ([17], None, None),
    "camera": ([14, 15], 24000, None),
    "rock": ([23, 24, 25], 9000, None),
    "landline-table": ([18], None, None),
    "plate-left": ([27], None, None),
    "plate-right": ([26], None, None),
    "cushions": ([31, 33], 6000, None),
    "cushion-buttons": ([32, 36, 37, 38], 2000, None),
    "gameboy": ([146], 7000, None),
    "gameboy-button": ([144], None, None),
    "gameboy-dpad": ([145], None, None),
    "frame": ([155], None, None),
    "finger-box": ([153], None, None),
    "phone": ([149], 1500, None),
    "bed-frame": ([131, 132, 133, 136, 139, 140, 141, 142], None, None),
    "nightstand": ([150], None, None),
    "desk": ([156], None, None),
    "cassi-neck": ([159], 2500, None),
    "cassi-body": ([164], 3000, None),
    "cassi-skirt": ([161], 2500, None),
    "cassi-legs": ([162, 163], 1500, None),
    "benches": ([120, 121, 122, 123, 125, 126], None, FILM_MOVE),
    "film-screen": ([124], None, FILM_MOVE),
    "control-table": ([67], None, None),
    "deck-wheel": ([76], 5000, None),
    "deck-compass": ([86], 6000, None),
    "deck-sensor": ([87], 3000, None),
    "deck-button": ([88], 800, None),
    "deck-switch-bases": ([77, 78, 79], 1500, None),
    "deck-switches": ([83, 84, 85], None, None),
    "gorillaz-screen": ([75], None, None),
    "breadboard-table": ([66], None, None),
    "bulletin-board": ([61], None, None),
    "monitor": ([65], None, lift(1.5)),
}
# CASSI's head is a face scan linked into Rhino as a block (object 160); build_head() cleans it up.
HEAD = 160
# CASSI's dress, so the site can wrap lace around it: one texture repeat every this many inches.
LACE_TILE = 3.0
LACE = {"cassi-body", "cassi-skirt"}

def to_trimesh(geo, model=None):
    if isinstance(geo, rh.InstanceReference):
        definition = next(d for d in model.InstanceDefinitions if d.Id == geo.ParentIdefId)
        matrix = np.array(geo.Xform.ToFloatArray(True), dtype=float).reshape(4, 4)
        members = [model.Objects.FindId(i).Geometry for i in definition.GetObjectIds()]
        members = [g for g in members if not isinstance(g, rh.Curve)]  # a block can hold the curves it was drawn from
        return [m.copy().apply_transform(matrix) for g in members for m in to_trimesh(g, model)]
    if isinstance(geo, rh.Mesh):
        sources = [geo]
    elif isinstance(geo, rh.Extrusion):
        sources = [geo.GetMesh(rh.MeshType.Any)]
    elif isinstance(geo, rh.Brep):
        sources = [f.GetMesh(rh.MeshType.Any) for f in geo.Faces]
    else:
        raise TypeError(type(geo))
    out = []
    for m in filter(None, sources):
        v = np.array([[m.Vertices[i].X, m.Vertices[i].Y, m.Vertices[i].Z] for i in range(len(m.Vertices))])
        tris = []
        for i in range(len(m.Faces)):
            a, b, c, d = tuple(m.Faces[i])[:4]
            tris.append((a, b, c))
            if c != d:
                tris.append((a, c, d))
        out.append(trimesh.Trimesh(v, np.array(tris), process=False))
    return out


def finish(mesh, limit, offset):
    mesh.merge_vertices()
    if limit and len(mesh.faces) > limit:
        mesh = mesh.simplify_quadric_decimation(face_count=limit)
    if offset is not None:
        mesh.vertices = offset(mesh.vertices)
        mesh.fix_normals()
    # Rhino Z-up -> web Y-up
    mesh.vertices = np.column_stack((mesh.vertices[:, 0], mesh.vertices[:, 2], -mesh.vertices[:, 1]))
    return trimesh.graph.smooth_shade(mesh, angle=np.radians(32))


def bake_camera_shading(mesh):
    """Paints the look of the real camera into its vertices: shadowed recesses, black spray, speckle."""
    rng = np.random.default_rng(7)
    v, n = mesh.vertices.view(np.ndarray), mesh.vertex_normals
    rays = 36
    reach = 1.15  # inches: how far away a surface can be and still shade a recess

    # Fire rays out of every point. The more that hit the camera nearby, the darker it sits.
    directions = rng.normal(size=(len(v), rays, 3))
    directions /= np.linalg.norm(directions, axis=2, keepdims=True)
    facing = np.sum(directions * n[:, None], axis=2, keepdims=True)
    directions = directions * np.sign(facing + 1e-9) + n[:, None] * 0.35
    directions /= np.linalg.norm(directions, axis=2, keepdims=True)
    origins = np.repeat(v + n * 0.008, rays, axis=0)
    _, ray_ids, hits = mesh.ray.intersects_id(origins, directions.reshape(-1, 3), multiple_hits=False, return_locations=True)
    blocked = np.zeros(len(origins))
    blocked[ray_ids] = np.clip(1 - np.linalg.norm(hits - origins[ray_ids], axis=1) / reach, 0, 1)
    occlusion = blocked.reshape(-1, rays).mean(axis=1)

    # Smooth out ray noise across neighbouring points.
    neighbors = mesh.vertex_neighbors
    for _ in range(2):
        occlusion = np.array([(o + occlusion[nb].mean()) / 2 if len(nb) else o for o, nb in zip(occlusion, neighbors)])

    low, high = v[:, 1].min(), v[:, 1].max()
    h = (v[:, 1] - low) / (high - low)
    fade = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    spray = 0.72 * (1 - fade(h / 0.2))  # heavy at the base
    spray += 0.3 * np.exp(-(((h - 0.47) / 0.045) ** 2))  # along the seam between the two halves
    spray += 0.2 * fade((h - 0.82) / 0.18)  # dusting over the top
    cloud = np.sin(v[:, 0] * 2.3 + 1.1) * np.sin(v[:, 2] * 2.9 + 0.4) * np.sin(v[:, 1] * 2.1)
    spray = np.clip(spray * (0.8 + 0.35 * cloud), 0, 0.85)

    shade = 0.95 * (0.3 + 0.7 * (1 - np.clip(occlusion * 1.45, 0, 1)) ** 1.35) * (1 - spray)
    speckle = rng.random(len(v))
    shade[speckle < 0.035] *= 0.55
    shade[speckle > 0.97] *= 1.06
    linear = np.clip(shade, 0, 1) ** 2.2  # glTF vertex colours are stored as linear light
    warm = np.column_stack((linear, linear * 0.985, linear * 0.95, np.ones(len(v))))
    mesh.visual = trimesh.visual.ColorVisuals(mesh, vertex_colors=(warm * 255).round().astype(np.uint8))


def build_head(model):
    """CASSI's head from the face scan the Rhino block links to. The scan is a face rising out of a flat sheet, open
    at the back: cut the face out along its oval, smooth away the scan's noise, and close it with a rounded back."""
    from scipy import ndimage
    from skimage import measure

    ref = model.Objects[HEAD].Geometry
    source = next(d for d in model.InstanceDefinitions if d.Id == ref.ParentIdefId).SourceArchive
    scan = trimesh.util.concatenate(list(trimesh.load(source).geometry.values()))
    scan = trimesh.Trimesh(scan.vertices, scan.faces)

    # How high the scan rises at each point, seen from in front of the face (the scan's +y).
    step = 0.012
    lo, hi = scan.bounds
    xs, zs = np.arange(lo[0], hi[0], step), np.arange(lo[2], hi[2], step)
    X, Z = np.meshgrid(xs, zs, indexing="ij")
    origins = np.column_stack((X.ravel(), np.full(X.size, hi[1] + 1), Z.ravel()))
    hits, rays, _ = scan.ray.intersects_location(origins, np.tile([0, -1, 0], (X.size, 1)), multiple_hits=False)
    height = np.full(X.size, np.nan)
    height[rays] = hits[:, 1]
    height = height.reshape(X.shape)

    # The face is the raised oval around the highest point, the nose. Fit an ellipse to it for a clean cut.
    nose = np.unravel_index(np.nanargmax(height), height.shape)
    labels, _ = ndimage.label(np.nan_to_num(height) > 0.78)
    face = ndimage.binary_fill_holes(ndimage.binary_opening(labels == labels[nose], iterations=3))
    pts = np.column_stack((X[face], Z[face]))
    centre = pts.mean(0)
    spread, axes = np.linalg.eigh(np.cov((pts - centre).T))
    radii = 2.0 * np.sqrt(spread) * 1.04
    local = (np.column_stack((X.ravel(), Z.ravel())) - centre) @ axes
    r = np.hypot(local[:, 0] / radii[0], local[:, 1] / radii[1]).reshape(X.shape)

    # A smooth front that eases down to the rim, and a rounded back behind it.
    front = ndimage.gaussian_filter(np.where(np.isnan(height), np.nanmedian(height[face]), height), 1.6)
    rim = np.median(front[(r > 0.92) & (r < 1.0)])
    front = rim + (front - rim) * np.clip((1 - r) / 0.12, 0, 1) ** 0.5
    back = rim - 0.62 * np.sqrt(np.clip(1 - r ** 2, 0, 1))

    # The solid between them, inside the oval, and its surface.
    ys = np.arange(back.min() - 2 * step, front.max() + 2 * step, step)
    field = np.minimum(front[:, :, None] - ys, ys - back[:, :, None])
    field = np.minimum(field, (1 - r)[:, :, None] * 0.5)
    field[r >= 1] = -1
    verts, tris, _, _ = measure.marching_cubes(field, 0, spacing=(step, step, step))
    verts = (verts + np.array([xs[0], zs[0], ys[0]]))[:, [0, 2, 1]]  # the field's axes are (x, z, y)
    head = max(trimesh.Trimesh(verts, tris).split(only_watertight=False), key=lambda b: len(b.faces))
    trimesh.smoothing.filter_taubin(head, lamb=0.5, nu=-0.53, iterations=25)
    head = head.simplify_quadric_decimation(face_count=8000)

    # Rhino brings the scan in as a block: metres to inches, its y-up to Rhino's z-up, then the block's own placement.
    v = np.column_stack((head.vertices[:, 0], -head.vertices[:, 2], head.vertices[:, 1])) * 39.3701
    place = np.array(ref.Xform.ToFloatArray(True), dtype=float).reshape(4, 4)
    head.vertices = v @ place[:3, :3].T + place[:3, 3]
    head.fix_normals()
    return head


def build_hair(head):
    """CASSI's hair as one smooth mass, like the long dark hair in her photos: it caps the back and top of her head,
    leaves the face clear, and falls in two broad lobes over the pillows and down beside her body.
    Drawn as a smooth field around a few guide curves (Rhino inches), then its surface."""
    from skimage import measure

    centre = head.centroid
    face = np.array([0, -0.7, 0.7]) / np.hypot(0.7, 0.7)  # the way her face looks, from the scan's placement
    blobs = []  # (point, radii)

    def strand(points, r0, r1, flat1, samples=120):
        """A lobe along a curve that thins out sleekly from radius r0 to r1, flattening by `flat1` as it lies down."""
        pts = np.array(points, float)
        seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        at = np.concatenate([[0], np.cumsum(seg)]) / seg.sum()
        for t in np.linspace(0, 1, samples):
            p = np.array([np.interp(t, at, pts[:, k]) for k in range(3)])
            r = r1 + (r0 - r1) * (1 - t) ** 1.3
            flat = 1 + (flat1 - 1) * t
            blobs.append((p, np.array([r, r, r / flat]), seg.sum() / samples))

    half = (head.bounds[1] - head.bounds[0]) / 2
    cap = (centre - face * 1.6 + np.array([0, 0, 1.6]), half * 1.18 / 0.83, None)
    for side in (-1, 1):
        x = centre[0]
        strand([[x + side * 5.5, centre[1] + 1.5, centre[2] - 1], [x + side * 10, centre[1] - 1, centre[2] - 10],
                [x + side * 15, 31, 31.5], [x + side * 18.5, 16, 28], [x + side * 20, 0, 26.6], [x + side * 19.5, -8, 26.2]],
               4.8, 0.8, 2.2)
    strand([[centre[0], centre[1] + 2, centre[2] - 2], [centre[0], 39, 40], [centre[0], 37, 31]], 6.0, 2.5, 1.4, 60)

    step = 0.45
    lo = np.array([centre[0] - 30, -14, 22.0])
    hi = np.array([centre[0] + 30, 50, centre[2] + 12])
    axes = [np.arange(lo[k], hi[k], step) for k in range(3)]
    P = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    field = np.exp(-np.sum(((P - cap[0]) / cap[1]) ** 2, -1))
    for p, radii, spacing in blobs:
        field += spacing / (radii[0] * np.sqrt(np.pi)) * np.exp(-np.sum(((P - p) / radii) ** 2, -1))
    # Clear the face: nothing in front of the face, close to the head.
    ahead = (P - centre) @ face
    near = np.linalg.norm(P - centre, axis=-1) < 15
    field = np.where(near, field * np.clip((1.2 - ahead) / 2.0, 0, 1), field)
    verts, tris, _, _ = measure.marching_cubes(field, 0.5, spacing=(step, step, step))
    hair = trimesh.Trimesh(verts + lo, tris[:, ::-1])
    hair = max(hair.split(only_watertight=False), key=lambda b: len(b.faces))
    trimesh.smoothing.filter_taubin(hair, lamb=0.5, nu=-0.53, iterations=20)
    hair = hair.simplify_quadric_decimation(face_count=5000)
    hair.fix_normals()
    return hair


def wrap_uvs(mesh, tile):
    """Texture coordinates that wrap around a tube-like shape (CASSI's dress), in inches / tile, so a pattern keeps
    its size everywhere; flat ends get it laid flat. Each triangle gets its own corners, so there are no seams."""
    v = mesh.vertices.view(np.ndarray)
    centre = v.mean(0)
    _, _, axes = np.linalg.svd(v - centre, full_matrices=False)
    along, a, b = axes[0], axes[1], axes[2]
    rel = v - centre
    radius = np.linalg.norm(rel - np.outer(rel @ along, along), axis=1).mean()
    angle = np.arctan2(rel @ b, rel @ a)
    corners = mesh.faces
    u = angle[corners]
    # A triangle that straddles the back seam: bring its corners onto the same side.
    u = np.where((u.max(1, keepdims=True) - u.min(1, keepdims=True) > np.pi) & (u < 0), u + 2 * np.pi, u)
    uv = np.stack((u * radius / tile, (rel @ along)[corners] / tile), axis=-1)
    # Flat ends facing along the tube (the skirt's hem, the body's ends) can't be wrapped: lay the lace flat on them.
    ends = np.abs(mesh.face_normals @ along) > 0.7
    uv[ends] = np.stack(((rel @ a)[corners[ends]], (rel @ b)[corners[ends]]), axis=-1) / tile
    uv = uv.reshape(-1, 2)
    normals = mesh.vertex_normals[corners].reshape(-1, 3)
    out = trimesh.Trimesh(v[corners].reshape(-1, 3), np.arange(len(corners) * 3).reshape(-1, 3), process=False)
    out.vertex_normals = normals
    out.visual = trimesh.visual.TextureVisuals(uv=uv)
    return out


def left_wall(pieces):
    """The Rhino rooms only have a back and a right wall. Add a matching left wall, so no room's side is left open."""
    lo, hi = trimesh.util.concatenate(pieces).bounds
    thick = 4.25
    return trimesh.creation.box(
        extents=[thick, hi[1] - lo[1], hi[2] - lo[2]],
        transform=trimesh.transformations.translation_matrix([lo[0] + thick / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]),
    )


def main():
    model = rh.File3dm.Read(str(ROOT / "ROOM 2.3dm"))
    scene = trimesh.Scene()
    total = 0
    for name, (ids, limit, offset) in PARTS.items():
        pieces = [p for i in ids for p in to_trimesh(model.Objects[i].Geometry, model)]
        if name.startswith("walls-"):
            pieces.append(left_wall(pieces))
        mesh = finish(trimesh.util.concatenate(pieces), limit, offset)
        if name == "camera":
            bake_camera_shading(mesh)
        if name in LACE:
            mesh = wrap_uvs(mesh, LACE_TILE)
        scene.add_geometry(mesh, node_name=name, geom_name=name)
        total += len(mesh.faces)
        print(f"{name:22s}{len(mesh.faces):8d} triangles")
    head = build_head(model)
    for name, mesh in (("cassi-head", head), ("cassi-hair", build_hair(head))):
        mesh = finish(mesh, None, None)
        scene.add_geometry(mesh, node_name=name, geom_name=name)
        total += len(mesh.faces)
        print(f"{name:22s}{len(mesh.faces):8d} triangles")
    OUT.write_bytes(scene.export(file_type="glb", include_normals=True))
    print(f"total {total} triangles, {OUT.stat().st_size / 1e6:.1f} MB -> {OUT}", file=sys.stderr)


if __name__ == "__main__":
    main()
