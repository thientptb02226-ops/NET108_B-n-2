"""Build ten original, illustrative stationery GLBs (not manufacturer scans).

Uses the existing numpy/trimesh/shapely/mapbox_earcut/Pillow toolchain.
Run: python scripts/generate_stationery_models.py
"""
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
import trimesh
from shapely.geometry import box as rectangle

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "Chatbot-Frontend/public/assets/models"
CREAM = (242, 233, 212)
INK = (35, 59, 64)
GOLD = (183, 145, 83)
PASTELS = [(181, 200, 175), (223, 175, 161), (228, 205, 139), (168, 193, 207), (192, 177, 205), (217, 185, 192)]


def material(color, metal=0, rough=.55, alpha=255):
    return trimesh.visual.material.PBRMaterial(
        baseColorFactor=[*color, alpha], metallicFactor=metal, roughnessFactor=rough,
        alphaMode="BLEND" if alpha < 255 else "OPAQUE", doubleSided=alpha < 255)


def add(scene, mesh, color, metal=0, rough=.55):
    mesh.visual = trimesh.visual.TextureVisuals(material=material(color, metal, rough))
    scene.add_geometry(mesh)
    return mesh


def box(scene, size, center, color, radius=0, metal=0, rough=.55):
    w, h, d = size
    if radius:
        outline = rectangle(-w/2+radius, -h/2+radius, w/2-radius, h/2-radius).buffer(radius, quad_segs=5)
        mesh = trimesh.creation.extrude_polygon(outline, d, engine="earcut")
        mesh.apply_translation((0, 0, -d/2))
    else:
        mesh = trimesh.creation.box(extents=size)
    mesh.apply_translation(center)
    return add(scene, mesh, color, metal, rough)


def cylinder(scene, radius, length, center, color, sections=32, metal=0, cone=False):
    mesh = (trimesh.creation.cone(radius, length, sections=sections) if cone else
            trimesh.creation.cylinder(radius, length, sections=sections))
    mesh.apply_transform(trimesh.transformations.rotation_matrix(np.pi/2, (1, 0, 0)))
    mesh.apply_translation(center)
    return add(scene, mesh, color, metal)


def font(size, bold=False):
    path = Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default(size=size)


def panel(scene, size, center, image):
    w, h = size
    mesh = trimesh.Trimesh(vertices=[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]],
                           faces=[[0,1,2],[0,2,3]], process=False)
    mesh.apply_translation(center)
    mesh.visual = trimesh.visual.TextureVisuals(uv=[[0,0],[1,0],[1,1],[0,1]],
        material=trimesh.visual.material.PBRMaterial(baseColorTexture=image, roughnessFactor=.8, doubleSided=True))
    scene.add_geometry(mesh)


def label(title, subtitle, background, foreground=CREAM):
    image = Image.new("RGB", (512, 640), background)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((28,28,484,612), 12, outline=foreground, width=2)
    draw.line((160,160,352,160), fill=foreground, width=3)
    draw.text((256,230), title, font=font(38, True), fill=foreground, anchor="mm")
    draw.text((256,286), subtitle, font=font(18), fill=foreground, anchor="mm")
    draw.text((256,535), "N E T 1 0 8", font=font(16), fill=foreground, anchor="mm")
    return image


def notebook(planner=False):
    scene = trimesh.Scene()
    cover = (117,75,51) if planner else (186, 120, 127)
    box(scene, (.98,1.39,.16), (0,0,0), CREAM, .035)
    for z in [-.105,.105]:
        box(scene, (1.04,1.46,.035), (0,0,z), cover, .045, rough=.85)
    box(scene, (.065,1.46,.24), (-.49,0,0), cover, .025)
    for y in np.linspace(-.66,.66,35):
        box(scene, (.008,.004,.145), (.493,y,0), (205,193,171))
    panel(scene, (.83,1.16), (.015,.015,.124), label("PLANNER" if planner else "NOTEBOOK", "DAILY / WEEKLY" if planner else "DOT GRID / A5", cover))
    box(scene, (.035,1.48,.018), (.37,0,.137), (62,54,45) if planner else (126,71,80), .012)
    box(scene, (.055,.3,.012), (-.27,-.81,-.02), GOLD, .008)
    if planner:
        for x in np.linspace(-.42,.44,22):
            for y in [-.68,.68]:
                box(scene, (.015,.004,.003), (x,y,.124), (206,172,122))
    return scene


def pens(highlighter=False):
    scene = trimesh.Scene()
    count = 6 if highlighter else 5
    for i in range(count):
        x = (i-(count-1)/2)*(.25 if highlighter else .22)
        y = .055*np.sin(i)
        color = PASTELS[i] if highlighter else [(35,71,86),(38,96,87),(64,83,127),(165,89,77),(171,139,62)][i]
        if highlighter:
            box(scene, (.19,.94,.16), (x,y-.15,0), (39,51,60), .055)
            box(scene, (.21,.43,.18), (x,y+.49,0), color, .055)
            box(scene, (.14,.025,.10), (x,y+.72,0), color, .015)
            box(scene, (.035,.30,.025), (x+.056,y+.51,.102), color, .012)
            box(scene, (.19,.025,.16), (x,y+.255,0), CREAM)
        else:
            cylinder(scene,.055,1.04,(x,y,0),color)
            cylinder(scene,.062,.32,(x,y+.57,0),color)
            cylinder(scene,.058,.018,(x,y-.41,0),GOLD,metal=.65)
            cylinder(scene,.045,.15,(x,y-.53,0),(172,183,184),metal=.7,cone=True)
            cylinder(scene,.009,.042,(x,y-.69,0),INK)
            box(scene,(.023,.29,.028),(x+.037,y+.59,.064),GOLD,.008,metal=.7)
            for yy in np.linspace(-.35,-.14,7):
                cylinder(scene,.058,.006,(x,yy+y,0),INK)
    return scene


def organizer():
    scene = trimesh.Scene()
    ivory=(225,224,209)
    for x in [-.38,.38]:
        box(scene,(.63,.065,.86),(x,-.62,0),ivory,.025)
        box(scene,(.63,1.28,.04),(x,0,-.42),ivory,.018)
        for edge in [-.30,.30]:
            # Sloping side profile: tall at the back and low at the front.
            profile=trimesh.Trimesh(vertices=[[-.025,-.62,-.42],[-.025,.66,-.42],[-.025,-.17,.42],[-.025,-.62,.42],
                                            [.025,-.62,-.42],[.025,.66,-.42],[.025,-.17,.42],[.025,-.62,.42]],
                faces=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]])
            profile.apply_translation((x+edge,0,0));add(scene,profile,ivory)
        box(scene,(.63,.43,.04),(x,-.42,.42),ivory,.02)
        for j in range(3):
            xx=x-.17+j*.17
            box(scene,(.12,1.02,.53),(xx,-.09,-.06),[(78,106,96),(206,191,161),(192,161,137)][j],.01)
            box(scene,(.085,.12,.008),(xx,.19,.21),CREAM,.008)
    return scene


def folder():
    scene=trimesh.Scene()
    box(scene,(1.28,.98,.055),(0,0,-.15),(89,117,105),.055)
    for i in range(12):
        z=-.12+i*.023
        box(scene,(1.22,.84,.009),(0,-.055,z),[(209,213,191),(186,201,181)][i%2],.025)
        box(scene,(.17,.09,.012),(-.48+(i%6)*.19,.39,z),PASTELS[i%6],.012)
    box(scene,(1.29,.70,.045),(0,-.15,.17),(116,144,125),.035)
    box(scene,(1.26,.22,.03),(0,.30,.205),(102,130,113),.035)
    cylinder(scene,.04,.025,(0,.27,.24),GOLD,metal=.7)
    panel(scene,(.62,.24),(0,-.12,.197),label("DOCUMENTS","A4 / 12 POCKETS",(116,144,125)))
    return scene


def pencils():
    scene=trimesh.Scene()
    for i in range(3):
        x=(i-1)*.23
        cylinder(scene,.066,1.29,(x,.08,0),[(196,151,72),(34,88,70),(182,111,79)][i],sections=6)
        cylinder(scene,.067,.10,(x,.775,0),(184,183,170),sections=24,metal=.7)
        cylinder(scene,.059,.14,(x,.89,0),(205,147,142))
        cylinder(scene,.066,.21,(x,-.565,0),(213,180,125),sections=6,cone=True)
        cylinder(scene,.018,.075,(x,-.745,0),(47,48,49),sections=6,cone=True)
    return scene


def ruler():
    scene=trimesh.Scene()
    box(scene,(1.85,.31,.04),(0,0,0),(188,210,212),.015,rough=.24)
    image=Image.new('RGB',(1536,256),(199,219,218));draw=ImageDraw.Draw(image)
    for i in range(151):
        x=30+i*9.8;length=76 if i%5==0 else 36
        draw.line((x,10,x,length),fill=INK,width=2)
        if i%5==0:draw.text((x,95),str(i//5),font=font(19),fill=INK,anchor='mm')
    draw.text((768,205),'30 cm / METRIC',font=font(24,True),fill=INK,anchor='mm')
    panel(scene,(1.82,.29),(0,0,.021),image)
    # A second ruler lies behind to give the thin product readable depth.
    mesh=box(scene,(1.78,.30,.035),(0,-.13,-.075),(153,186,188),.014)
    mesh.apply_transform(trimesh.transformations.rotation_matrix(.10,(0,0,1)))
    return scene


def notes():
    scene=trimesh.Scene()
    for i,color in enumerate(PASTELS[:4]):
        x=-.37+(i%2)*.72;y=.36-(i//2)*.72;z=(i%2)*.04
        box(scene,(.65,.64,.10),(x,y,z),color,.012)
        for j in range(6):box(scene,(.65,.002,.097),(x,y-.28+j*.009,z),tuple(max(0,c-22) for c in color))
        box(scene,(.64,.08,.004),(x,y+.24,z+.052),tuple(max(0,c-10) for c in color))
    for i,color in enumerate(PASTELS):
        box(scene,(.12,.39,.016),(-.38+i*.15,-.18,.18),color,.008)
    return scene


def tape():
    scene=trimesh.Scene()
    for i,color in enumerate(PASTELS[:3]):
        mesh=trimesh.creation.annulus(r_min=.21,r_max=.34,height=.20,sections=64)
        mesh.apply_transform(trimesh.transformations.rotation_matrix(.15*(i-1),(0,1,0)))
        mesh.apply_translation(((i-1)*.61,.12*np.sin(i*2),0))
        add(scene,mesh,color,rough=.9)
        core=trimesh.creation.annulus(r_min=.18,r_max=.21,height=.202,sections=48)
        core.apply_translation(((i-1)*.61,.12*np.sin(i*2),0));add(scene,core,CREAM)
        for angle in np.linspace(0,2*np.pi,16,endpoint=False):
            x=(i-1)*.61+.275*np.cos(angle);y=.12*np.sin(i*2)+.275*np.sin(angle)
            box(scene,(.025,.025,.002),(x,y,.106),CREAM,.008)
    box(scene,(.19,.48,.006),(.71,-.36,.03),PASTELS[2],.01)
    return scene


BUILDERS = {'planner':lambda:notebook(True), 'gel-pens':lambda:pens(), 'highlighters':lambda:pens(True),
            'organizer':organizer,'notebook':notebook,'folder':folder,'pencils':pencils,'ruler':ruler,'sticky-notes':notes,'washi-tape':tape}


def main():
    OUT.mkdir(parents=True,exist_ok=True)
    for key,builder in BUILDERS.items():
        scene=builder()
        scene.metadata.update({'title':key,'purpose':'Illustrative stationery product model; not a manufacturer scan','generator':'Net108Khai procedural geometry'})
        scene.apply_translation(-scene.bounds.mean(axis=0))
        data=scene.export(file_type='glb')
        loaded=trimesh.load(BytesIO(data),file_type='glb',force='scene')
        assert loaded.geometry and np.isfinite(loaded.bounds).all() and (loaded.extents>0).all(),key
        assert all(len(mesh.faces)>0 for mesh in loaded.geometry.values()),key
        assert all(mesh.is_watertight and mesh.is_winding_consistent and mesh.volume>0
                   for mesh in loaded.geometry.values() if len(mesh.faces)>2),key
        assert len(data)<1_500_000,key
        (OUT/f'stationery-{key}.glb').write_bytes(data)
        print(f'{key}: {len(loaded.geometry)} meshes, {len(data)//1024} KiB')


if __name__=='__main__':
    main()
