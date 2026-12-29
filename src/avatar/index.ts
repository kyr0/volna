import { teachers, type Teacher } from "../learning/dialogue"
import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  Scene,
  SkinnedMesh,
  Texture,
  WebGLRenderer,
} from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import type { Mood } from "../learning/content"
import { LipSync } from "./speech"

const poses = {
  neutral: {
    smile: 0.46,
    frown: 0,
    cheeks: 0.12,
    brows: 0.14,
    inner: 0.03,
    wide: 0.07,
    tilt: 0.02,
    pitch: 0,
  },
  happy: {
    smile: 0.83,
    frown: 0,
    cheeks: 0.47,
    brows: 0.24,
    inner: 0.1,
    wide: 0,
    tilt: 0.066,
    pitch: -0.016,
  },
  curious: {
    smile: 0.29,
    frown: 0,
    cheeks: 0.04,
    brows: 0.44,
    inner: 0.26,
    wide: 0.2,
    tilt: -0.099,
    pitch: 0.028,
  },
  surprised: {
    smile: 0.19,
    frown: 0,
    cheeks: 0,
    brows: 0.84,
    inner: 0.73,
    wide: 0.58,
    tilt: 0.013,
    pitch: -0.052,
  },
  encouraging: {
    smile: 0.62,
    frown: 0,
    cheeks: 0.26,
    brows: 0.28,
    inner: 0.3,
    wide: 0.13,
    tilt: -0.054,
    pitch: 0.034,
  },
  thoughtful: {
    smile: 0.2,
    frown: 0,
    cheeks: 0.1,
    brows: 0.05,
    inner: 0.22,
    wide: 0,
    tilt: 0.093,
    pitch: 0.037,
  },
  sad: { smile: 0, frown: 0.32, cheeks: 0, brows: 0, inner: 0.62, wide: 0, tilt: -0.049, pitch: 0.061 },
} satisfies Record<Mood, Record<string, number>>

export type TutorAvatar = {
  setEmotion(mood: string): void
  setAnalyser(source: AnalyserNode | null): void
  dispose(): void
}

/** The model and decoder ship locally. Animation follows the Web Audio output
 * analyser; a streaming provider never needs to predict clip durations. */
export async function createAvatar(host: HTMLElement, teacher: Teacher = "anya"): Promise<TutorAvatar> {
  // An offline render of this exact model remains visible during decoding,
  // or if this browser cannot create a WebGL2 context.
  const poster = new Image()
  poster.alt = ""
  poster.src = "avatar/" + teachers[teacher].poster + ".webp"
  poster.style.cssText = "width:100%;height:100%;display:block;object-fit:contain"
  host.append(poster)
  const surface = document.createElement("canvas")
  const context = surface.getContext("webgl2", { alpha: true, antialias: true })
  if (!context) throw new Error("WebGL2 unavailable")
  const { scene: model } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("avatar/" + teachers[teacher].model + ".glb")
  const scene = new Scene()
  const camera = new PerspectiveCamera(27, 1, 0.1, 5)
  camera.position.set(0, 1.67, 1.145)
  camera.lookAt(0, 1.555, 0)
  scene.add(model, new HemisphereLight(0xfff0f3, 0xffeee7, 1.25))
  function light(color: number, strength: number, x: number, y: number, z: number) {
    const lamp = new DirectionalLight(color, strength)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  light(0xfff4e8, 2, -1.8, 1.6, 1.9)
  light(0xffdaae, 3.8, 1, 1, -1.2)
  light(0xd3e0ff, 0.78, 1, 0.2, 1.2)

  const meshes: Mesh[] = []
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return
    meshes.push(object)
    const mat = object.material
    if (!Array.isArray(mat) && mat.name === "Human.high-poly") {
      mat.roughness = 0.24
      mat.emissiveMap = mat.map
      mat.emissive.setHex(0x696969)
    }
  })
  const targets = meshes.flatMap((mesh) =>
    Object.entries(mesh.morphTargetDictionary ?? {}).map(([name, index]) => ({
      name,
      index,
      weights: mesh.morphTargetInfluences!,
    })),
  )

  const head = model.getObjectByName("Head")!
  const rest = head.quaternion.clone()
  model.getObjectByName("Spine2")!.rotateY(0.22)
  model.getObjectByName("Neck")!.rotateY(-0.08)
  for (const side of ["Left", "Right"]) model.getObjectByName(side + "Arm")!.rotateX(0.48)

  const renderer = new WebGLRenderer({ canvas: surface, context, alpha: true, antialias: true })
  const gl = renderer.getContext() as WebGL2RenderingContext
  const info = gl.getExtension("WEBGL_debug_renderer_info")
  const software =
    !!info && /SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const canvas = renderer.domElement
  canvas.style.cssText = "width:100%;height:100%;display:block;pointer-events:none"
  canvas.setAttribute("aria-hidden", "true")
  let pending: WebGLSync | null = null
  let dirty = true
  let visible = false
  function fit() {
    const width = host.clientWidth
    const height = host.clientHeight
    visible = width > 0 && height > 0
    if (!visible) return
    if (canvas.parentNode === host) canvas.replaceWith(poster)
    camera.aspect = width / height
    camera.fov = Math.max(27, Math.min(37, 17 / camera.aspect))
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(software ? 0.8 : 2, Math.max(1.35, devicePixelRatio), 1080 / Math.max(width, height)),
    )
    renderer.setSize(width, height, false)
    dirty = true
  }
  const resize = new ResizeObserver(fit)
  resize.observe(host)
  function restore() {
    pending = null
    fit()
  }
  canvas.addEventListener("webglcontextrestored", restore)
  fit()
  const lips = new LipSync()
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const face: Record<string, number> = {}
  const pose = { ...poses.neutral }
  const features = Object.keys(pose) as (keyof typeof pose)[]
  let mood: keyof typeof poses = "neutral"
  let since = 0
  let previous = 0
  let speaking = false
  let blinkAt = performance.now() / 1000 + 2.8
  let raf = 0
  function tick(ms: number) {
    raf = requestAnimationFrame(tick)
    if (!visible || document.hidden || ms - previous < 1000 / (software ? 12 : 48)) return
    const still = software || reduced.matches
    if (software && pending) gl.flush()
    if (dirty && pending) {
      gl.deleteSync(pending)
      pending = null
    }
    if (still && !speaking && !dirty) return
    // Drop stale frames on slower GPUs instead of queueing obsolete mouth poses.
    if (pending) {
      if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return
      gl.deleteSync(pending)
      pending = null
    }
    const dt = Math.min(0.1, (ms - previous) / 1000)
    previous = ms
    const t = ms / 1000
    const level = lips.update(dt)
    const motion = still ? 0 : 1
    const relax = still ? 1 : 1 - Math.exp(-dt * 9)
    for (const key of features) pose[key] += (poses[mood][key] - pose[key]) * relax
    const age = Math.max(0, t - since)
    const nod = mood === "encouraging" ? 0.105 * Math.sin(age * 11) * Math.exp(-age * 2.4) : 0
    const yaw = motion * (0.018 * Math.sin(t * 1.81) + 0.022 * Math.sin(t * 0.81))
    const pitch = pose.pitch + motion * (nod + 0.016 * Math.sin(2.4 * t) + level * 0.017)
    model.position.y = motion * 0.002 * Math.sin(t * 2.1)
    head.quaternion.copy(rest)
    head
      .rotateY(yaw - 0.15)
      .rotateX(pitch - 0.03)
      .rotateZ(pose.tilt + motion * 0.013 * Math.sin(t * 1.7))

    const phase = t - blinkAt
    if (phase > 0.18) blinkAt = t + 2.5 + Math.random() * 3
    const blink = motion * Math.max(0, Math.min(1, phase / 0.065, (0.18 - phase) / 0.105))
    face.browInnerUp = pose.inner
    face.jawOpen = mood === "surprised" ? 0.17 * (still ? 0.55 : Math.exp(-age * 2.5)) * (1 - level) : 0
    for (const side of ["Left", "Right"]) {
      const dir = side === "Left" ? 1 : -1
      face["eyeBlink" + side] = blink
      face["eyeWide" + side] = pose.wide * (1 - blink)
      face["eyeLookOut" + side] = 0.1 - yaw * dir
      face["eyeLookUp" + side] = Math.max(0, pitch + 0.04)
      face["mouthSmile" + side] = pose.smile * (1 - level * 0.45)
      face["mouthFrown" + side] = pose.frown * (1 - level * 0.5)
      face["cheekSquint" + side] = pose.cheeks
      face["browOuterUp" + side] = pose.brows * (mood === "curious" ? 1 + dir * 0.51 : 1)
      face["browDown" + side] = mood === "thoughtful" ? 0.3 : 0
    }
    Object.assign(face, lips.weights)
    for (const { name, index, weights } of targets) weights[index] = face[name] ?? 0
    renderer.render(scene, camera)
    pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (poster.parentNode === host) poster.replaceWith(canvas)
    dirty = false
  }
  tick(performance.now())
  return {
    setEmotion(name) {
      mood = Object.hasOwn(poses, name) ? (name as keyof typeof poses) : "neutral"
      dirty = true
      since = performance.now() / 1000
    },
    setAnalyser(source) {
      lips.setSource(source)
      speaking = source !== null
      dirty = true
    },
    dispose() {
      cancelAnimationFrame(raf)
      if (pending) gl.deleteSync(pending)
      resize.disconnect()
      canvas.removeEventListener("webglcontextrestored", restore)
      lips.setSource(null)
      for (const mesh of meshes) {
        mesh.geometry.dispose()
        if (mesh instanceof SkinnedMesh) mesh.skeleton.dispose()
        for (const material of [mesh.material].flat()) {
          for (const value of Object.values(material)) {
            if (value instanceof Texture) value.dispose()
          }
          material.dispose()
        }
      }
      renderer.dispose()
      renderer.forceContextLoss()
      poster.remove()
      canvas.remove()
    },
  }
}
