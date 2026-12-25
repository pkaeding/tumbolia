import * as THREE from 'three';
import type { Plate } from '../content/types';

/**
 * Everything solid is drawn as an engraving. A surface is lit as usual, then the light is
 * turned into lines: ink lines in the shade on pale plates, scratched light lines in the
 * light on dark ones. Line spacing steps by octaves with distance, so lines keep the same
 * width on the page however near you come. It is itself a pattern that never bottoms out.
 */
export interface InkOptions {
  /** Flat colour under the lines. Default: the plate's paper, a little shifted. */
  color?: THREE.ColorRepresentation;
  /** Line colour. Default: the plate's ink. */
  line?: THREE.ColorRepresentation;
  /** Lines per unit at a distance of about 16. */
  density?: number;
  /** Lines run level round the object. Best for round things. */
  round?: boolean;
  /** Shines by itself, 0 to 1. */
  glow?: number;
  /** Use the geometry's or instances' colours (multiplied in). */
  vertexColors?: boolean;
  side?: THREE.Side;
  /** See-through amount. Leave out for solid things. */
  opacity?: number;
}

const HEAD = /* glsl */`
uniform vec3 uLine; uniform float uDensity, uGlow, uDark, uRound;
varying vec3 vInkPos; varying vec3 vInkNormal;
float inkLine(float c, float cover) {
  float w = fwidth(c) * 0.8, tri = abs(fract(c) - 0.5) * 2.0;
  return smoothstep(1.0 - cover - w * 1.5, 1.0 - cover + w * 1.5, tri) * step(0.004, cover);
}
float inkOctaves(float c, float cover, float far) {
  float o = log2(max(far, 0.01) / 16.0), k = floor(o), f = exp2(-k);
  return mix(inkLine(c * f, cover), inkLine(c * f * 0.5, cover), smoothstep(0.35, 0.95, o - k));
}
float inkHatch(vec3 p, vec3 n, float d, float far) {
  vec3 a = abs(n); float c1, c2;
  if (uRound > 0.5) { c1 = p.y + 0.12 * p.x; c2 = p.x * 0.7 + p.z * 0.7 + p.y * 0.4; }
  else if (a.y > a.x && a.y > a.z) { c1 = p.x * 0.8 + p.z * 0.6; c2 = p.x * 0.6 - p.z * 0.8; }
  else if (a.x > a.z) { c1 = p.y * 0.8 + p.z * 0.6; c2 = p.y * 0.6 - p.z * 0.8; }
  else { c1 = p.y * 0.8 + p.x * 0.6; c2 = p.y * 0.6 - p.x * 0.8; }
  float one = inkOctaves(c1 * uDensity, clamp(d * 1.05, 0.0, 0.62), far);
  float two = inkOctaves(c2 * uDensity, clamp((d - 0.45) * 1.1, 0.0, 0.6), far);
  return max(one, two);
}`;

export class InkMaterial extends THREE.MeshLambertMaterial {
  readonly ink: { uLine: { value: THREE.Color }; uDensity: { value: number }; uGlow: { value: number }; uDark: { value: number }; uRound: { value: number } };
  constructor(plate: Plate, o: InkOptions = {}) {
    super({ color: '#ffffff', side: o.side ?? THREE.FrontSide, vertexColors: o.vertexColors ?? false });
    this.color.set(o.color ?? plate.paper);
    if (o.color === undefined) this.color.lerp(new THREE.Color(plate.dark ? plate.ink : '#ffffff'), plate.dark ? 0.06 : 0.25);
    this.ink = {
      uLine: { value: new THREE.Color(o.line ?? plate.ink) }, uDensity: { value: o.density ?? 5 },
      uGlow: { value: o.glow ?? 0 }, uDark: { value: plate.dark ? 1 : 0 }, uRound: { value: o.round ? 1 : 0 },
    };
    if (o.opacity !== undefined) seeThrough(this, o.opacity);
  }
  override onBeforeCompile(s: THREE.WebGLProgramParametersWithUniforms) {
    Object.assign(s.uniforms, this.ink);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vInkPos; varying vec3 vInkNormal;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 inkP = vec4(transformed, 1.0); vec3 inkN = objectNormal;
        #ifdef USE_INSTANCING
          inkP = instanceMatrix * inkP; inkN = mat3(instanceMatrix) * inkN;
        #endif
        vInkPos = (modelMatrix * inkP).xyz; vInkNormal = mat3(modelMatrix) * inkN;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <opaque_fragment>', /* glsl */`
        vec3 base = max(diffuseColor.rgb, vec3(0.0001));
        // The light alone: divide the surface colour back out of what was lit.
        vec3 lit = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / base;
        float tone = clamp(max(lit.r, max(lit.g, lit.b)), 0.0, 1.0);
        vec3 inkN = normalize(vInkNormal);
        float far = length(vViewPosition);
        float cover = uDark > 0.5 ? tone * 0.72 : pow(1.0 - tone, 1.15) * 0.95;
        float h = inkHatch(vInkPos, inkN, cover * (1.0 - uGlow), far);
        vec3 ground = uDark > 0.5 ? base * (0.55 + 0.6 * tone) : base * (0.86 + 0.14 * tone);
        outgoingLight = mix(ground, uLine, h * (uDark > 0.5 ? 0.8 : 0.9));
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.15, uGlow);
        #include <opaque_fragment>`)
      // The unused alpha of solid things carries which way they face, for the outlines.
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        #ifdef OPAQUE
          gl_FragColor.a = 0.5 + 0.38 * dot(inkN, vec3(0.62, 0.55, 0.36)) ;
        #endif`);
  }
  override clone(): this { throw new Error('make another with kit.ink() instead of cloning'); }
  override customProgramCacheKey() { return 'ink'; }
}

/** Blends colour but leaves the outline channel as it was. */
export function seeThrough<T extends THREE.Material>(m: T, opacity: number, add = false): T {
  m.transparent = true; m.opacity = opacity; m.depthWrite = false;
  m.blending = THREE.CustomBlending;
  m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  return m;
}
/** Flat, unlit colour: lamps, threads, letters. */
export const flat = (color: THREE.ColorRepresentation, opacity?: number, add = false) => {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  return opacity === undefined ? m : seeThrough(m, opacity, add);
};
export const thread = (color: THREE.ColorRepresentation, opacity = 1) => seeThrough(new THREE.LineBasicMaterial({ color }), opacity);
