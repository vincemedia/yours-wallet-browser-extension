'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { rng } from '@/lib/rng';
import { cn } from '@/lib/utils';

/**
 * Paper catching, from the point the flame touches it.
 *
 * The straight glowing line this replaces was a lie about how anything burns.
 * Fire starts where it is lit and goes outwards, faster upwards than down,
 * and the edge it leaves is not a line — it is a ragged front of char with a
 * ring of ember riding it and brown scorch running ahead.
 *
 * Which is all one piece of arithmetic. A noise-lobed radius grows from the
 * ignition point; the distance from that front, measured in pixels, is the
 * only input to everything else — ahead of it the artwork toasts, at it the
 * ember burns, behind it there is char, and behind that there is nothing. The
 * shaping is lifted from React Bits' EmberReveal, with its second image
 * replaced by the one thing a burning card actually reveals, which is the
 * sheet behind it.
 *
 * `three` is already here for the card viewer. Nothing is drawn until the
 * burn starts: before that the canvas holds one frame of the plain artwork,
 * so handing over costs nothing and shows nothing.
 */

/** How much further the front reaches upward than down. Hot air. */
export const RISE = 2.1;
/**
 * How far the radius travels over the whole burn.
 *
 * In the same units the front is measured in, which is the card's short side.
 * The far corner of a portrait card sits about one of those from the ignition
 * point once the upward stretch is taken off it — but the number that works is
 * smaller than that, because the noise the edge is cut with pushes the fire
 * well ahead of its nominal radius. Measured rather than reasoned: at 1.7 the
 * card was ash with a second still to go.
 */
export const REACH = 1.2;

/**
 * When the front arrives somewhere, as a fraction of the burn.
 *
 * The same geometry the shader uses, in JavaScript, so anything drawn beside
 * the canvas — the ash, mostly — can light at the moment the fire actually
 * gets to it rather than on a guess. Undoes the ease on the way out, because
 * the caller is handing back a time and the progress it feeds the shader is
 * smoothstepped.
 */
export function frontReaches(x: number, y: number, origin: readonly [number, number]): number {
  const ax = x - origin[0];
  const ay = (y - origin[1]) / (y > origin[1] ? RISE : 1);
  const want = Math.min(1, Math.hypot(ax, ay) / REACH);
  return Math.max(0, 0.5 - Math.sin(Math.asin(1 - 2 * want) / 3));
}

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const NOISE = /* glsl */ `
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float gradientNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash2(i), f);
  float b = dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.55;
  mat2 turn = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    sum += amp * gradientNoise(p);
    p = turn * p * 2.03 + 11.7;
    amp *= 0.5;
  }
  return sum;
}

float fbm3(vec2 p) {
  float sum = 0.0;
  float amp = 0.6;
  mat2 turn = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    sum += amp * gradientNoise(p);
    p = turn * p * 2.07 + 5.3;
    amp *= 0.5;
  }
  return sum;
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uImage;
uniform vec2 uResolution;
uniform float uTime;
uniform float uProgress;
uniform vec2 uOrigin;
uniform float uSeed;
uniform float uPixelRatio;
uniform vec3 uEmber;
uniform vec3 uChar;
varying vec2 vUv;
${NOISE}

void main() {
  float unit = min(uResolution.x, uResolution.y);
  vec2 aspect = uResolution / unit;
  vec2 q = vUv * uResolution / unit * 3.4 + uSeed;

  // The front: a circle from the ignition point, chewed by fractal noise so
  // it spreads in lobes, and stretched upward because fire climbs.
  vec2 away = (vUv - uOrigin) * aspect;
  away.y /= away.y > 0.0 ? ${RISE.toFixed(2)} : 1.0;
  float lobes = fbm(away * 2.6 + uSeed) * 0.5;
  float radius = uProgress * ${REACH.toFixed(2)};
  float heat = 1.0 - smoothstep(radius - 0.14, radius + 0.14, length(away) * (1.0 + lobes));

  float touched = smoothstep(0.0005, 0.04, heat);
  float w = 1.1 * uPixelRatio * clamp(unit / uPixelRatio / 420.0, 0.6, 1.6);

  // Distance from the edge, in pixels. Everything below reads off this.
  vec2 warp = vec2(0.0);
  float shape = 0.0;
  if (heat > 0.0004) {
    warp = vec2(fbm3(q * 0.6 + 3.1), fbm3(q * 0.6 - 5.3));
    shape = fbm3(q + warp * 1.1);
  }
  float v = heat + 0.72 * shape * touched - 0.5;
  float slope = max(fwidth(v), 1e-5);
  float d = v / slope;
  float jag = gradientNoise(q * 8.0 + warp * 2.0) * 0.65 + gradientNoise(q * 19.0 + warp) * 0.35;
  d += jag * 5.2 * w * (1.0 - smoothstep(20.0 * w, 60.0 * w, abs(d)));

  vec3 art = texture2D(uImage, vUv).rgb;

  // Ahead of the front the paper browns before it goes.
  float toast = pow(smoothstep(-0.22, 0.0, v), 2.0) * (1.0 - smoothstep(0.0, 0.02, v)) * touched;
  toast = max(toast, (1.0 - smoothstep(0.0, 16.0 * w, max(-d, 0.0))) * step(d, 0.5) * touched * 0.8);
  float luma = dot(art, vec3(0.299, 0.587, 0.114));
  vec3 browned = vec3(luma) * vec3(1.0, 0.68, 0.4) * 0.8 + vec3(0.05, 0.025, 0.0);
  vec3 color = mix(art, browned, toast * 0.95);
  color *= 1.0 - toast * 0.42;

  // Behind it, char — mottled, because ash is never flat.
  float mottle = 0.55 + 0.9 * (0.5 + 0.5 * gradientNoise(q * 12.0 + warp * 4.0));
  float charZone = smoothstep(-10.0 * w, -2.2 * w, d);
  color = mix(color, uChar * mottle, charZone * 0.96);

  // And behind that, nothing at all.
  float cut = smoothstep(-0.6 * uPixelRatio, 0.6 * uPixelRatio, d);

  // The ember itself: a crawling line, a hotter core inside it, a halo around
  // it and loose sparks sitting back in the char.
  float crawl = gradientNoise(q * 1.4 + vec2(uTime * 0.7, -uTime * 1.1))
    + 0.5 * gradientNoise(q * 3.7 - vec2(uTime * 1.9, 0.0));
  float flicker = smoothstep(-0.6, 0.7, crawl);
  float burning = 0.12 + 1.25 * flicker * flicker;
  float thick = 0.7 + 0.7 * smoothstep(-0.4, 0.6, gradientNoise(q * 3.3 - vec2(uTime * 0.5, 0.0)));
  float line = exp(-pow((d + 1.4 * w) / (1.5 * w * thick), 2.0)) * burning;
  float core = exp(-pow((d + 1.1 * w) / (0.7 * w * thick), 2.0)) * burning;
  float sparks = smoothstep(0.55, 0.85, gradientNoise(q * 18.0 + warp * 3.0 + vec2(0.0, uTime * 0.4)))
    * charZone * (1.0 - cut) * smoothstep(-8.0 * w, -3.5 * w, d);
  float halo = exp(-abs(d + 1.5 * w) / (11.0 * w));

  vec3 hot = mix(uEmber, vec3(1.0, 0.9, 0.66), 0.8);
  vec3 deep = uEmber * vec3(0.75, 0.32, 0.16);
  vec3 emit = uEmber * line * 1.1
    + hot * core * 0.95
    + deep * halo * (0.25 + 0.5 * flicker)
    + mix(uEmber, hot, 0.4) * sparks * (0.35 + 0.65 * flicker);
  emit *= 1.5 * touched;
  emit = clamp(emit, 0.0, 1.0);

  color = 1.0 - (1.0 - color) * (1.0 - emit);

  // The hole takes the artwork with it, but not the light coming off the edge.
  float glow = max(max(emit.r, emit.g), emit.b);
  float alpha = clamp(1.0 - cut + glow * 0.75, 0.0, 1.0);
  gl_FragColor = vec4(color, alpha);
}
`;

export function EmberBurn({
  src,
  /** Where the flame touches, in the card's own box: 0,0 bottom-left. */
  origin = [0.82, 0.08],
  burning,
  duration,
  seed,
  onReady,
  className,
}: {
  src: string;
  origin?: [number, number];
  /** Struck. Until then the canvas holds one frame of the plain artwork. */
  burning: boolean;
  /** Seconds from the first lick to nothing left. */
  duration: number;
  seed: string;
  /** The artwork is loaded and on screen; whatever was standing in can go. */
  onReady?: () => void;
  className?: string;
}) {
  const host = useRef<HTMLCanvasElement>(null);
  /**
   * The clock lives here rather than in React.
   *
   * Progress changes sixty times a second and nothing outside this canvas
   * needs to know — pushing it through state would re-render the sheet, and
   * the ash that lives beside it, once per frame for no picture at all.
   */
  const live = useRef({ origin, burning, duration, since: 0 });
  // Read by the loader, which fires once and outlives any re-render.
  const announce = useRef(onReady);
  useEffect(() => {
    announce.current = onReady;
  }, [onReady]);

  useEffect(() => {
    live.current = {
      origin,
      burning,
      duration,
      // Restarted whenever it is struck, and left alone otherwise.
      since: burning ? live.current.since || performance.now() : 0,
    };
  }, [origin, burning, duration]);

  useEffect(() => {
    const canvas = host.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
    });
    renderer.setClearColor(0x000000, 0);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);

    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    const uniforms = {
      uImage: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOrigin: { value: new THREE.Vector2(origin[0], origin[1]) },
      uSeed: { value: rng(`ember:${seed}`).range(0, 90) },
      uPixelRatio: { value: dpr },
      uEmber: { value: new THREE.Color('#ff8a18') },
      uChar: { value: new THREE.Color('#0a0806') },
    };

    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    scene.add(quad);

    let frame = 0;
    let running = true;
    let ready = false;
    const started = performance.now();

    function size() {
      // Laid-out size, not the bounding box: the card leans a few degrees
      // away from the flame, and a rotated element's box is the rectangle
      // around the lean — which would hand the shader an aspect ratio the
      // canvas does not have.
      const w = Math.max(1, canvas!.clientWidth);
      const h = Math.max(1, canvas!.clientHeight);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
    }

    function draw() {
      if (!ready) return;
      const now = performance.now();
      const { burning: lit, since, duration: over, origin: at } = live.current;
      // Paper takes a moment to catch and then goes all at once.
      const t = lit && since ? Math.min(1, (now - since) / (over * 1000)) : 0;
      uniforms.uTime.value = (now - started) / 1000;
      uniforms.uProgress.value = t * t * (3 - 2 * t);
      uniforms.uOrigin.value.set(at[0], at[1]);
      renderer.render(scene, camera);
    }

    function loop() {
      if (!running) return;
      draw();
      // One frame is enough while it is only a card; the loop is for the fire.
      frame = requestAnimationFrame(loop);
    }

    const loader = new THREE.TextureLoader();
    loader.load(src, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      uniforms.uImage.value = texture;
      ready = true;
      size();
      draw();
      announce.current?.();
      loop();
    });

    const observer = new ResizeObserver(() => {
      size();
      draw();
    });
    observer.observe(canvas);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      uniforms.uImage.value?.dispose();
      quad.geometry.dispose();
      (quad.material as THREE.Material).dispose();
      renderer.dispose();
    };
    // Rebuilt only for a different card; progress rides the ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, seed]);

  return <canvas ref={host} aria-hidden className={cn('block size-full', className)} />;
}
