<script setup lang="ts">
// False ceilings seen from below, in 3D: the walls from the plan, the slab and the lowered band at their real
// heights, the cove's glow on the slab, downlights, fans, detectors, sprinklers and ACs, and simple blocks for
// the furniture so you can tell where you're standing. Drag to look around.
// One room (room page), or the whole flat (`whole`): every ceiling at once seen from under the flat, and a room
// to step into when `room` is set.
// Plan units are 10 mm; here 1 unit = 1 m, x → east, z → south, y up.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import type { InteriorItem, InteriorOption, PlanData } from '~/types/floor-plan'
import type { CeilingDesign } from '~/utils/ceiling'

const props = withDefaults(defineProps<{
  plan: PlanData
  room?: string | null // the room you're standing in; null on the whole-flat view = looking up from under the flat
  whole?: boolean
  options?: Record<string, InteriorOption> // furniture, by room
}>(), { room: null, whole: false, options: () => ({}) })

const wrap = ref<HTMLDivElement | null>(null)
const lightsOn = ref(true)
const view = ref<'stand' | 'bed'>('stand')
const overview = computed(() => props.whole && !props.room)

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

const design = computed(() => (props.room ? CEILINGS[props.room] ?? null : null))
const room = computed(() => props.plan.rooms.find(r => r.id === props.room) ?? null)
const bed = computed(() => (props.room ? props.options[props.room]?.items.find(i => i.k === 'bed') ?? null : null))
let floor: THREE.Mesh | null = null
let furnitureGroup: THREE.Group | null = null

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

// the part of the flat drawn: all of it, or this room plus a little of what's around it
function extent(): [number, number, number, number] {
  if (props.whole) return [-20, -20, props.plan.width + 20, props.plan.height + 20]
  const [x = 0, y = 0, w = 0, h = 0] = room.value?.rect ?? []
  const m = 300 // 3 m: enough that open-plan rooms show their neighbours, not a void
  return [x - m, y - m, x + w + m, y + h + m]
}
function clip([x, y, w, h]: number[], [x0, y0, x1, y1]: [number, number, number, number]) {
  const a = Math.max(x!, x0), b = Math.max(y!, y0), c = Math.min(x! + w!, x1), d = Math.min(y! + h!, y1)
  return c > a && d > b ? [a, b, c - a, d - b] : null
}

const v2 = ([x, y]: [number, number]) => new THREE.Vector2(M(x), M(y))
// unit normal of segment a→b (plan units in, metres-agnostic) pointing towards (cx, cy)
function inward(a: [number, number], b: [number, number], cx: number, cy: number): [number, number] {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const l = Math.hypot(dx, dy) || 1
  let n: [number, number] = [-dy / l, dx / l]
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  if ((cx - mx) * n[0] + (cy - my) * n[1] < 0) n = [-n[0], -n[1]]
  return n
}
// a flat shape (plan coordinates) made solid between heights y0 and y1
function slabOf(shape: THREE.Shape, y0: number, y1: number, m: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 12 }), m)
  mesh.rotation.x = Math.PI / 2
  mesh.position.y = y1
  scene!.add(mesh)
  return mesh
}
// turn an area light so it shines along `dir`, its length along a→b (an area light shines down its local −z)
function aim(lt: THREE.RectAreaLight, a: [number, number], b: [number, number], dir: THREE.Vector3) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const x = new THREE.Vector3((b[0] - a[0]) / l, 0, (b[1] - a[1]) / l)
  const z = dir.clone().normalize().negate()
  const y = z.clone().cross(x).normalize()
  const x2 = y.clone().cross(z).normalize()
  lt.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x2, y, z))
}
const faceUp = (lt: THREE.RectAreaLight, a: [number, number], b: [number, number]) => aim(lt, a, b, new THREE.Vector3(0, 1, 0))
// an LED hidden at the top of the wall, washing light down it: aimed down and towards the wall
function washLight(a: [number, number], b: [number, number], toWall: readonly [number, number], x: number, y: number, z: number, len: number, power: number) {
  const lt = new THREE.RectAreaLight('#ffc477', power, len, 0.04)
  lt.position.set(x, y, z)
  aim(lt, a, b, new THREE.Vector3(toWall[0] * 0.8, -1, toWall[1] * 0.8))
  scene!.add(lt)
  lamps.push(lt)
}
// a glowing LED strip along a→b, nudged 3 cm along n
function strip(a: [number, number], b: [number, number], n: [number, number], y: number) {
  const len = M(Math.hypot(b[0] - a[0], b[1] - a[1]))
  if (len < 0.005) return
  const g = new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffb347', emissiveIntensity: 2 })
  glows.push(g)
  const mesh = box(len + 0.01, 0.012, 0.025, g, M((a[0] + b[0]) / 2) + n[0] * 0.03, y, M((a[1] + b[1]) / 2) + n[1] * 0.03)
  mesh.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0])
}

// ---- building the room ----
function build() {
  const ext = extent()
  const [ex0, ey0, ex1, ey1] = ext
  const cx = M((ex0 + ex1) / 2), cz = M((ey0 + ey1) / 2)
  const W = M(ex1 - ex0), D = M(ey1 - ey0)

  // floor and slab
  floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.floor)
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
    const own = props.whole || d.room === props.room
    const under = bandUnderside(d) / 1000
    const drop = SLAB - under
    const [rx, ry, rw, rh] = ceilingRect(props.plan, d)
    if (rx + rw < ex0 || rx > ex1 || ry + rh < ey0 || ry > ey1) continue
    // strips along the walls (north and south run corner to corner, east and west between them), each one a
    // solid box except where its slot opens at the wall
    const slots = ceilingSlots(props.plan, d)
    const n = (d.band.n ?? 0) / 10, so = (d.band.s ?? 0) / 10
    for (const side of ['n', 's', 'w', 'e'] as const) {
      const bw = (d.band[side] ?? 0) / 10
      if (!bw) continue
      const horiz = side === 'n' || side === 's'
      const lo = horiz ? rx : ry + n, hi = horiz ? rx + rw : ry + rh - so
      const open = slots.filter(r => r.side === side).map(r => horiz ? [r.rect[0], r.rect[0] + r.rect[2], r.rect[3]] : [r.rect[1], r.rect[1] + r.rect[3], r.rect[2]]) as [number, number, number][]
      // pieces along the strip: [from, to, depth of the slot cut from its wall side]
      const cuts: [number, number, number][] = []
      let t = lo
      for (const [p, q, sd] of open.sort((u, v) => u[0] - v[0])) {
        const p2 = Math.max(p, lo), q2 = Math.min(q, hi)
        if (q2 <= p2) continue
        if (p2 > t) cuts.push([t, p2, 0])
        cuts.push([p2, q2, sd])
        t = q2
      }
      if (hi > t) cuts.push([t, hi, 0])
      for (const [p, q, sd] of cuts) {
        const depth = bw - sd
        if (depth <= 0) continue
        let bx: number, by: number, bwid: number, bdep: number
        if (side === 'n') [bx, by, bwid, bdep] = [p, ry + sd, q - p, depth]
        else if (side === 's') [bx, by, bwid, bdep] = [p, ry + rh - bw, q - p, depth]
        else if (side === 'w') [bx, by, bwid, bdep] = [rx + sd, p, depth, q - p]
        else [bx, by, bwid, bdep] = [rx + rw - bw, p, depth, q - p]
        box(M(bwid), drop, M(bdep), MAT.band, M(bx + bwid / 2), under + drop / 2, M(by + bdep / 2))
      }
    }
    // the wall-washing LEDs: in each slot, and in the surface profiles on walls without a strip
    const intoWall = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] } as const
    for (const r of slots) {
      if (!d.cove) break
      const [sx, sy, sw, sh] = r.rect
      const cx = M(sx + sw / 2), cz = M(sy + sh / 2)
      const len = M(runLength(r))
      const g = new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffb347', emissiveIntensity: 2 })
      glows.push(g)
      const horiz = r.side === 'n' || r.side === 's'
      box(horiz ? len : 0.03, 0.01, horiz ? 0.03 : len, g, cx, SLAB - 0.03, cz)
      washLight(r.a, r.b, intoWall[r.side], cx, SLAB - 0.05, cz, len, own ? 10 : 7)
    }
    for (const r of ceilingWash(props.plan, d)) {
      const [sx, sy, sw, sh] = r.rect
      const cx = M(sx + sw / 2), cz = M(sy + sh / 2)
      const len = M(runLength(r))
      const horiz = r.side === 'n' || r.side === 's'
      box(horiz ? len : 0.05, 0.035, horiz ? 0.05 : len, MAT.white, cx, SLAB - 0.0175, cz)
      const g = new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffb347', emissiveIntensity: 2 })
      glows.push(g)
      box(horiz ? len : 0.02, 0.004, horiz ? 0.02 : len, g, cx + intoWall[r.side][0] * 0.01, SLAB - 0.037, cz + intoWall[r.side][1] * 0.01)
      washLight(r.a, r.b, intoWall[r.side], cx, SLAB - 0.045, cz, len, own ? 8 : 6)
    }
    // linear lights: slim black profiles on the slab, a warm line of light along each
    for (const l of d.lights) {
      if (l.k !== 'linear') continue
      const a: [number, number] = [l.x, l.y], b2: [number, number] = [l.x2 ?? l.x, l.y2 ?? l.y]
      const len = M(lightLength(l))
      const cx = M((a[0] + b2[0]) / 2), cz = M((a[1] + b2[1]) / 2)
      const ang = -Math.atan2(b2[1] - a[1], b2[0] - a[0])
      box(len, 0.03, 0.04, MAT.dark, cx, SLAB - 0.015, cz).rotation.y = ang
      const g = new THREE.MeshStandardMaterial({ color: '#fffaf0', emissive: '#ffe2b0', emissiveIntensity: 3 })
      glows.push(g)
      box(len - 0.02, 0.004, 0.022, g, cx, SLAB - 0.032, cz).rotation.y = ang
      const lt = new THREE.RectAreaLight('#ffd9a8', own ? 7 : 5, len, 0.03)
      lt.position.set(cx, SLAB - 0.04, cz)
      aim(lt, a, b2, new THREE.Vector3(0, -1, 0))
      scene!.add(lt)
      lamps.push(lt)
    }
    // floating panel: an island at the band's height, LED strip on its top edges glowing on the slab all round
    if (d.raft) {
      const thick = RAFT_THICK_MM / 1000
      const rp = raftPts(d)
      slabOf(new THREE.Shape(rp.map(v2)), under, under + thick, MAT.band)
      const [x, y, w, h] = d.raft.rect
      const r = RAFT_RADIUS_MM / 10
      const sides: [[number, number], [number, number]][] = [
        [[x + r, y], [x + w - r, y]], [[x + w, y + r], [x + w, y + h - r]],
        [[x + w - r, y + h], [x + r, y + h]], [[x, y + h - r], [x, y + r]],
      ]
      const [cx, cy] = [x + w / 2, y + h / 2]
      for (const [a, b] of sides) {
        const n = inward(a, b, cx, cy)
        strip(a, b, [n[0] * 1.6, n[1] * 1.6], under + thick + 0.008) // set back on top: hidden from below, only its glow shows
        if (!own) continue
        const len = M(Math.hypot(b[0] - a[0], b[1] - a[1]))
        const lt = new THREE.RectAreaLight('#ffc477', 10, len, 0.05)
        lt.position.set(M((a[0] + b[0]) / 2) + n[0] * 0.05, under + thick + 0.02, M((a[1] + b[1]) / 2) + n[1] * 0.05)
        faceUp(lt, a, b)
        scene!.add(lt)
        lamps.push(lt)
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
      sp.userData.room = d.room // spots only for the room you stand in: dozens at once would be slow
      sp.position.set(x, y - 0.02, z)
      // a spot is aimed sideways at what it lights (the pooja unit is east of the dining band)
      sp.target.position.set(l.k === 'spot' ? x + 0.9 : x, 0, z)
      scene!.add(sp, sp.target)
      lamps.push(sp)
    }
  }

  // the room's own services (every room's, on the whole flat)
  const mine = (r: string) => (props.whole ? !!CEILINGS[r] : r === props.room)
  // fans hang from the slab on a downrod
  for (const e of props.plan.elec?.points ?? []) {
    if (!mine(e.room) || e.k !== 'fan') continue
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
    if (!mine(f.room) || (f.k !== 'smoke' && f.k !== 'heat')) continue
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
    if (!mine(f.room) || f.k !== 'sprinkler' || !f.side) continue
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
    const ad = CEILINGS[a.room]
    if (!ad || !mine(a.room) || a.k !== 'ac' || !a.side) continue
    const into = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[a.side] as [number, number]
    const top = (ad.band[a.side] ? bandUnderside(ad) - AC_GAP_MM : SLAB_MM - AC_GAP_MM) / 1000
    const along = a.side === 'n' || a.side === 's'
    box(along ? 0.98 : 0.22, 0.3, along ? 0.22 : 0.98, MAT.white, M(a.x) + into[0] * 0.11, top - 0.15, M(a.y) + into[1] * 0.11)
  }

  // furniture: plain blocks, just enough to know where you are (hidden when looking up from under the flat)
  furnitureGroup = new THREE.Group()
  scene!.add(furnitureGroup)
  for (const [rid, o] of Object.entries(props.options)) {
    const d = CEILINGS[rid]
    if (d && mine(rid)) for (const it of o.items) furniture(it, d)
  }
}

function furnitureHeight(it: InteriorItem, d: CeilingDesign): [number, number, THREE.Material] | null {
  const label = it.label.toLowerCase()
  const fullHeight = () => {
    // runs to the slab if the ceiling stops in front of it, else to the band's underside
    const [cx, cy, cw, ch] = ceilingRect(props.plan, d)
    const [x, y, w, h] = it.rect
    const inside = x >= cx - 1 && y >= cy - 1 && x + w <= cx + cw + 1 && y + h <= cy + ch + 1
    return (inside ? bandUnderside(d) : SLAB_MM) / 1000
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

function furniture(it: InteriorItem, d: CeilingDesign) {
  const hh = furnitureHeight(it, d)
  if (!hh) return
  const [y0, y1, m] = hh
  if (it.poly) {
    const shape = new THREE.Shape(it.poly.map(([px = 0, py = 0]) => new THREE.Vector2(M(px), M(py))))
    const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false })
    const mesh = new THREE.Mesh(geo, m)
    mesh.rotation.x = Math.PI / 2
    mesh.position.y = y1
    furnitureGroup!.add(mesh)
    return
  }
  const [x, y, w, h] = it.rect
  furnitureGroup!.add(box(Math.max(M(w), 0.02), y1 - y0, Math.max(M(h), 0.02), m, M(x + w / 2), (y0 + y1) / 2, M(y + h / 2)))
}

// ---- camera ----
function place(kind: 'stand' | 'bed') {
  if (!camera || !controls) return
  if (floor) floor.visible = !overview.value
  if (furnitureGroup) furnitureGroup.visible = !overview.value
  if (overview.value) {
    // under the flat, looking up at every ceiling at once, a little tilted so the bands read as steps
    const cx = M(props.plan.width / 2), cz = M(props.plan.height / 2)
    camera.position.set(cx, -8.5, cz + 3.5)
    controls.target.set(cx, SLAB, cz)
    controls.maxDistance = 30
    controls.update()
    setLights()
    return
  }
  controls.maxDistance = 5
  if (!room.value || !design.value) return
  const [x = 0, y = 0, w = 0, h = 0] = room.value.rect
  const cx = M(x + w / 2), cz = M(y + h / 2)
  if (kind === 'bed' && bed.value) {
    const [bx, by, bw, bh] = bed.value.rect
    const px = M(bx + bw / 2), pz = M(by + bh / 2)
    camera.position.set(px, 0.75, pz)
    controls.target.set(px + 0.001, SLAB - 0.4, pz + 0.3)
  }
  else {
    // standing near one end, looking down the room's length, the way a room is usually photographed
    const long = w >= h
    const half = M(long ? w : h) / 2 - 0.55
    camera.position.set(long ? cx - half : cx, 1.45, long ? cz : cz - half)
    controls.target.set(long ? cx + half : cx, 1.95, long ? cz : cz + half)
  }
  controls.update()
  setLights()
}

function setLights() {
  for (const l of lamps) l.visible = lightsOn.value && (!l.userData.room || l.userData.room === props.room)
  for (const g of glows) g.emissiveIntensity = lightsOn.value ? (g.emissive.getHexString() === 'ffb347' ? 2 : 3) : 0
  if (hemi) hemi.intensity = lightsOn.value ? (overview.value ? 0.9 : 0.35) : 1.6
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
  const [x = 0, y = 0, w = 0, h = 0] = room.value?.rect ?? [0, 0, props.plan.width, props.plan.height]
  sun.position.set(M(x - w), 1.2, M(y + h * 2))
  sun.target.position.set(M(x + w / 2), SLAB, M(y + h / 2))
  scene.add(sun, sun.target)
  build()
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.minDistance = 0.3
  controls.maxDistance = props.whole ? 30 : 5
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
// a room page rebuilds for its room; the whole flat is built once and the camera moves
watch(() => props.room, () => {
  if (props.whole) {
    view.value = 'stand'
    place('stand')
    return
  }
  dispose()
  setup()
})
watch(lightsOn, setLights)
watch(view, v => place(v))
</script>

<template>
  <div ref="wrap" class="relative w-full h-full bg-neutral-900">
    <div class="absolute z-10 left-2 top-2 sm:left-3 sm:top-3 flex flex-wrap gap-1.5">
      <UFieldGroup v-if="!overview" size="sm">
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
      {{ overview ? 'Looking up from under the flat · drag to tilt, scroll to zoom' : 'Drag to look around' }} · slab {{ mmFtIn(SLAB_MM) }} · strip {{ mmFtIn(SLAB_MM - 150) }}
    </p>
  </div>
</template>
