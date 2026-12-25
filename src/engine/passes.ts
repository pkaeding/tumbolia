import * as THREE from 'three';
import type { Plate } from '../content/types';

const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const NOISE = /* glsl */`
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }`;

/** Outlines from depth and facing, then the grain of the paper. */
export const printPass = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {
    tColor: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() },
    uNear: { value: 0.1 }, uFar: { value: 100 }, uInk: { value: new THREE.Color() }, uEdge: { value: 1 },
    uFade: { value: 60 }, uGrain: { value: 1 }, uWidth: { value: 1 },
  },
  vertexShader: QUAD,
  fragmentShader: /* glsl */`
    varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform vec2 uPx; uniform vec3 uInk;
    uniform float uNear, uFar, uEdge, uFade, uGrain, uWidth;
    ${NOISE}
    float z(vec2 p){ float d = texture2D(tDepth, p).x * 2.0 - 1.0; return 2.0*uNear*uFar / (uFar + uNear - d*(uFar - uNear)); }
    void main(){
      vec4 c = texture2D(tColor, vUv); vec3 col = c.rgb;
      if (uEdge > 0.0) {
        vec2 dx = vec2(uPx.x, 0.0) * uWidth, dy = vec2(0.0, uPx.y) * uWidth;
        float m = z(vUv), l = z(vUv-dx), r = z(vUv+dx), u = z(vUv+dy), d = z(vUv-dy);
        float bend = (abs(l + r - 2.0*m) + abs(u + d - 2.0*m)) / m;
        float turn = abs(texture2D(tColor, vUv-dx).a - texture2D(tColor, vUv+dx).a) + abs(texture2D(tColor, vUv+dy).a - texture2D(tColor, vUv-dy).a);
        float e = max(smoothstep(0.03, 0.09, bend), smoothstep(0.1, 0.28, turn));
        float near = min(m, min(min(l, r), min(u, d)));
        col = mix(col, uInk, e * uEdge * (1.0 - smoothstep(uFade * 0.35, uFade, near)));
      }
      vec2 px = vUv / uPx;
      float g = noise(px * 0.7) * 0.5 + noise(px * vec2(0.09, 0.31)) * 0.5;
      col *= 1.0 + (g - 0.5) * 0.07 * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }`,
});

/** The last step to the screen. */
export const screenPass = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tColor: { value: null }, uVignette: { value: 0.35 }, uShut: { value: 0 } },
  vertexShader: QUAD,
  fragmentShader: /* glsl */`
    varying vec2 vUv; uniform sampler2D tColor; uniform float uVignette, uShut;
    void main(){
      vec2 p = vUv - 0.5; float v = 1.0 - uVignette * smoothstep(0.25, 0.95, length(p) * 1.25);
      gl_FragColor = vec4(max(texture2D(tColor, vUv).rgb, 0.0) * v * (1.0 - uShut), 1.0);
      #include <colorspace_fragment>
    }`,
});

/** The far wall of a chamber: a gradient cut in fine level lines. */
export const domeMaterial = (p: Plate) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false,
  uniforms: { uPaper: { value: new THREE.Color(p.paper) }, uInk: { value: new THREE.Color(p.ink) }, uDark: { value: p.dark ? 1 : 0 } },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = (projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0)).xyww; }',
  fragmentShader: /* glsl */`
    varying vec3 vDir; uniform vec3 uPaper, uInk; uniform float uDark;
    void main(){
      vec3 d = normalize(vDir); float up = asin(clamp(d.y, -1.0, 1.0));
      float cover = uDark > 0.5 ? 0.16 * smoothstep(0.7, -0.35, abs(up)) : 0.05 + 0.3 * smoothstep(0.1, 1.4, up) + 0.22 * smoothstep(-0.2, -1.4, up);
      float c = up * 58.0, w = fwidth(c), tri = abs(fract(c) - 0.5) * 2.0;
      float line = smoothstep(1.0 - cover - w, 1.0 - cover + w, tri) * (1.0 - smoothstep(0.4, 1.0, w));
      gl_FragColor = vec4(mix(uPaper, uInk, line * (uDark > 0.5 ? 0.22 : 0.3)), 0.0);
    }`,
});

/** The skin of a seed: a window on the chamber inside, seen exactly in place. */
export const skinMaterial = (outer: Plate, inner: Plate) => new THREE.ShaderMaterial({
  uniforms: {
    tInner: { value: null }, uHas: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uFlat: { value: new THREE.Color(inner.paper) },
    uRim: { value: new THREE.Color(outer.accent) }, uLine: { value: new THREE.Color(inner.ink) }, uFade: { value: 1 }, uTime: { value: 0 }, uHot: { value: 0 },
  },
  vertexShader: 'varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix*p; }',
  fragmentShader: /* glsl */`
    varying vec3 vN, vV; uniform sampler2D tInner; uniform float uHas, uFade, uTime, uHot; uniform vec2 uRes; uniform vec3 uFlat, uRim, uLine;
    void main(){
      vec3 n = normalize(vN); float f = 1.0 - clamp(dot(n, normalize(vV)), 0.0, 1.0);
      vec2 uv = gl_FragCoord.xy / uRes - n.xy * pow(f, 3.0) * 0.05 * uFade;
      vec3 inside = mix(uFlat, texture2D(tInner, uv).rgb, uHas);
      float glint = smoothstep(0.93, 0.99, dot(n, normalize(vec3(-0.5, 0.65, 0.6))));
      vec3 col = mix(inside, uRim * 1.25, (smoothstep(0.5, 1.0, f) * (0.75 + 0.15 * sin(uTime * 1.7)) + uHot * 0.18) * uFade);
      col = mix(col, vec3(1.0), glint * 0.8 * uFade);
      gl_FragColor = vec4(col, 0.02);
    }`,
});
