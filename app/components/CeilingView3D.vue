<script setup lang="ts">
// A room's false ceiling seen from below, in 3D: the walls from the plan, the slab and the lowered band at their
// real heights, the cove's glow on the slab, downlights, the fan, the detector, sprinkler and AC, and simple
// blocks for the furniture so you can tell where you're standing. Drag to look around.
// Plan units are 10 mm; here 1 unit = 1 m, x → east, z → south, y up.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import type { InteriorItem, InteriorOption, PlanData } from '~/types/floor-plan'
import type { CeilingDesign } from '~/utils/ceiling'

const props = defineProps<{ plan: PlanData, design: CeilingDesign, option?: InteriorOption | null }>()

const wrap = ref<HTMLDivElement | null>(null)
const lightsOn = ref(true)
const view = ref<'stand' | 'bed'>('stand')

const M = (u: number) => u / 100 // plan units → metres
const SLAB = SLAB_MM / 1000

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let ro: ResizeObserver | null = null
const lamps: THREE.Light[] = [] // switched with "lights on"
const glows: THREE.MeshStandardMaterial[] = [] // emissive faces of the fittings
let hemi: THREE.HemisphereLight | null = null
let sun: THREE.DirectionalLight | null = null // daylight from the windows, low, so the band's edges cast a little shade

const room = computed(() => props.plan.rooms.find(r => r.id === props.design.room) ?? null)
const bed = computed(() => props.option?.items.find(i => i.k === 'bed') ?? null)

// ---- materials ----
const mat = (color: string, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 })
const MAT = {
  wall: mat('#ece7df'),
  slab: mat('#f7f5f0'),
  band: mat('#fbfaf7'),
  floor: mat('#cdbfa9', 0.7),
  wood: mat('#b08d6a', 0.8),
  fabric: mat('#9aa3ad'),
  light: mat('#d9d3c8'),
  white: mat('#ffffff', 0.5),
  dark: mat('#2b2b2b', 0.4),
  red: mat('#b91c1c', 0.5),
  brass: mat('#b8862b', 0.35),
}

function box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
  mesh.position.set(x, y, z)
  scene!.add(mesh)
  return mesh
}

// the part of the flat drawn: this room plus a little of what's around it
function extent(): [number, number, number, number] {
  const [x = 0, y = 0, w = 0, h = 0] = room.value?.rect ?? []
  const m = 300 // 3 m: enough that open-plan rooms show their neighbours, not a void
  return [x - m, y - m, x + w + m, y + h + m]
}
function clip([x, y, w, h]: number[], [x0, y0, x1, y1]: [number, number, number, number]) {
  const a = Math.max(x!, x0), b = Math.max(y!, y0), c = Math.min(x! + w!, x1), d = Math.min(y! + h!, y1)
  return c > a && d > b ? [a, b, c - a, d - b] : null
}

function bandRectsOf(d: CeilingDesign) {
  const [x, y, w, h] = ceilingRect(props.plan, d)
  const n = (d.band.n ?? 0) / 10, s = (d.band.s ?? 0) / 10, e = (d.band.e ?? 0) / 10, ww = (d.band.w ?? 0) / 10
  const out: number[][] = []
  if (n) out.push([x, y, w, n])
  if (s) out.push([x, y + h - s, w, s])
  if (ww) out.push([x, y + n, ww, h - n - s])
  if (e) out.push([x + w - e, y + n, e, h - n - s])
  return out
}

// ---- building the room ----
function build() {
  const ext = extent()
  const [ex0, ey0, ex1, ey1] = ext
  const cx = M((ex0 + ex1) / 2), cz = M((ey0 + ey1) / 2)
  const W = M(ex1 - ex0), D = M(ey1 - ey0)

  // floor and slab
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.floor)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(cx, 0, cz)
  scene!.add(floor)
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.slab)
  slab.rotation.x = Math.PI / 2
  slab.position.set(cx, SLAB, cz)
  scene!.add(slab)

  // walls, full height, from the plan
  for (const r of props.plan.walls) {
    const c = clip(r, ext)
    if (!c) continue
    const [x, y, w, h] = c as [number, number, number, number]
    box(M(w), SLAB, M(h), MAT.wall, M(x + w / 2), SLAB / 2, M(y + h / 2))
  }

  // every room's ceiling that shows in this part of the flat, so open-plan bulkheads read
  for (const d of Object.values(CEILINGS)) {
    const own = d.room === props.design.room
    const under = bandUnderside(d) / 1000
    const drop = SLAB - under
    for (const r of bandRectsOf(d)) {
      const c = clip(r, ext)
      if (!c) continue
      const [x, y, w, h] = c as [number, number, number, number]
      box(M(w), drop, M(h), MAT.band, M(x + w / 2), under + drop / 2, M(y + h / 2))
    }
    // cove: LEDs on top of the band's inner lip wash the slab with light
    if (d.cove) {
      for (const e of ceilingEdges(props.plan, d)) {
        const mx = (e.a[0] + e.b[0]) / 2, my = (e.a[1] + e.b[1]) / 2
        if (mx < ex0 || mx > ex1 || my < ey0 || my > ey1) continue
        const len = M(Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]))
        const into = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[e.side] as [number, number]
        const horiz = e.side === 'n' || e.side === 's'
        const px = M(mx) + into[0] * 0.04, pz = M(my) + into[1] * 0.04
        const lt = new THREE.RectAreaLight('#ffc477', own ? 9 : 6, horiz ? len : 0.05, horiz ? 0.05 : len)
        lt.position.set(px - into[0] * 0.08, under + 0.02, pz - into[1] * 0.08)
        lt.lookAt(px - into[0] * 0.08, SLAB, pz - into[1] * 0.08)
        scene!.add(lt)
        lamps.push(lt)
        // the strip itself, just visible past the lip
        const g = new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffb347', emissiveIntensity: 2 })
        glows.push(g)
        box(horiz ? len : 0.025, 0.012, horiz ? 0.025 : len, g, px - into[0] * 0.06, under + 0.01, pz - into[1] * 0.06)
      }
    }
    // downlights and surface lights
    for (const l of d.lights) {
      if (l.k === 'cap' || l.x < ex0 || l.x > ex1 || l.y < ey0 || l.y > ey1) continue
      const x = M(l.x), z = M(l.y)
      const surface = l.k === 'surface'
      const y = surface ? SLAB - 0.02 : under
      const g = new THREE.MeshStandardMaterial({ color: '#fffaf0', emissive: '#ffe2b0', emissiveIntensity: 3 })
      glows.push(g)
      const disc = new THREE.Mesh(surface ? new THREE.CylinderGeometry(0.15, 0.15, 0.03, 32) : new THREE.CylinderGeometry(0.045, 0.045, 0.01, 24), g)
      disc.position.set(x, y - 0.005, z)
      scene!.add(disc)
      if (surface) continue
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 8, 24), MAT.white)
      ring.rotation.x = Math.PI / 2
      ring.position.set(x, y - 0.006, z)
      scene!.add(ring)
      if (!own) continue
      const sp = new THREE.SpotLight('#ffd9a8', 40, 6, l.k === 'spot' ? 0.4 : 0.75, 0.8, 2)
      sp.position.set(x, y - 0.02, z)
      // a spot is aimed sideways at what it lights (the pooja unit is east of the dining band)
      sp.target.position.set(l.k === 'spot' ? x + 0.9 : x, 0, z)
      scene!.add(sp, sp.target)
      lamps.push(sp)
    }
  }

  // fans hang from the slab on a downrod
  for (const e of props.plan.elec?.points ?? []) {
    if (e.room !== props.design.room || e.k !== 'fan') continue
    const x = M(e.x), z = M(e.y)
    const blades = SLAB - 0.38
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, SLAB - blades, 12), MAT.white)
    rod.position.set(x, (SLAB + blades) / 2, z)
    scene!.add(rod)
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.06, 24), MAT.white)
    canopy.position.set(x, SLAB - 0.03, z)
    scene!.add(canopy)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.08, 32), MAT.white)
    hub.position.set(x, blades, z)
    scene!.add(hub)
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.3
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.008, 0.11), MAT.white)
      blade.position.set(x + Math.cos(a) * 0.33, blades - 0.01, z + Math.sin(a) * 0.33)
      blade.rotation.y = -a
      scene!.add(blade)
    }
  }

  // smoke / heat detector on the slab
  for (const f of props.plan.fire?.points ?? []) {
    if (f.room !== props.design.room || (f.k !== 'smoke' && f.k !== 'heat')) continue
    const det = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.04, 32), MAT.white)
    det.position.set(M(f.x), SLAB - 0.02, M(f.y))
    scene!.add(det)
    const led = new THREE.MeshStandardMaterial({ color: '#ff2b2b', emissive: '#ff2b2b', emissiveIntensity: 2 })
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), led)
    dot.position.set(M(f.x) + 0.03, SLAB - 0.04, M(f.y))
    scene!.add(dot)
  }

  // wall sprinkler, a few inches below the slab
  for (const f of props.plan.firefighting?.points ?? []) {
    if (f.room !== props.design.room || f.k !== 'sprinkler' || !f.side) continue
    const into = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[f.side] as [number, number]
    const y = SLAB - 0.125
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 12), MAT.brass)
    body.rotation.set(into[1] ? Math.PI / 2 : 0, 0, into[0] ? Math.PI / 2 : 0)
    body.position.set(M(f.x) + into[0] * 0.04, y, M(f.y) + into[1] * 0.04)
    scene!.add(body)
    const plate = new THREE.Mesh(new THREE.BoxGeometry(into[0] ? 0.01 : 0.06, 0.04, into[1] ? 0.01 : 0.06), MAT.brass)
    plate.position.set(M(f.x) + into[0] * 0.085, y + 0.01, M(f.y) + into[1] * 0.085)
    scene!.add(plate)
    const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 24), MAT.red)
    escutcheon.rotation.set(into[1] ? Math.PI / 2 : 0, 0, into[0] ? Math.PI / 2 : 0)
    escutcheon.position.set(M(f.x) + into[0] * 0.005, y, M(f.y) + into[1] * 0.005)
    scene!.add(escutcheon)
  }

  // split AC: top a little below the band (or the slab), against its wall
  for (const a of props.plan.ac?.points ?? []) {
    if (a.room !== props.design.room || a.k !== 'ac' || !a.side) continue
    const into = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[a.side] as [number, number]
    const top = (props.design.band[a.side] ? bandUnderside(props.design) - AC_GAP_MM : SLAB_MM - AC_GAP_MM) / 1000
    const along = a.side === 'n' || a.side === 's'
    box(along ? 0.98 : 0.22, 0.3, along ? 0.22 : 0.98, MAT.white, M(a.x) + into[0] * 0.11, top - 0.15, M(a.y) + into[1] * 0.11)
  }

  // furniture: plain blocks, just enough to know where you are
  for (const it of props.option?.items ?? []) furniture(it)
}

function furnitureHeight(it: InteriorItem): [number, number, THREE.Material] | null {
  const label = it.label.toLowerCase()
  const fullHeight = () => {
    // runs to the slab if the ceiling stops in front of it, else to the band's underside
    const [cx, cy, cw, ch] = ceilingRect(props.plan, props.design)
    const [x, y, w, h] = it.rect
    const inside = x >= cx - 1 && y >= cy - 1 && x + w <= cx + cw + 1 && y + h <= cy + ch + 1
    return (inside ? bandUnderside(props.design) : SLAB_MM) / 1000
  }
  switch (it.k) {
    case 'wardrobe': return [0, fullHeight(), MAT.wood]
    case 'shelves': return label.includes('open') ? [0, fullHeight(), MAT.wood] : [0, 1.0, MAT.wood]
    case 'bed': return [0, 0.5, MAT.fabric]
    case 'headboard': return [0, 1.15, MAT.wood]
    case 'dresser': case 'desk': return [0, 0.75, MAT.wood]
    case 'chair': return [0, 0.9, MAT.dark]
    case 'side': return [0, 0.5, MAT.wood]
    case 'shelf': return [0.95, 1.0, MAT.wood]
    case 'console': return [0, 0.45, MAT.wood]
    case 'tv': return [0.95, 1.65, MAT.dark]
    case 'sofa': case 'back': return [0, 0.8, MAT.fabric]
    case 'table': return label.includes('dining') ? [0, 0.75, MAT.wood] : label.includes('ironing') ? null : [0, 0.42, MAT.wood]
    case 'counter': return [0, 0.9, MAT.light]
    case 'fridge': return [0, 1.75, MAT.light]
    case 'appliance': return [0, 0.85, MAT.light]
    case 'unit': case 'cabinet': case 'display':
      return label.includes('tall') || label.includes('wall unit') || label.includes('display') ? [0, 2.1, MAT.wood] : label.includes('crockery') ? [0, 1.6, MAT.wood] : label.includes('dryer') ? null : [0, 0.9, MAT.wood]
    case 'lamp': return [0, 1.5, MAT.light]
    default: return null
  }
}

function furniture(it: InteriorItem) {
  const hh = furnitureHeight(it)
  if (!hh) return
  const [y0, y1, m] = hh
  if (it.poly) {
    const shape = new THREE.Shape(it.poly.map(([px = 0, py = 0]) => new THREE.Vector2(M(px), M(py))))
    const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false })
    const mesh = new THREE.Mesh(geo, m)
    mesh.rotation.x = Math.PI / 2
    mesh.position.y = y1
    scene!.add(mesh)
    return
  }
  const [x, y, w, h] = it.rect
  box(Math.max(M(w), 0.02), y1 - y0, Math.max(M(h), 0.02), m, M(x + w / 2), (y0 + y1) / 2, M(y + h / 2))
}

// ---- camera ----
function place(kind: 'stand' | 'bed') {
  if (!camera || !controls || !room.value) return
  const [x = 0, y = 0, w = 0, h = 0] = room.value.rect
  const cx = M(x + w / 2), cz = M(y + h / 2)
  if (kind === 'bed' && bed.value) {
    const [bx, by, bw, bh] = bed.value.rect
    const px = M(bx + bw / 2), pz = M(by + bh / 2)
    camera.position.set(px, 0.75, pz)
    controls.target.set(px + 0.001, SLAB - 0.4, pz + 0.3)
  }
  else {
    // standing in the corner diagonally opposite the band's longest run, looking up across the room
    const b = props.design.band
    const sx = (b.e ?? 0) >= (b.w ?? 0) ? -1 : 1
    const sz = (b.s ?? 0) >= (b.n ?? 0) ? -1 : 1
    camera.position.set(cx + sx * M(w) * 0.36, 1.55, cz + sz * M(h) * 0.36)
    controls.target.set(cx - sx * M(w) * 0.1, SLAB - 0.35, cz - sz * M(h) * 0.1)
  }
  controls.update()
  render()
}

function setLights() {
  for (const l of lamps) l.visible = lightsOn.value
  for (const g of glows) g.emissiveIntensity = lightsOn.value ? (g.emissive.getHexString() === 'ffb347' ? 2 : 3) : 0
  if (hemi) hemi.intensity = lightsOn.value ? 0.35 : 1.6
  if (sun) sun.intensity = lightsOn.value ? 0 : 1.4
  if (scene) scene.background = new THREE.Color(lightsOn.value ? '#101014' : '#dfe6ee')
  render()
}

function render() {
  if (renderer && scene && camera) renderer.render(scene, camera)
}

function resize() {
  const el = wrap.value
  if (!el || !renderer || !camera) return
  const w = el.clientWidth, h = el.clientHeight
  renderer.setSize(w, h, false)
  camera.aspect = w / Math.max(h, 1)
  camera.updateProjectionMatrix()
  render()
}

function dispose() {
  ro?.disconnect()
  controls?.dispose()
  scene?.traverse((o) => {
    if (o instanceof THREE.Mesh) o.geometry.dispose()
  })
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = null
  scene = null
  lamps.length = 0
  glows.length = 0
}

function setup() {
  const el = wrap.value
  if (!el) return
  RectAreaLightUniformsLib.init()
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.className = 'block w-full h-full touch-none'
  el.prepend(renderer.domElement)
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(72, 1, 0.05, 60)
  hemi = new THREE.HemisphereLight('#ffffff', '#ece4d8', 0.35) // the ceiling faces down: its light is the floor's bounce
  scene.add(hemi)
  sun = new THREE.DirectionalLight('#fff6ea', 0)
  const [x = 0, y = 0, w = 0, h = 0] = room.value?.rect ?? []
  sun.position.set(M(x - w), 1.2, M(y + h * 2))
  sun.target.position.set(M(x + w / 2), SLAB, M(y + h / 2))
  scene.add(sun, sun.target)
  build()
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.minDistance = 0.3
  controls.maxDistance = 5
  controls.minPolarAngle = Math.PI / 2 - 0.35 // never higher than a little above the target
  controls.maxPolarAngle = Math.PI - 0.01 // all the way under it, looking straight up
  controls.rotateSpeed = 0.6
  controls.addEventListener('change', render)
  ro = new ResizeObserver(resize)
  ro.observe(el)
  resize()
  place(view.value)
  setLights()
}

onMounted(setup)
onBeforeUnmount(dispose)
watch(() => props.design, () => {
  dispose()
  setup()
})
watch(lightsOn, setLights)
watch(view, v => place(v))
</script>

<template>
  <div ref="wrap" class="relative w-full h-full bg-neutral-900">
    <div class="absolute z-10 left-2 top-2 sm:left-3 sm:top-3 flex flex-wrap gap-1.5">
      <UFieldGroup size="sm">
        <UButton :color="view === 'stand' ? 'primary' : 'neutral'" :variant="view === 'stand' ? 'solid' : 'outline'" class="backdrop-blur" icon="i-ph-person-simple" @click="view = 'stand'">
          Standing
        </UButton>
        <UButton v-if="bed" :color="view === 'bed' ? 'primary' : 'neutral'" :variant="view === 'bed' ? 'solid' : 'outline'" class="backdrop-blur" icon="i-ph-bed" @click="view = 'bed'">
          On the bed
        </UButton>
      </UFieldGroup>
      <UButton size="sm" color="neutral" variant="outline" class="backdrop-blur" :icon="lightsOn ? 'i-ph-moon-stars' : 'i-ph-sun'" @click="lightsOn = !lightsOn">
        {{ lightsOn ? 'Evening, lights on' : 'Daylight' }}
      </UButton>
    </div>
    <p class="pointer-events-none absolute z-10 left-2 bottom-2 sm:left-3 sm:bottom-3 rounded-md bg-black/55 px-2 py-1 text-xs text-white/90">
      Drag to look around · slab {{ mmFtIn(SLAB_MM) }} · band {{ mmFtIn(bandUnderside(design)) }}
    </p>
  </div>
</template>
