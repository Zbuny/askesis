"""Низкополигональная «статуя» из модели персонажа Askesis.

Запуск: blender -b --factory-startup -P statue.py -- <glb> <папка> [hair] [ratio]

Тело с мышцами на максимуме, причёска, без одежды и глаз → смешать морфы
в сетку → прореживание (collapse) до крупных граней → плоское затенение →
матовый камень → три источника света (ключ слева сверху, контровой справа
сзади, слабый заполняющий) → прозрачный фон. Кадры: бюст (иконка), торс
три четверти (лендинг и главная), торс со спины (карточка «Тренируйся»).
"""
import bpy, sys, math, mathutils

argv = sys.argv[sys.argv.index('--') + 1:]
glb, out = argv[0], argv[1]
hair = argv[2] if len(argv) > 2 else 'hair_short'
ratio = float(argv[3]) if len(argv) > 3 else 0.06

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
keep = {'body', hair}
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name not in keep:
        bpy.data.objects.remove(o, do_unlink=True)

stone = bpy.data.materials.new('stone')
stone.use_nodes = True
bsdf = stone.node_tree.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.42, 0.42, 0.43, 1)
bsdf.inputs['Roughness'].default_value = 0.55

for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    if o.data.shape_keys:
        for k in o.data.shape_keys.key_blocks[1:]:
            k.slider_max = 1.5
            k.value = 1.0
        mix = o.shape_key_add(name='mix', from_mix=True)
        coords = [p.co.copy() for p in mix.data]
        o.shape_key_clear()
        for v, c in zip(o.data.vertices, coords):
            v.co = c
    m = o.modifiers.new('dec', 'DECIMATE')
    m.ratio = ratio if o.name == 'body' else ratio * 1.6
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
        bpy.ops.object.modifier_apply(modifier='dec')
    for p in o.data.polygons:
        p.use_smooth = False
    o.data.materials.clear()
    o.data.materials.append(stone)
    print('FACES', o.name, len(o.data.polygons))

body = bpy.data.objects['body']
zmax = max((body.matrix_world @ v.co).z for v in body.data.vertices)
H = 1.69

sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 96
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - High Contrast'
sc.world = bpy.data.worlds.new('W')
sc.world.use_nodes = True
sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.02


def light(name, kind, loc, power, size=1.0, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, kind)
    d.energy = power
    d.color = color
    if kind == 'AREA':
        d.size = size
    if kind == 'SUN':
        d.angle = math.radians(size)
    ob = bpy.data.objects.new(name, d)
    ob.location = loc
    ob.rotation_euler = (mathutils.Vector((0, 0, zmax - 0.35)) - mathutils.Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(ob)
    return ob


key = light('key', 'SUN', (-2.2, -1.2, zmax + 1.3), 4.2, 3)
rim = light('rim', 'SUN', (2.0, 2.2, zmax + 0.6), 6.0, 2)
fill = light('fill', 'AREA', (1.8, -2.0, zmax - 0.6), 6, 3.0)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
sc.camera = cam


def shoot(name, target_z, dist, azimuth, elev, lens, res, shift_x=0.0):
    sc.render.resolution_x, sc.render.resolution_y = res
    cam.data.lens = lens
    cam.data.shift_x = shift_x
    t = mathutils.Vector((0, 0, target_z))
    d = mathutils.Vector((math.sin(azimuth), -math.cos(azimuth), elev)).normalized()
    cam.location = t + d * dist
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{out}/{name}.png'
    bpy.ops.render.render(write_still=True)


only = argv[4].split(',') if len(argv) > 4 else ['bust', 'torso', 'back']
if 'bust' in only:
    shoot('bust', zmax - 0.2, 1.7, math.radians(-38), 0.06, 85, (1024, 1024))
if 'torso' in only:
    shoot('torso', zmax - 0.3, 2.05, math.radians(-30), 0.1, 70, (1200, 1500))
if 'back' in only:
    # Со спины: ключ становится контровым, рельеф спины лепится сбоку.
    key.location = (2.4, 0.6, zmax + 1.2)
    key.rotation_euler = (mathutils.Vector((0, 0, zmax - 0.35)) - key.location).to_track_quat('-Z', 'Y').to_euler()
    shoot('back', zmax - 0.3, 1.95, math.radians(155), 0.1, 70, (1200, 1200))
print('DONE')
