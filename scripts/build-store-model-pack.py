"""Generate a reviewable GLB/thumbnail pack for the catalog snapshot; no UI/DB writes.
Run collect-model-catalog.mjs first. Uses the existing trimesh/Pillow toolchain.
"""
from pathlib import Path
from io import BytesIO
import hashlib
import json
import math
import re
import unicodedata
import zipfile
import numpy as np
import trimesh
from PIL import Image, ImageDraw
from shapely.geometry import Polygon
import generate_stationery_models as base

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/commerce-models'
PUBLIC = ROOT / 'Chatbot-Frontend/public'
CREAM, GOLD, INK = base.CREAM, base.GOLD, base.INK


def plain(value):
    return ''.join(c for c in unicodedata.normalize('NFD', value.lower().replace('đ', 'd')) if unicodedata.category(c) != 'Mn')


def color_for(name, fallback):
    text = plain(name)
    for words, color in [(['onyx', 'den', 'carbon', 'espresso'], (46, 48, 49)),
                         (['caramel', 'nau', 'walnut', 'oc cho'], (151, 103, 66)),
                         (['olive', 'forest', 'xanh rung', 'emerald', 'sage', 'xanh la'], (85, 112, 81)),
                         (['navy', 'bien xanh', 'xanh', 'blue'], (69, 108, 139)),
                         (['hong', 'peach', 'dao'], (224, 165, 147)),
                         (['vang', 'gold', 'mimosa', 'brass'], (210, 166, 63)),
                         (['kem', 'cream', 'ivory', 'sand', 'cat am', 'trang', 'oak', 'soi'], (227, 214, 185)),
                         (['slate', 'xam', 'grey', 'silver', 'bac'], (151, 164, 169))]:
        if any(word in text for word in words):
            return color
    return fallback


def kind_for(product):
    n = plain(product['name'])
    if product['category'] == 'books': return 'book'
    rules = [(['set ao', 'co-ord'], 'coord'), (['cardigan'], 'cardigan'), (['blazer', 'ao khoac'], 'blazer'),
             (['hoodie'], 'hoodie'), (['sweater'], 'sweater'),
             (['blouse'], 'blouse'), (['chan vay', 'skirt'], 'skirt'), (['dam ', 'dress', 'vay lien'], 'dress'),
             (['quan ', 'trousers'], 'pants'), (['mu luoi'], 'cap'), (['ao so mi', 'shirt'], 'shirt'),
             (['ao thun'], 'tee'), (['tote', 'tui qua sach'], 'tote'),
             (['bookmark'], 'bookmark'), (['hoc tap', 'doc sach'], 'giftbox')]
    if product['category'] == 'fashion':
        for words, kind in rules:
            if any(word in n for word in words): return kind
        raise ValueError(f'Unclassified apparel {product["name"]}')
    rules = [(['bop', 'pouch', 'hop but vai', 'tui dung phu kien', 'vi /'], 'pouch'),
             (['coc su'], 'mug'), (['tote', 'tui qua sach'], 'tote'), (['khung anh'], 'frame'),
             (['moc khoa'], 'keychain'), (['sticker'], 'sticker'), (['bookmark'], 'bookmark'),
             (['thiep'], 'card'), (['lich de ban', 'bang ke hoach'], 'calendar'),
             (['hop qua', 'bo qua'], 'giftbox'), (['den ban'], 'lamp'), (['dong ho'], 'clock'),
             (['binh nuoc'], 'bottle'), (['lot ban'], 'mat'), (['gia do dien thoai'], 'phone-stand'),
             (['gia do', 'gia ke'], 'book-stand'), (['ke go', 'ke tai lieu'], 'shelf'),
             (['hop dung but'], 'pen-cup'), (['khay'], 'organizer'), (['phong bi'], 'letter'),
             (['bang keo'], 'tape'), (['but chi'], 'pencils'), (['highlight', 'but danh dau'], 'highlighters'),
             (['but', 'cay viet'], 'pen'), (['thuoc', 'compa'], 'ruler'), (['bia ho so'], 'folder'),
             (['ghi chu'], 'sticky-notes'), (['planner', 'ke hoach'], 'planner'), (['so tay'], 'notebook')]
    for words, kind in rules:
        if any(word in n for word in words): return kind
    raise ValueError(f'Unclassified product {product["name"]}')


def block(scene, size, center, color, radius=.02, **kwargs):
    return base.box(scene, size, center, color, radius, **kwargs)


def poly(scene, points, depth, color, z=0):
    mesh = trimesh.creation.extrude_polygon(Polygon(points), depth, engine='earcut')
    mesh.apply_translation((0, 0, z-depth/2))
    return base.add(scene, mesh, color)


def rod(scene, a, b, radius, color, metal=0):
    a, b = np.array(a), np.array(b)
    mesh = trimesh.creation.cylinder(radius, np.linalg.norm(b-a), sections=24)
    mesh.apply_transform(trimesh.geometry.align_vectors([0, 0, 1], b-a))
    mesh.apply_translation((a+b)/2)
    return base.add(scene, mesh, color, metal)


def ring(scene, center, radius, color, axis='z'):
    mesh = trimesh.creation.torus(major_radius=radius, minor_radius=.018, major_sections=40, minor_sections=8)
    if axis == 'y': mesh.apply_transform(trimesh.transformations.rotation_matrix(math.pi/2, [1,0,0]))
    mesh.apply_translation(center)
    return base.add(scene, mesh, color, metal=.65)


def cover_panel(scene, image, size, center):
    path = PUBLIC / image.lstrip('/') if image else None
    if path and path.is_file() and path.suffix.lower() != '.svg':
        base.panel(scene, size, center, Image.open(path).convert('RGB').resize((384,512)))
        return True
    return False


def garment(kind, color):
    scene = trimesh.Scene()
    if kind in ['pants', 'skirt', 'dress', 'coord']:
        if kind == 'pants':
            poly(scene, [(-.49,.75),(.49,.75),(.58,-.85),(.08,-.85),(0,.06),(-.08,-.85),(-.58,-.85)], .16, color)
            block(scene,(1,.10,.18),(0,.7,0),color)
            for x in [-.34,.34]: rod(scene,(x,.56,.092),(x,-.73,.092),.006,CREAM)
            block(scene,(.035,.35,.012),(0,.49,.091),GOLD)
        elif kind == 'skirt':
            poly(scene,[(-.35,.65),(.35,.65),(.68,-.65),(-.68,-.65)],.16,color)
            block(scene,(.72,.12,.18),(0,.6,0),INK)
            block(scene,(.14,.12,.02),(0,.6,.105),GOLD)
            for x in [-.24,0,.24]: rod(scene,(x,.48,.086),(x*2,-.59,.086),.007,CREAM)
        elif kind == 'coord':
            poly(scene,[(-.19,.90),(-.38,.76),(-.34,.14),(.34,.14),(.38,.76),(.19,.90),(0,.49)],.15,color)
            poly(scene,[(-.38,.02),(.38,.02),(.46,-.72),(.08,-.72),(0,-.28),(-.08,-.72),(-.46,-.72)],.15,color)
            for y in [.18,.32,.46]:
                mesh=trimesh.creation.uv_sphere(radius=.021,count=[8,8]);mesh.apply_translation((.02,y,.087));base.add(scene,mesh,GOLD)
        else:
            poly(scene,[(-.21,.9),(-.45,.76),(-.32,.24),(-.69,-.9),(.69,-.9),(.32,.24),(.45,.76),(.21,.9),(.13,.73),(-.13,.73)],.16,color)
            block(scene,(.69,.065,.18),(0,.22,0),GOLD)
            for y in [.58,.44]: base.cylinder(scene,.023,.012,(0,y,.09),GOLD)
        return scene
    short = kind in ['tee', 'blouse', 'shirt']
    sleeve = .43 if short else .80
    poly(scene,[(-.18,.73),(-.43,.63),(-.82,.18 if short else -.30),(-.64,.03 if short else -.44),(-.43,sleeve-.72),(-.43,-.67),(.43,-.67),(.43,sleeve-.72),(.64,.03 if short else -.44),(.82,.18 if short else -.30),(.43,.63),(.18,.73),(.12,.54),(-.12,.54)],.15,color)
    if kind in ['shirt','blouse','blazer','cardigan']:
        for direction in [-1,1]:
            poly(scene,[(0,.55),(direction*.21,.74),(direction*.32,.53),(direction*.13,.26)],.018,CREAM if kind=='blazer' else color,.092)
        block(scene,(.024,1.12,.018),(0,-.02,.09),CREAM)
        for y in np.linspace(-.5,.35,5):
            mesh=trimesh.creation.uv_sphere(radius=.022,count=[8,8]);mesh.apply_translation((.045,y,.112));base.add(scene,mesh,GOLD)
    if kind == 'blazer':
        for x in [-.25,.25]: block(scene,(.22,.035,.02),(x,-.27,.09),CREAM)
    if kind == 'hoodie':
        hood=trimesh.creation.uv_sphere(radius=1,count=[16,16]);hood.apply_scale((.28,.32,.13));hood.apply_translation((0,.7,-.06));base.add(scene,hood,color)
        block(scene,(.45,.22,.025),(0,-.35,.10),color,.06)
        for x in [-.12,.12]:rod(scene,(x,.54,.12),(x,.19,.12),.009,CREAM)
    for x in [-.39,.39]: rod(scene,(x,.1,.08),(x,-.60,.08),.005,CREAM)
    block(scene,(.86,.075,.16),(0,-.65,0),color)
    return scene


def build(kind, color, product):
    if kind in ['shirt','blouse','tee','blazer','cardigan','sweater','hoodie','pants','dress','skirt','coord']:
        return garment(kind,color)
    if kind == 'pen':
        # Preserve the supplied detailed geometry, cap, clip and metallic trim.
        scene = trimesh.load(PUBLIC/'assets/models/pastel_pen_blue.glb',force='scene')
        for mesh in scene.geometry.values():
            factor=np.array(mesh.visual.material.baseColorFactor)
            if factor[2] > factor[0]*1.15:
                mesh.visual.material.baseColorFactor=[*color,255]
        return scene
    originals={'planner':lambda:base.notebook(True),'notebook':lambda:base.notebook(),
               'highlighters':lambda:base.pens(True),'organizer':base.organizer,'folder':base.folder,
               'pencils':base.pencils,'ruler':base.ruler,'sticky-notes':base.notes,'tape':base.tape}
    if kind in originals:
        scene=originals[kind]()
        if kind in ['notebook','planner']: cover_panel(scene,product.get('imageUrl'),(.82,1.15),(.015,.015,.128))
        return scene
    scene=trimesh.Scene()
    if kind == 'book':
        block(scene,(.96,1.45,.16),(0,0,0),CREAM)
        for z in [-.095,.095]:block(scene,(1.02,1.5,.025),(0,0,z),color)
        block(scene,(.045,1.51,.21),(-.50,0,0),color)
        for y in np.linspace(-.68,.68,30):block(scene,(.006,.003,.145),(.483,y,0),(195,186,170),0)
        if not cover_panel(scene,product.get('imageUrl'),(.98,1.46),(0,0,.109)):
            base.panel(scene,(.98,1.46),(0,0,.109),base.label(product['name'][:30], 'NET108KHAI',color))
    elif kind in ['pouch','tote']:
        block(scene,(1.2,1.18 if kind=='tote' else .65,.22),(0,0,0),color,.12)
        if kind=='tote':
            for z in [-.09,.14]:
                for x in [-.34,.34]:rod(scene,(x,.52,z),(x,.99,z),.025,color)
                rod(scene,(-.34,.99,z),(.34,.99,z),.025,color)
        else:
            rod(scene,(-.50,.32,.12),(.50,.32,.12),.012,GOLD,metal=.7)
            block(scene,(.06,.15,.02),(.40,.27,.14),GOLD)
        base.panel(scene,(.63,.30),(0,0,.115),base.label('NET108', 'PERSONAL COLLECTION',color))
    elif kind=='mug':
        body=trimesh.creation.annulus(r_min=.40,r_max=.46,height=.94,sections=64)
        body.apply_transform(trimesh.transformations.rotation_matrix(math.pi/2,[1,0,0]));base.add(scene,body,color,rough=.2)
        base.cylinder(scene,.44,.05,(0,-.47,0),color)
        ring(scene,(.52,0,0),.27,color)
    elif kind=='frame':
        block(scene,(1.35,1.12,.12),(0,0,0),color)
        block(scene,(1.13,.90,.025),(0,0,.075),CREAM)
        cover_panel(scene,product.get('imageUrl'),(1.04,.81),(0,0,.091))
        rod(scene,(0,.1,-.07),(0,-.5,-.43),.04,color)
    elif kind=='keychain':
        ring(scene,(0,.4,0),.25,GOLD)
        block(scene,(.39,.72,.08),(0,-.17,0),color,.09)
        base.panel(scene,(.30,.26),(0,-.17,.045),base.label('YOUR NAME','NET108',color))
    elif kind=='giftbox':
        block(scene,(1.25,.85,.8),(0,0,0),color)
        block(scene,(1.32,.11,.86),(0,.48,0),color)
        block(scene,(.12,.91,.815),(0,.02,0),GOLD)
        block(scene,(1.26,.12,.815),(0,.05,0),GOLD)
        for x in [-.15,.15]:ring(scene,(x,.6,0),.16,GOLD)
    elif kind in ['sticker','bookmark','card','letter','mat']:
        size={'sticker':(1.0,1.1,.02),'bookmark':(.40,1.5,.025),'card':(.95,1.3,.035),'letter':(1.4,.95,.045),'mat':(1.8,.9,.025)}[kind]
        block(scene,size,(0,0,0),color)
        cover_panel(scene,product.get('imageUrl'),(size[0]*.92,size[1]*.92),(0,0,size[2]/2+.002))
        if kind=='letter':poly(scene,[(-.7,.45),(0,-.1),(.7,.45)],.01,CREAM,.03)
        if kind=='bookmark':rod(scene,(0,.7,0),(.1,1.02,0),.014,GOLD)
    elif kind=='calendar':
        poly(scene,[(-.64,-.6),(.64,-.6),(.64,.6),(-.64,.6)],.10,color)
        rod(scene,(-.55,.63,0),(.55,.63,0),.03,GOLD)
        for x in np.linspace(-.5,.5,9):ring(scene,(x,.58,.02),.04,GOLD)
        base.panel(scene,(1.12,.91),(0,-.03,.06),base.label('2026','PLAN YOUR DAY',color))
        block(scene,(1.3,.08,.60),(0,-.65,-.20),color)
    elif kind in ['book-stand','phone-stand']:
        w=1.3 if kind=='book-stand' else .65
        board=block(scene,(w,1.05,.09),(0,.08,0),color)
        board.apply_transform(trimesh.transformations.rotation_matrix(-.25,[1,0,0]))
        block(scene,(w,.10,.35),(0,-.48,.15),color)
        rod(scene,(-w*.3,0,-.05),(-w*.3,-.5,-.6),.035,GOLD)
        rod(scene,(w*.3,0,-.05),(w*.3,-.5,-.6),.035,GOLD)
    elif kind=='shelf':
        for y in [-.55,.05,.65]:block(scene,(1.5,.07,.70),(0,y,0),color)
        for x in [-.72,.72]:block(scene,(.06,1.28,.70),(x,.05,0),color)
        block(scene,(1.5,1.2,.04),(0,.05,-.35),color)
        for x in [-.45,-.20,.05]:block(scene,(.17,.47,.43),(x,-.28,0),CREAM)
    elif kind=='pen-cup':
        body=trimesh.creation.annulus(r_min=.36,r_max=.41,height=.85,sections=48)
        body.apply_transform(trimesh.transformations.rotation_matrix(math.pi/2,[1,0,0]));base.add(scene,body,color)
        base.cylinder(scene,.40,.06,(0,-.43,0),color)
        for i,x in enumerate([-.19,0,.19]):rod(scene,(x,-.30,0),(x+.10,.77+i*.07,0),.027,[color,GOLD,INK][i])
    elif kind=='lamp':
        base.cylinder(scene,.42,.07,(0,-.65,0),color)
        rod(scene,(0,-.61,0),(.03,.1,0),.035,GOLD,metal=.6)
        rod(scene,(.03,.1,0),(.4,.66,0),.035,GOLD,metal=.6)
        shade=trimesh.creation.cone(.30,.38,sections=48);shade.apply_transform(trimesh.transformations.rotation_matrix(-math.pi/2,[1,0,0]));shade.apply_translation((.4,.53,0));base.add(scene,shade,color)
        base.cylinder(scene,.27,.015,(.4,.51,0),CREAM)
    elif kind=='clock':
        body=trimesh.creation.cylinder(.58,.18,sections=64);base.add(scene,body,color)
        face=trimesh.creation.cylinder(.52,.015,sections=64);face.apply_translation((0,0,.10));base.add(scene,face,CREAM)
        for angle in np.linspace(0,2*math.pi,12,endpoint=False):
            x,y=.44*math.sin(angle),.44*math.cos(angle);block(scene,(.025,.055,.012),(x,y,.115),INK)
        rod(scene,(0,0,.13),(.28,.20,.13),.013,INK)
        rod(scene,(0,0,.14),(-.13,.30,.14),.016,INK)
        for x in [-.3,.3]:block(scene,(.08,.18,.16),(x,-.57,0),GOLD)
    elif kind=='bottle':
        base.cylinder(scene,.28,1.3,(0,0,0),color)
        base.cylinder(scene,.22,.20,(0,.76,0),INK)
        ring(scene,(0,.91,0),.12,INK)
    elif kind=='cap':
        mesh=trimesh.creation.uv_sphere(radius=.57,count=[24,24]);mesh.apply_scale((1,.75,.9))
        mesh.update_faces(mesh.vertices[mesh.faces][:,:,1].min(axis=1)>=-1e-6)
        mesh.remove_unreferenced_vertices();base.add(scene,mesh,color)
        block(scene,(.88,.035,.68),(0,0,.54),color,.15)
        for x in [-.2,.2]:rod(scene,(x,.35,.35),(x,0,.50),.006,CREAM)
    else: raise ValueError(kind)
    return scene


def thumbnail(scene, output):
    # Orthographic z-buffer renderer, including the GLB's actual UV cover textures.
    rotate=trimesh.transformations.rotation_matrix(math.radians(-22),[0,1,0])[:3,:3] @ trimesh.transformations.rotation_matrix(math.radians(12),[1,0,0])[:3,:3]
    center=scene.bounds.mean(axis=0)
    extent=np.max(scene.extents)*1.30
    scale=260/extent
    light=np.array([-.3,.5,1]);light/=np.linalg.norm(light)
    pixels=np.full((320,320,3),(248,244,235),dtype=np.uint8)
    depths=np.full((320,320),-np.inf)
    for mesh in scene.dump():
        vertices=(mesh.vertices-center)@rotate.T
        screen=np.column_stack((160+vertices[:,0]*scale,160-vertices[:,1]*scale,vertices[:,2]))
        mat=getattr(mesh.visual,'material',None)
        factor=getattr(mat,'baseColorFactor',None)
        if factor is None:factor=getattr(mat,'main_color',[195,190,175,255])
        color=np.array(factor)[:3].astype(float)
        shades=.55+.45*np.maximum((mesh.face_normals@rotate.T)@light,0)
        texture=getattr(mat,'baseColorTexture',None)
        tex=np.array(texture.convert('RGB')) if texture is not None else None
        uv=getattr(mesh.visual,'uv',None)
        for i,face in enumerate(mesh.faces):
            triangle=screen[face];a,b,c=triangle
            left,top=np.maximum(np.floor(triangle[:,:2].min(axis=0)).astype(int),0)
            right,bottom=np.minimum(np.ceil(triangle[:,:2].max(axis=0)).astype(int),319)
            if right<left or bottom<top:continue
            denominator=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(denominator)<1e-9:continue
            yy,xx=np.mgrid[top:bottom+1,left:right+1]
            w0=((b[1]-c[1])*(xx+.5-c[0])+(c[0]-b[0])*(yy+.5-c[1]))/denominator
            w1=((c[1]-a[1])*(xx+.5-c[0])+(a[0]-c[0])*(yy+.5-c[1]))/denominator
            w2=1-w0-w1
            z=w0*a[2]+w1*b[2]+w2*c[2]
            target=depths[top:bottom+1,left:right+1]
            mask=(w0>=0)&(w1>=0)&(w2>=0)&(z>=target)
            if not mask.any():continue
            target[mask]=z[mask]
            if tex is not None and uv is not None:
                coords=w0[...,None]*uv[face[0]]+w1[...,None]*uv[face[1]]+w2[...,None]*uv[face[2]]
                tx=(coords[:,:,0]*(tex.shape[1]-1)).clip(0,tex.shape[1]-1).astype(int)
                ty=((1-coords[:,:,1])*(tex.shape[0]-1)).clip(0,tex.shape[0]-1).astype(int)
                colors=(tex[ty,tx]*shades[i]).clip(0,255).astype(np.uint8)
                pixels[top:bottom+1,left:right+1][mask]=colors[mask]
            else:pixels[top:bottom+1,left:right+1][mask]=(color*shades[i]).clip(0,255).astype(np.uint8)
    Image.fromarray(pixels).save(output)


def main():
    catalog=json.loads((ROOT/'data/model-handoff/catalog.json').read_text(encoding='utf-8'))
    (OUT/'models').mkdir(parents=True,exist_ok=True);(OUT/'thumbnails').mkdir(exist_ok=True)
    manifest=[]
    kinds={}
    for product in catalog['products']:
        kind=kind_for(product);kinds[kind]=kinds.get(kind,0)+1
        samples=[]
        variants=product.get('variants') or []
        if not variants:raise ValueError(f'Missing variants: {product["id"]}')
        for i,variant in enumerate(variants):
            fallback=[(78,111,139),(226,212,183),(217,164,147)][i%3]
            color=color_for(variant['name'],fallback)
            scene=build(kind,color,product)
            scene.apply_translation(-scene.bounds.mean(axis=0))
            scene.metadata.update({'productId':product['id'],'variantId':variant['id'],'illustrative':True,'units':'illustrative-scale'})
            stem=re.sub('[^A-Za-z0-9_-]','-',product['id'])+f'-{i+1}'
            data=scene.export(file_type='glb')
            (OUT/f'models/{stem}.glb').write_bytes(data)
            thumbnail(scene,OUT/f'thumbnails/{stem}.png')
            samples.append({'id':variant['id'],'variantId':variant['id'],'sku':variant['sku'],'name':variant['name'],
                            'src':f'/assets/store-models/models/{stem}.glb','image':f'/assets/store-models/thumbnails/{stem}.png','sha256':hashlib.sha256(data).hexdigest()})
        # The exact user-supplied pastel files are also included as visual-only options.
        if product['id'] in ['sb-02','stat-02'] or any(v['sku']=='DEMO-STAT-02' for v in variants):
            for color,label in [('blue','Xanh pastel'),('ivory','Kem ngà'),('peach','Hồng đào')]:
                stem=f'pastel_pen_{color}'
                data=(PUBLIC/f'assets/models/{stem}.glb').read_bytes()
                (OUT/f'models/{stem}.glb').write_bytes(data)
                (OUT/f'thumbnails/{stem}.png').write_bytes((PUBLIC/f'assets/models/{stem}.png').read_bytes())
                samples.append({'id':stem,'variantId':None,'sku':None,'name':label,'src':f'/assets/store-models/models/{stem}.glb',
                                'image':f'/assets/store-models/thumbnails/{stem}.png','sha256':hashlib.sha256(data).hexdigest()})
        manifest.append({'productId':product['id'],'name':product['name'],'category':product['category'],'kind':kind,
                         'sources':product['sources'],'skus':[v['sku'] for v in variants],'defaultModel':samples[0]['src'],'illustrative':True,'samples':samples})
        print(product['id'],kind,len(samples))
    (OUT/'manifest.json').write_text(json.dumps({'schemaVersion':1,'snapshotDate':'2026-12-04','products':manifest},ensure_ascii=False,indent=2),encoding='utf-8')
    print('PRODUCTS',len(manifest),'SAMPLES',sum(len(p['samples']) for p in manifest),'KINDS',kinds)


if __name__=='__main__':main()
