"""Blender 5, run with --background --factory-startup --python models/main.py.
Local axes in metres: east, south, up. Dimensions estimated from campus.geojson,
the 2017 BUAA photo series and published tower/podium floor counts.
"""
from pathlib import Path
import math
import random

import bpy

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
rng = random.Random(192)
materials = {}
parts = {}


def finish(name, color, rough=.77, metal=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    rgb = [int(color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    rgba = [((c+.055)/1.055)**2.4 for c in rgb] + [1]
    m.diffuse_color = rgba
    shader.inputs["Base Color"].default_value = rgba
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Metallic"].default_value = metal
    materials[name] = m


for name, color in {
    "Limestone":"d8c9ac", "Edge":"f2e7d2", "Eave":"b7a98f", "Roof":"b3bbb8",
    "Paving":"cabda6", "Paver":"ded4c2", "Basalt":"667779", "Gasket":"304652",
    "Wood":"955e3d", "Lawn":"84a654", "Shrub":"487553", "Leaf":"70944f",
    "LeafLight":"93ad52", "LeafDark":"356b54", "Shadow":"4a5654"
}.items():
    finish(name, color)
for name, color in {"Sky":"6697ae", "Blue":"43778e", "Lit":"557f91",
                    "Glass":"335766", "Lantern":"ffc377", "Steel":"94a8ab"}.items():
    finish(name, color, .25, .19)

# Separate meshes by clickable block and finish, not by window.
def mesh(points, faces, mat):
    vs, fs = parts.setdefault((zone, mat), ([], []))
    start = len(vs)
    vs.extend((x, -z, y) for x,z,y in points)
    fs.extend(tuple(i+start for i in face) for face in faces)


# Face winding after converting south to Blender -Y.
BOX = [(0,1,2,3), (7,6,5,4), (4,5,1,0), (5,6,2,1), (6,7,3,2), (7,4,0,3)]


def box(x,z,y,w,d,h,mat):
    assert min(w,d,h)>0
    mesh([(x+dx*w/2,z+dz*d/2,e) for e in (y,y+h)
          for dx,dz in ((-1,-1),(1,-1),(1,1),(-1,1))], BOX, mat)


def wall(x,z,y,length,h,along_x,sign,door=False):
    # Local u runs along a facade, v points outwards.
    def bar(u,v,base,w,d,height,mat):
        if along_x:
            box(x+u,z+sign*v,base,w,d,height,mat)
        else:
            box(x+sign*v,z+u,base,d,w,height,mat)

    n = max(2,round(length/4.2))
    pitch = length/n
    # Pair upper floors under tall vertical stone piers, single attic storey.
    spans = [7.2]*5+[4] if h==40 else [h/3]*3 if h==22 else [h*.56,h*.44]
    bar(0,0,y,length,.35,h,"Glass")
    for i in range(n+1):
        u = (i-n/2)*pitch
        bar(u,.29,y,.81,.64,h,"Limestone")
        if i==n:
            break
        u += pitch/2
        base = y
        for j,step in enumerate(spans):
            tint = rng.choice(["Blue","Sky","Lit","Sky"] if j>=len(spans)/2 else ["Blue","Blue","Glass","Lit"])
            bar(u,.19,base+.18,pitch-.65,.06,step-.28,tint)
            base+=step
        for dx in (-.22,.22):
            bar(u+dx*pitch,.265,y,.087,.14,h,"Steel")
    base=y
    for j,step in enumerate(spans):
        bar(0,.27,base,length,.66,.57 if j else .75,"Limestone")
        if step>6:
            bar(0,.255,base+.52*step,length,.18,.2,"Gasket")
        base+=step
    bar(0,.29,y+h-.7,length+.28,.8,.83,"Edge")
    if door:
        entrance(bar, y)


def entrance(bar, y):
    bar(0,.68,y+.1,9.2,.38,5.4,"Gasket")
    for u in (-3,-1,1,3):
        bar(u,.94,y+.12,1.79,.21,4.6,"Lit")
        bar(u,1.08,y+.12,.08,.1,3.3,"Steel")
    for u in (-5,5):
        bar(u,1.88,y,1,3.35,5.5,"Edge")
    bar(0,2.1,y+5.35,11.8,4.9,.45,"Steel")
    bar(0,4.46,y+5.25,11,.18,.13,"Lantern")
    for k in range(3):
        bar(0,2,y+k*.12,12-k*.4,6.6-k*.9,.12,"Paver")


def tower(x,z,w,d,high,axis,holes=1,entry=False):
    # Connect the mid-rise sections under an open stone frame.
    height = 40 if high else 22
    for side in (-1,1):
        if axis=="x":
            wall(x,z+side*d/2,1,w,height,True,side,entry and (side==-1 or zone=="D"))
            wall(x+side*w/2,z,1,d,height,False,side)
        else:
            wall(x+side*w/2,z,1,d,height,False,side,entry)
            wall(x,z+side*d/2,1,w,height,True,side)
    box(x,z,1,w,d,.24,"Shadow")
    # Open light courts surrounded by inward-facing dark window bands.
    cell = w/holes
    for i in range(holes):
        cx=x+(i+.5-holes/2)*cell
        a,b=min(cell*.43,16),min(d*.46,17)
        top=height+1
        box(cx,z,top-13,a,b,.25,"Shadow")
        for side in (-1,1):
            box(cx,z+side*(b+d)/4,top-.62,cell,(d-b)/2,.62,"Roof")
            box(cx+side*(a+cell)/4,z,top-.62,(cell-a)/2,b,.62,"Roof")
            box(cx,z+side*b/2,top-13,a,.25,13,"Glass")
            box(cx+side*a/2,z,top-13,.25,b,13,"Blue")
            for level in range(4):
                box(cx,z+side*b/2,top-3.4*level,a+.5,.47,.35,"Edge")
                box(cx+side*a/2,z,top-3.4*level,.47,b,.35,"Edge")
        # Roof plant and louvres sit to one side of the well.
        for j in range(3):
            px,pz=cx-a/2-3,z+4*(j-1)
            box(px,pz,top,3,3.3,1.32,"Eave")
            box(px,pz,top+1.32,3.1,3.4,.24,"Edge")
            for q in range(4):
                box(px,pz+q*.5-.75,top+1.56,2,.23,.08,"Basalt")
    for side in (-1,1):
        box(x,z+side*d/2,height+1,w+.8,.58,.83,"Limestone")
        box(x+side*w/2,z,height+1,.58,d,.83,"Limestone")


# North up. Origin near centre of the enclosing OSM multipolygon.
for side, north, flank, south in [(-1,"G","F","E"), (1,"A","B","C")]:
    zone=north
    tower(side*72,-76,74,33,True,"x",2,True)
    zone=flank
    # Entrance nodes on the side facades lie near the junctions of
    # adjacent volumes. The upper walkways meet independent lobbies.
    for owner, entry_z in [(flank,-18),(south,47 if side>0 else 49)]:
        zone=owner
        for face in (-1,1):
            def side_bar(u,v,y,w,d,h,mat):
                box(side*(90+face*(19+v)),entry_z+u,y,d,w,h,mat)
            entrance(side_bar,1.03)
            box(side*(90+face*21.2),entry_z,1.06,5.7,13,.13,"Paver")
    zone=flank
    for row in (-1,0,1):
        if row==1:
            zone=south
        tower(side*90,row*39,38,37.9,row==0,"z")
        if row:
            # Empty upper opening over the six-storey glass link.
            for s in (-1,1):
                box(side*(90+s*19),row*39,40,1,40,1.82,"Limestone")
                box(side*(90+s*19),row*39,23,1,1.1,17,"Edge")
                box(side*(90+s*19),row*39,21,1.7,38,1.1,"Edge")
    tower(side*89,76,40,33,True,"z")
zone="D"
tower(0,76,44,33,True,"x",entry=True)
for s in (-1,1):
    tower(s*45.5,76,45,33,False,"x")
    for z in (59.5,92.5):
        box(s*45.5,z,40,48,1.3,1.83,"Limestone")
        box(s*45.5,z,23,1.2,1.2,17,"Edge")

# Raised doors at the ends of the three upper paths.
for zone,x,z,normal in [("B",71,-4,-1),("F",-71,-4,1),("D",0,59.5,0)]:
    def lobby(u,v,y,w,d,h,mat):
        if normal:
            box(x+normal*v,z+u,y,d,w,h,mat)
        else:
            box(x+u,z-v,y,w,d,h,mat)
    lobby(0,.65,7,7.9,.64,4.5,"Gasket")
    for u in (-2.7,-.9,.9,2.7):
        lobby(u,1,7,1.61,.15,4.06,"Lit")
        lobby(u,1.1,7,.09,.14,3,"Steel")
    lobby(0,1.6,11.4,8.4,3.6,.4,"Edge")
    lobby(0,3.4,11.4,7.9,.12,.14,"Lantern")

zone="Gate"
for s in (-1,1):
    box(32*s,-76,1,6,32,39.9,"Limestone")
    wall(32*s,-92.2,1,6,40,True,-1)
    wall(32*s,-59.7,1,6,40,True,1)
    wall(28.9*s,-76,1,32,31,False,-s)
    wall(0,-76+s*16.3,32,57.5,9,True,s)
box(0,-76,32,58,32,.44,"Basalt")
box(0,-76,40.7,58,32,.57,"Roof")
for i in range(-7,8):
    box(i*3.9,-76,31.65,.42,32,.38,"Steel")
    box(i*3.25,-76,41.27,2.1,17,.43,"Steel")
for i in range(-4,5):
    box(0,-76+i*3.9,31.69,58,.33,.34,"Steel")

zone="Court"
box(0,0,.71,224,190,.31,"Paving")
box(0,0,1.02,142,118,.1,"Lawn")
box(0,-4,1.1,73,66,5.83,"Glass")
for s in (-1,1):
    for i in range(16):
        box(s*36.55,-34+i*4,1.12,.75,.6,5.95,"Limestone")
    for i in range(18):
        box(-34+i*4,-4+s*33,1.12,.6,.62,5.95,"Limestone")
    # Bridges at podium level over the garden.
    box(s*54,-4,6.4,35,8,.62,"Paver")
    box(s*54,17,1.12,10,69,.12,"Paver")
    box(s*54,-40,1.12,10,34,.12,"Paver")
    for x in (42,62):
        for z in (-7,-1):
            box(s*x,z,1.12,.65,.65,5.32,"Edge")
    for z in (-8,0):
        box(s*54,z,7,35,.15,1.08,"Steel")
        box(s*54,z,8,35,.26,.2,"Wood")
    for z in (-51,42):
        box(s*53,z,1.25,15,7,.14,"Wood")
        for k in (-4,4):
            box(s*53+k,z,1.39,3.5,.78,.54,"Eave")
            box(s*53+k,z,1.93,3.7,.88,.11,"Wood")

# Stair leads to an elevated promenade, with level landing at the south wing.
for k in range(36):
    box(0,-91+k*.64,1.02,29,.65,(k+1)/6,"Paver" if k%6 else "Paving")
    for x in (-14,0,14):
        box(x,-91+k*.64,1.02+(k+1)/6,.27,.66,.95,"Steel")
for z,d in [(-52.45,31.1),(44.4,30.8)]:
    box(0,z,6.3,29,d,.72,"Paver")
    for s in (-1,1):
        box(s*14.4,z,7,.25,d,1.06,"Steel")
        box(s*14.4,z,8,.36,d,.2,"Wood")
        for j in range(3):
            box(s*12,z+(j-1)*10,1.12,.75,.75,5.2,"Limestone")
box(0,-4,6.91,74,66,.11,"Paver")
for i in range(-8,9):
    box(4*i,-4,7.02,.11,66,.03,"Paving")
    box(0,4*i-4,7.02,74,.11,.03,"Paving")
for s in (-1,1):
    box(6*s,-4,7.06,.45,110,.04,"Basalt")
    for z in (-53,45):
        for i in range(-3,4):
            box(s*7.1,z+i*4,7.02,14.1,.14,.03,"Paving")
    for z in (-40,33):
        for i in range(4):
            box(s*(16+i*4),z,1.15,3.7,3.7,.68,"Shrub")
    for z in (-28,-18,10,20):
        box(s*9.85,z,7.05,1.1,4,.57,"Wood")
        box(s*10.3,z,7.62,.18,4,.58,"Wood")
    for z in (-21,13):
        box(22*s,z,7.06,24,25,.34,"Edge")
        box(22*s,z,7.4,23,24,.08,"Lawn")
        for j in (-1,1):
            x=22*s+j*6
            box(x,z,7.48,6,13,.55,"Limestone")
            box(x,z,8.03,5.5,12.5,.24,"Sky")
            for t in range(-3,4):
                box(x,z+1.95*t,8.27,5.5,.16,.1,"Edge")
            box(x,z,8.27,.16,12.5,.1,"Steel")
        box(22*s,z+12,7.42,23,.9,.68,"Shrub")
    for z in (-36.7,28.7):
        box(26*s,z,7.02,22,.22,1.12,"Steel")
        box(26*s,z,8.14,22,.3,.18,"Wood")
    for z in (-22,14):
        box(36.8*s,z,7.02,.28,29,1.12,"Steel")
        box(36.8*s,z,8.14,.32,29,.18,"Wood")
    for z in range(-34,29,10):
        box(s*9,z,7.05,.19,.19,2.8,"Gasket")
        box(s*9,z,9.85,.48,.48,.8,"Lantern")


def crown(x,z,y,r,mat):
    rings = [(0,-1),(.79,-.61),(1,.02),(.76,.67),(0,1)]
    vs,fs=[],[]
    for j,(width,dy) in enumerate(rings):
        for i in range(8):
            t=i*math.pi/4+j*.23
            size=width*r*rng.uniform(.87,1.13)
            vs.append((x+size*math.cos(t),z+size*math.sin(t),y+r*dy*1.16))
            if j:
                a=(j-1)*8+i
                b=(j-1)*8+(i+1)%8
                fs.append((a,a+8,b+8,b))
    mesh(vs,fs,mat)


for s in (-1,1):
    for j in range(-4,5):
        for x in (43,63):
            if j==0 or abs(j)==4 and x==43:
                continue
            z=j*11.4-3
            r=rng.uniform(3,4.65)
            box(x*s,z,1.12,.63,.63,6,"Wood")
            crown(x*s,z,7,r,rng.choice(["Leaf","LeafDark","LeafLight"]))
            crown(x*s+2,z-1,6,r*.67,"Leaf")
        if abs(j)>1:
            box(67*s,j*11,1.13,2,9,1.3,"Shrub")

# Blender collection structure doubles as the exported picking hierarchy.
groups={}
for (key,mat),(vs,fs) in parts.items():
    if key not in groups:
        group=bpy.data.objects.new("Main_"+key,None)
        bpy.context.collection.objects.link(group)
        groups[key]=group
    name=key+"_"+mat
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(vs,[],fs)
    geo.update()
    geo.materials.append(materials[mat])
    obj=bpy.data.objects.new(name,geo)
    bpy.context.collection.objects.link(obj)
    obj.parent=groups[key]

# Raised block letters above the outer entrance canopies.
for letter,x,z,angle in [('G',-72,-93,math.pi),('A',72,-93,math.pi),
                         ('B',109.5,-18,math.pi/2),('F',-109.5,-18,-math.pi/2),
                         ('C',109.5,47,math.pi/2),('E',-109.5,49,-math.pi/2),
                         ('D',0,93,0)]:
    zone=letter
    font=bpy.data.curves.new("Sign_"+letter,"FONT")
    font.body=letter
    font.align_x=font.align_y="CENTER"
    font.size=3.7
    font.extrude=.065
    font.materials.append(materials['Edge'])
    obj=bpy.data.objects.new(font.name,font)
    obj.rotation_euler=(math.pi/2,0,angle)
    obj.location=(x+math.sin(angle)*.58,-z-math.cos(angle)*.58,8.4)
    obj.parent=groups[letter]
    bpy.context.collection.objects.link(obj)

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            area.spaces.active.region_3d.view_distance=340
            area.spaces.active.shading.color_type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"models"/"main.blend"),compress=True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/"models"/"main.glb"),export_format="GLB",
                         export_animations=False,export_yup=True)
