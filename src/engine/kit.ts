import * as THREE from 'three';
import type { Chamber, Plate } from '../content/types';
import type { View } from './journey';
import { InkMaterial, type InkOptions } from './ink';
import type { Sound } from '../audio/sound';

export interface Quality { name: 'low' | 'medium' | 'high'; pixels: number; samples: number; shadow: number; amount: number; deep: boolean }
export const QUALITIES: Record<Quality['name'], Quality> = {
  low: { name: 'low', pixels: 0.75, samples: 0, shadow: 0, amount: 0.45, deep: false },
  medium: { name: 'medium', pixels: 1.25, samples: 2, shadow: 1024, amount: 0.75, deep: true },
  high: { name: 'high', pixels: 2, samples: 4, shadow: 2048, amount: 1, deep: true },
};

/** What a tap or drag on something in the scene is told. */
export interface Touch { point: THREE.Vector3; object: THREE.Object3D; instance?: number }

/** What a chamber is given to build itself with. */
export interface Kit {
  chamber: Chamber; plate: Plate; scene: THREE.Scene; sun: THREE.DirectionalLight;
  quality: Quality;
  /** True when the visitor asked for less motion: no drifting, no flashing, no spinning by itself. */
  calm: boolean;
  sound: Sound;
  ink(o?: InkOptions): InkMaterial;
  /** A mesh, added to `to` (default the scene), that casts and takes shadows. */
  mesh(g: THREE.BufferGeometry, m: THREE.Material, to?: THREE.Object3D): THREE.Mesh;
  /** Call `fn` when the object, or anything in it, is tapped. */
  tap(o: THREE.Object3D, fn: (t: Touch) => void): void;
  /**
   * Ease the camera to a view of the chamber's own. `null` gives it back to the journey.
   * `released` is called once if the view is given up: by the visitor moving on, by Escape, or by you.
   * It is not called when another view takes its place.
   */
  look(v: View | null, released?: () => void): void;
  /** Where things begin to fade into the paper and where they are gone, from the eye at home. Default 38 and 118. */
  haze(near: number, far: number): void;
  /** The camera, in this chamber's units. Read only. */
  camera: THREE.PerspectiveCamera;
  /** Say something short to everyone, screen readers included. */
  say(text: string): void;
  /** The chamber's secret has been found. Told once, and kept. `text` is what the finder is told. */
  secret(text: string): void;
  /** Something was let go: it goes to Tumbolia. A few words, such as "a hiccup". */
  letGo(what: string): void;
}
export interface Live {
  /** dt and t in seconds. `here` is true while this is the chamber the visitor is in. */
  update?(dt: number, t: number, here: boolean): void;
  /** Controls for the panel, made with src/ui/dom.ts. Built each time the panel opens. */
  controls?(): HTMLElement;
  /** The Play panel was opened or closed. */
  playing?(open: boolean): void;
  /** Called when the visitor leaves: stop sounds and timers. */
  leave?(): void;
}
export type Build = (kit: Kit) => Live;
