import * as THREE from 'three';
import { SLEW } from '../../core/tangle';

/** What the visitor can turn. `view` is how much the eye takes in: above 1 it sees past the glass, below 1 it does not. */
export interface Knobs { turn: number; view: number; tint: number; gain: number }

const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** One look in the mirror. `tRaw` is what the eye sees now; `tOld` is what the glass was showing. */
const LOOK = /* glsl */`
varying vec2 vUv; uniform sampler2D tRaw, tOld; uniform float uTint, uGain, uMost, uPx; uniform vec4 uPoke; uniform vec3 uA, uB, uC, uD, uE;
const vec3 LUMA = vec3(0.3, 0.55, 0.15);
vec3 plate(float t){ t *= 4.0; return t < 1.0 ? mix(uA, uB, t) : t < 2.0 ? mix(uB, uC, t - 1.0) : t < 3.0 ? mix(uC, uD, t - 2.0) : mix(uD, uE, t - 3.0); }
// The plate's inks, each made exactly as light as asked, so that the next look can read it back.
vec3 inks(float t){ vec3 c = plate(t); return c * t * t / max(0.001, dot(c, LUMA)); }
void main(){
  vec4 raw = texture2D(tRaw, vUv); vec3 old = texture2D(tOld, vUv).rgb;
  float edge = abs(texture2D(tRaw, vUv + vec2(uPx, 0.0)).a - raw.a) + abs(texture2D(tRaw, vUv + vec2(0.0, uPx)).a - raw.a);
  vec3 seen = mix(raw.rgb, uE, smoothstep(0.12, 0.3, edge) * 0.6) * uGain;
  // Each look may change every shade by one simple rule, r t (1 - t). Levels then take turns; at the far end of the knob they never repeat.
  float light = sqrt(clamp(dot(seen, LUMA), 0.0, 1.0)), t = (2.9 + uTint) * light * (1.0 - light);
  vec3 now = uTint > 0.0 ? inks(t) : seen;
  now = mix(now, vec3(uPoke.w > 0.0 ? uE : uA), abs(uPoke.w) * smoothstep(uPoke.z, uPoke.z * 0.5, distance(vUv, uPoke.xy)));
  // No point of the glass may change faster than this. It keeps the picture from flashing.
  gl_FragColor = vec4(clamp(now, old - uMost, old + uMost), 1.0);
}`;

export function makeFeed(size: number, centre: THREE.Vector3, radius: number, inks: string[]) {
  const target = (n: number, depth: boolean, type: THREE.TextureDataType = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(n, n, { type, depthBuffer: depth });
  const seen = target(size, true), small = target(24, false, THREE.UnsignedByteType); let shown = target(size, false), next = target(size, false);
  const eye = new THREE.PerspectiveCamera(50, 1, 0.5, 90), flatEye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), far = 14;
  const [a, b, c, d, e] = inks.map((x) => new THREE.Color(x));
  const look = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: QUAD, fragmentShader: LOOK, uniforms: { tRaw: { value: seen.texture }, tOld: { value: null }, uTint: { value: 0 }, uGain: { value: 1 }, uMost: { value: 1 }, uPx: { value: 1.5 / size }, uPoke: { value: new THREE.Vector4() }, uA: { value: a }, uB: { value: b }, uC: { value: c }, uD: { value: d }, uE: { value: e } } });
  const copy = new THREE.MeshBasicMaterial({ map: shown.texture, depthTest: false, depthWrite: false }), quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(new THREE.PlaneGeometry(2, 2), look); quad.frustumCulled = false;
  const glass = new THREE.MeshBasicMaterial({ map: shown.texture }), pixels = new Uint8Array(24 * 24 * 4), aim = new THREE.Vector3(0, 0, 1);
  return {
    glass, aim,
    /** The eye looks at the glass, and the glass shows what the eye saw. That is all there is. */
    step(r: THREE.WebGLRenderer, scene: THREE.Scene, k: Knobs, dt: number, poke?: { x: number; y: number; size: number; amount: number }) {
      const back = r.getRenderTarget(), u = look.uniforms;
      eye.position.copy(centre).addScaledVector(aim, far); eye.up.set(Math.sin(k.turn), Math.cos(k.turn), 0);
      eye.fov = 2 * THREE.MathUtils.radToDeg(Math.atan((radius * k.view) / far)); eye.updateProjectionMatrix(); eye.lookAt(centre);
      glass.map = shown.texture; r.setRenderTarget(seen); r.render(scene, eye);
      u.tOld!.value = shown.texture; u.uTint!.value = k.tint; u.uGain!.value = k.gain; u.uMost!.value = SLEW * dt; u.uPoke!.value.set(poke?.x ?? 0, poke?.y ?? 0, poke?.size ?? 0.1, poke?.amount ?? 0);
      quad.material = look; r.setRenderTarget(next); r.render(quad, flatEye);
      [shown, next] = [next, shown]; glass.map = shown.texture; r.setRenderTarget(back);
    },
    /** A very small copy of the picture, to compare it with itself later. */
    memory(r: THREE.WebGLRenderer) {
      const back = r.getRenderTarget(); copy.map = shown.texture; quad.material = copy; r.setRenderTarget(small); r.render(quad, flatEye);
      r.readRenderTargetPixels(small, 0, 0, 24, 24, pixels); r.setRenderTarget(back); return Uint8Array.from(pixels);
    },
  };
}
