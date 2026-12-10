import { useEffect, useRef } from "react";

/**
 * Login backdrop built from the SIPENA KPI logo: pixel blocks rising out of
 * the pen (records being catalogued) in front of circuit traces (reasoning),
 * navy on the left turning cyan on the right, like the mark itself.
 *
 * three.js is loaded on demand so it never weighs on other pages. If WebGL is
 * unavailable the navy CSS background behind the canvas is the fallback.
 * Reduced motion: one still frame, no loop, no pointer parallax.
 */

const NAVY = 0x082f49;
const BLOCK_NAVY = 0x2b6cb0;
const BLOCK_CYAN = 0x2fd4ef;
const TRACE = 0x38bdf8;

const Y_MIN = -4.5;
const Y_MAX = 6.5;
const GRID = 0.62; // blocks snap to a grid so they read as pixels, not confetti

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function AuthScene({ className = "" }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let disposed = false;
    let cleanup = () => {};

    import("three").then((THREE) => {
      if (disposed) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const small = window.matchMedia("(max-width: 1023px)").matches;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        return; // no WebGL: keep the CSS background
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
      renderer.setClearColor(NAVY, 0);
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(NAVY, 16, 30);
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
      camera.position.set(0, 0.6, 15);
      camera.lookAt(0, 0.6, 0);

      scene.add(new THREE.AmbientLight(0xffffff, 1.0));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(-4, 6, 8);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x7dd3fc, 0.9);
      rim.position.set(6, -2, -4);
      scene.add(rim);

      const world = new THREE.Group();
      scene.add(world);

      // Circuit traces: 45 degree bends ending in ring nodes, mirrored left/right.
      const traceMat = new THREE.LineBasicMaterial({ color: TRACE, transparent: true, opacity: 0.32 });
      const nodeMat = new THREE.MeshBasicMaterial({ color: TRACE, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
      const nodeGeo = new THREE.RingGeometry(0.13, 0.22, 24);
      const nodes = [];
      const traceShapes = [
        [[0.5, -3.2], [0.5, -1.6], [2.1, 0], [2.1, 1.4]],
        [[0.9, -3.4], [0.9, -2.4], [3.2, -0.1], [4.4, -0.1]],
        [[1.3, -3.6], [2.6, -2.3], [4.6, -2.3]],
        [[0.7, -2.0], [1.6, -1.1], [1.6, 2.6], [2.6, 3.6]],
        [[1.1, -2.9], [3.4, -0.6], [3.4, 2.2]],
      ];
      for (const side of [-1, 1]) {
        for (const pts of traceShapes) {
          const v = pts.map(([x, y]) => new THREE.Vector3(x * side, y, -2.2));
          world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), traceMat));
          const end = v[v.length - 1];
          const node = new THREE.Mesh(nodeGeo, nodeMat.clone());
          node.position.copy(end);
          node.userData.phase = Math.random() * Math.PI * 2;
          world.add(node);
          nodes.push(node);
        }
      }

      // Rising pixel blocks.
      const count = small ? 90 : 170;
      const blockGeo = new THREE.BoxGeometry(1, 1, 1);
      const blockMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05 });
      const blocks = new THREE.InstancedMesh(blockGeo, blockMat, count);
      blocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      world.add(blocks);

      const navy = new THREE.Color(BLOCK_NAVY);
      const cyan = new THREE.Color(BLOCK_CYAN);
      const tmpColor = new THREE.Color();
      const dummy = new THREE.Object3D();
      const sizes = [0.26, 0.38, 0.5];

      const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
      const spawn = (b, anywhere) => {
        // Narrow at the bottom (the pen tip), spreading as blocks rise.
        b.col = Math.round(gauss() * 4);
        b.z = Math.round(gauss() * 2) * GRID;
        b.y = anywhere ? Y_MIN + Math.random() * (Y_MAX - Y_MIN) : Y_MIN;
        b.speed = 0.28 + Math.random() * 0.42;
        b.size = sizes[Math.floor(Math.random() * sizes.length)];
        b.spin = (Math.random() < 0.25 ? 1 : 0) * (Math.random() - 0.5) * 0.6;
        b.rot = 0;
      };
      const state = Array.from({ length: count }, () => {
        const b = {};
        spawn(b, true);
        return b;
      });

      const place = (dt) => {
        for (let i = 0; i < count; i++) {
          const b = state[i];
          b.y += b.speed * dt;
          b.rot += b.spin * dt;
          if (b.y > Y_MAX) spawn(b, false);
          const rise = (b.y - Y_MIN) / (Y_MAX - Y_MIN);
          const spread = 0.55 + rise * 0.9;
          const x = b.col * GRID * spread;
          const s = b.size * smooth(Y_MIN, Y_MIN + 1.4, b.y) * (1 - smooth(Y_MAX - 2.2, Y_MAX, b.y));
          dummy.position.set(x, b.y, b.z);
          dummy.rotation.set(0, b.rot, 0);
          dummy.scale.setScalar(Math.max(s, 0.0001));
          dummy.updateMatrix();
          blocks.setMatrixAt(i, dummy.matrix);
          // Left half navy, right half cyan, lighter as blocks rise.
          const t = Math.min(1, Math.min(1, Math.max(0, (x + 2.2) / 4.4)) * 0.85 + rise * 0.2);
          blocks.setColorAt(i, tmpColor.copy(navy).lerp(cyan, t));
        }
        blocks.instanceMatrix.needsUpdate = true;
        if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
      };

      const resize = () => {
        const w = host.clientWidth || 1;
        const h = host.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // Keep the column framed on tall, narrow phone bands too.
        camera.position.z = camera.aspect < 1 ? 15 / Math.max(camera.aspect, 0.55) : camera.aspect > 2.2 ? 12 : 15;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(() => {
        resize();
        if (reduceMotion) renderer.render(scene, camera);
      });
      ro.observe(host);

      const pointer = { x: 0, y: 0 };
      const onPointer = (e) => {
        const r = host.getBoundingClientRect();
        pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      };

      const clock = new THREE.Clock();
      let running = false;
      const frame = () => {
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;
        place(dt);
        world.rotation.y += ((pointer.x * 0.22 + Math.sin(t * 0.12) * 0.12) - world.rotation.y) * 0.04;
        world.rotation.x += ((pointer.y * 0.06) - world.rotation.x) * 0.04;
        for (const n of nodes) {
          n.material.opacity = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.4 + n.userData.phase));
        }
        renderer.render(scene, camera);
      };
      const start = () => {
        if (running || reduceMotion) return;
        running = true;
        clock.getDelta();
        renderer.setAnimationLoop(frame);
      };
      const stop = () => {
        running = false;
        renderer.setAnimationLoop(null);
      };

      place(0);
      renderer.render(scene, camera);

      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !document.hidden) start(); else stop();
      });
      io.observe(host);
      const onVisibility = () => (document.hidden || !visible ? stop() : start());
      document.addEventListener("visibilitychange", onVisibility);
      if (!reduceMotion) window.addEventListener("pointermove", onPointer, { passive: true });
      start();

      cleanup = () => {
        stop();
        io.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointermove", onPointer);
        scene.traverse((o) => {
          o.geometry?.dispose();
          if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    }).catch(() => { /* chunk failed to load: keep the CSS background */ });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
