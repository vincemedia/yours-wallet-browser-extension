'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
import { cn } from '@/lib/utils';

/**
 * The collectible, as the thing it actually is.
 *
 * A still of a 3D object is a photograph of it, and a collector who owns the
 * object can tell. These cards ship glTF, so wherever one is shown large it is
 * the glTF that is shown: lit, turning slowly on its own, and draggable, which
 * is the whole of what anybody wants to do with a thing in a case.
 *
 * It turns by itself until you touch it, and then it stops: an object that
 * keeps spinning while you are trying to look at one corner of it is an object
 * fighting you. It picks the drift back up once you let go.
 *
 * The still is the poster. It is drawn underneath and the canvas fades over it
 * once the geometry is up, so the card is never an empty box and the several
 * megabytes arriving are something nobody has to wait on.
 *
 * Every pointer is handled on the canvas element rather than on the mesh.
 * R3F's own events only fire where the ray hits the object, and a drag that
 * works only when it starts on the model is a drag that fails on the half of
 * attempts that start beside it.
 */

export function ModelView({
  src,
  className,
  poster,
  /** How far the camera sits back. Controlled, where a parent has buttons. */
  distance,
  onDistanceChange,
  min = 1.5,
  max = 5.5,
  /** Turns the pinch and the wheel off, for a card inside a page that scrolls. */
  zoomable = true,
  /** The tent. Off where the model is standing in for a card's own artwork. */
  stage = false,
}: {
  src: string;
  className?: string;
  poster?: React.ReactNode;
  distance?: number;
  onDistanceChange?: (next: number) => void;
  min?: number;
  max?: number;
  zoomable?: boolean;
  stage?: boolean;
}) {
  const [own, setOwn] = useState(2.6);
  const far = distance ?? own;

  const zoom = useCallback(
    (factor: number) => {
      if (!zoomable) return;
      const next = THREE.MathUtils.clamp(far * factor, min, max);
      if (onDistanceChange) onDistanceChange(next);
      else setOwn(next);
    },
    [far, min, max, onDistanceChange, zoomable],
  );

  const reset = useCallback(() => {
    if (onDistanceChange) onDistanceChange(2.6);
    else setOwn(2.6);
  }, [onDistanceChange]);

  const [ready, setReady] = useState(false);
  const show = useCallback(() => setReady(true), []);

  /*
   * The canvas waits for the box to stop moving.
   *
   * Three.js takes its drawing buffer and its camera aspect from the element's
   * measured rectangle, and a card that is still growing out of a grid cell
   * measures as whatever fraction of itself it is at that instant. A transform
   * is not a resize, so nothing tells it to look again: the scene stays
   * projected through a frame the card had for one frame on the way in, which
   * reads as the model being far too close and the wrong shape.
   *
   * So: mount it once the box has held still for a moment. The poster is
   * already doing the waiting, so there is nothing on screen to wait for.
   */
  const box = useRef<HTMLDivElement>(null);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    let timer = 0;
    const born = performance.now();
    const arm = () => {
      window.clearTimeout(timer);
      // A floor as well as a debounce. The card grows out of its grid cell
      // with a transform, and a transform is not a resize: the observer never
      // hears about it, so waiting only for quiet would mount into a box that
      // is still on its way to full size.
      const left = Math.max(0, 620 - (performance.now() - born));
      timer = window.setTimeout(() => setSettled(true), Math.max(220, left));
    };
    const watch = new ResizeObserver(arm);
    watch.observe(node);
    arm();
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
    };
  }, []);

  // And one more look once it is up, because the measurement three.js takes of
  // its own element is of the rectangle on screen, transform included.
  useEffect(() => {
    if (!settled) return;
    const id = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 140);
    return () => window.clearTimeout(id);
  }, [settled]);

  return (
    <div ref={box} className={cn('relative touch-none select-none', className)}>
      {/* The tent, behind the glass. Everything in it is a gradient, because
          none of it moves: a cyclorama built out of geometry is two more draw
          calls for something a radial gradient already does. */}
      {stage ? (
        <>
          <span aria-hidden className="lightbox pointer-events-none absolute inset-0" />
          <span aria-hidden className="lightbox-floor pointer-events-none absolute inset-x-[26%] bottom-[16%] h-[9%]" />
        </>
      ) : null}

      {poster ? (
        <div
          aria-hidden
          className={cn(
            'transition-opacity duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
            ready && 'opacity-0',
          )}
        >
          {poster}
        </div>
      ) : null}

      {/* The canvas goes in a box of ours rather than being positioned by its
          own className. R3F puts that class on the element it renders and
          sizes the container itself, so an `inset-0` handed to it lands on the
          wrong box and the scene ends up stacked under the poster instead of
          over it. */}
      {settled ? (
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
            poster && !ready && 'opacity-0',
          )}
        >
          <Canvas
            className="cursor-grab active:cursor-grabbing"
            camera={{ position: [0, 0, 2.6], fov: 35 }}
            dpr={[1, 2]}
            gl={{ antialias: true, alpha: true }}
          >
            {/* A lighting set rather than an environment map: a .hdr is another
            megabyte, and what a thing in a case actually has is a key, a fill,
            a rim and whatever the room is doing.

            The hemisphere is the room: sky above, floor below, which is what
            stops the underside of a dark object going to pure black and is the
            single biggest difference between this and a flat ambient. The rim
            is brand green and sits behind the object, so its edges pick up the
            one colour this app is allowed to be loud in. */}
            <hemisphereLight args={['#eaf6ef', '#121a16', 1.8]} />
            <ambientLight intensity={0.5} />
            <directionalLight position={[3.5, 4.5, 4]} intensity={3.4} />
            <directionalLight position={[-4, 1.5, 2]} intensity={1.3} color="#cfe9ff" />
            <directionalLight position={[-1.5, 2, -5]} intensity={3} color="#a1ff8b" />
            {/* Close in and low, to put a highlight on the face that is turned
            toward whoever is holding the phone. */}
            <pointLight position={[0, -0.5, 2.6]} intensity={3.2} distance={10} decay={2} />

            <Dolly to={far} />
            <Suspense fallback={null}>
              <Turntable onZoom={zoom} onReset={reset}>
                <Model src={src} onReady={show} />
              </Turntable>
            </Suspense>
          </Canvas>
        </div>
      ) : null}
    </div>
  );
}

/** The camera, easing to wherever the pinch, the wheel or the buttons put it. */
function Dolly({ to }: { to: number }) {
  useFrame((state, delta) => {
    const z = state.camera.position.z;
    state.camera.position.z = z + (to - z) * Math.min(1, delta * 9);
  });
  return null;
}

/**
 * The drift, and the hand that stops it.
 *
 * All of the gesture state lives in here, in one ref, and the listeners go on
 * the canvas element: one finger orbits, two pinch, a wheel dollies and a
 * double tap puts everything back. Nothing of it is React state, because this
 * is written on every pointermove and read on every frame, and a hundred and
 * twenty renders a second of a scene graph is a different thing entirely from
 * a hundred and twenty writes to an object.
 */
function Turntable({
  onZoom,
  onReset,
  children,
}: {
  onZoom: (factor: number) => void;
  onReset: () => void;
  children: React.ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const spin = useRef({ held: false, yaw: 0, pitch: 0, vx: 0 });
  const { gl } = useThree();

  useEffect(() => {
    const node = gl.domElement;

    // Pointer id to position, so a second finger turns the drag into a pinch
    // and lifting it turns it back.
    const points = new Map<number, { x: number; y: number }>();
    let span = 0;
    let last: { x: number; y: number } | null = null;

    const spread = () => {
      const [a, b] = [...points.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const down = (e: PointerEvent) => {
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      node.setPointerCapture(e.pointerId);
      if (points.size === 2) {
        span = spread();
        last = null;
      } else {
        spin.current.held = true;
        last = { x: e.clientX, y: e.clientY };
      }
    };

    const move = (e: PointerEvent) => {
      if (!points.has(e.pointerId)) return;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (points.size >= 2) {
        const next = spread();
        if (span && next) onZoom(span / next);
        span = next;
        return;
      }

      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
      spin.current.yaw += dx * 0.01;
      // Tilt is clamped: a card upside down is a card nobody meant to turn.
      spin.current.pitch = THREE.MathUtils.clamp(spin.current.pitch + dy * 0.008, -0.9, 0.9);
      spin.current.vx = dx * 0.01;
    };

    const up = (e: PointerEvent) => {
      points.delete(e.pointerId);
      node.releasePointerCapture?.(e.pointerId);
      if (points.size === 0) {
        spin.current.held = false;
        last = null;
      } else if (points.size === 1) {
        // Back to one finger: carry on orbiting from where it is now, rather
        // than jumping by the distance between the two.
        const only = [...points.values()][0];
        last = { x: only.x, y: only.y };
        spin.current.held = true;
      }
    };

    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      onZoom(1 + e.deltaY * 0.0015);
    };

    const double = () => {
      spin.current.yaw = 0;
      spin.current.pitch = 0;
      spin.current.vx = 0;
      onReset();
    };

    node.addEventListener('pointerdown', down);
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
    node.addEventListener('wheel', wheel, { passive: false });
    node.addEventListener('dblclick', double);
    return () => {
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', up);
      node.removeEventListener('wheel', wheel);
      node.removeEventListener('dblclick', double);
    };
  }, [gl, onZoom, onReset]);

  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    if (!spin.current.held) {
      // Back to its own slow turn, easing out of whatever flick it was given.
      spin.current.vx *= 0.94;
      spin.current.yaw += spin.current.vx + delta * 0.35;
    }
    node.rotation.y = spin.current.yaw;
    node.rotation.x = spin.current.pitch;
  });

  return <group ref={group}>{children}</group>;
}

/**
 * The model, centred and scaled to fit.
 *
 * Nothing about a file from somebody else's pipeline guarantees it sits on the
 * origin at a sensible size, and a card that arrives three units off to the
 * left is a card that is not on screen. Measured once, then moved.
 */
function Model({ src, onReady }: { src: string; onReady: () => void }) {
  const gltf = useLoader(GLTFLoader, src);
  /*
   * A copy, one per canvas.
   *
   * `useLoader` caches by url and hands every caller the same scene, and an
   * Object3D has one parent: two canvases showing the same collectible fight
   * over it, and the second one measures a model the first has already fitted
   * and scales it again. Cloning shares the geometries and the materials and
   * costs a walk of the node graph.
   */
  const [scene] = useState(() => gltf.scene.clone(true));
  const fitted = useRef<THREE.Group>(null);

  // A frame after the geometry is in the tree, not the moment it loads: the
  // poster has to stay up until there is something behind it to see.
  useEffect(() => {
    const id = requestAnimationFrame(() => onReady());
    return () => cancelAnimationFrame(id);
  }, [onReady]);

  /*
   * Measured once, and that "once" is load-bearing.
   *
   * `setFromObject` walks world matrices, and the moment this scene is inside
   * a group that has been scaled, the box comes back scaled too. Measuring it
   * again on the next render therefore measures the answer to the last one:
   * the scale feeds on itself and the model ends up at whatever size the loop
   * settles on, which is not the one anybody asked for.
   *
   * A lazy initial state runs exactly once, before any of that exists.
   */
  const [shape] = useState(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const extent = box.getSize(new THREE.Vector3());
    return {
      centre: box.getCenter(new THREE.Vector3()),
      longest: Math.max(extent.x, extent.y, extent.z || 1),
    };
  });
  const { centre, longest } = shape;

  /*
   * Fitted to the narrower side of whatever shape the canvas is, every frame.
   *
   * A fixed scale assumes a fixed frame, and the two surfaces this appears on
   * are nothing like the same shape: the card is a square and the viewer is a
   * tall slot on a phone. Fitting to the height alone put a model a unit and a
   * bit wide into a frame four tenths of a unit across, which is a controller
   * you could read the buttons on and nothing else.
   *
   * In the frame loop rather than in render, because the canvas is inside a
   * card that is still growing out of a grid cell when this first mounts, and
   * a scale worked out against the size it was halfway through that animation
   * is a scale that never gets corrected.
   *
   * Measured at the home distance rather than the live one, so dollying moves
   * the camera instead of resizing the object underneath it.
   */
  useFrame((state) => {
    const node = fitted.current;
    if (!node) return;
    const high = 2 * Math.tan((35 * Math.PI) / 180 / 2) * 2.6;
    const wide = high * (state.size.width / Math.max(1, state.size.height));
    // Two thirds, not all of it. The gap is what makes it look cased, and a
    // box turning on its axis sweeps its own diagonal, which is half again as
    // wide as its longest side.
    const scale = (Math.min(high, wide) * 0.68) / longest;
    node.scale.setScalar(scale);
    node.position.set(-centre.x * scale, -centre.y * scale, -centre.z * scale);
  });

  return (
    <group ref={fitted}>
      <primitive object={scene} />
    </group>
  );
}
