import {
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import gsap from "gsap";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CIRCUIT_CONFIG } from "./circuitConfig.js";

const {
  branches,
  segments,
  speed,
  trailLength,
  randomizePaths,
  accentColor,
} = CIRCUIT_CONFIG;

// Geometry settings
const TILE_EDGE = 0.325;
const CIRCUIT_DEPTH = -0.025;

// Electrical glow layers
const GLOW_LAYERS = [
  { halfWidth: 0.024, opacity: 0.06 },
  { halfWidth: 0.012, opacity: 0.18 },
  { halfWidth: 0.006, opacity: 1 },
];

const MIN_SEGMENT = 0.03;
const MAX_SEGMENT = 0.075;
const CIRCUIT_EXTENT = 0.5;

const ORIGIN = new THREE.Vector3(0, 0, 0);

const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

const random = (min, max) =>
  min + Math.random() * (max - min);

// Generate randomized electrical paths
function generatePath(index, delay = 0) {
  let direction = [
    ...DIRECTIONS[index % DIRECTIONS.length],
  ];

  const [initialX, initialY] = direction;
  const offset = random(-0.18, 0.18);

  let x = initialX * TILE_EDGE - initialY * offset;
  let y = initialY * TILE_EDGE + initialX * offset;

  const points = [
    new THREE.Vector3(x, y, CIRCUIT_DEPTH),
  ];

  const lengths = [0];
  let totalLength = 0;

  for (let i = 0; i < segments; i++) {
    const distance = random(
      MIN_SEGMENT,
      MAX_SEGMENT
    );

    if (i > 0 && Math.random() < 0.58) {
      const turn = Math.random() < 0.5 ? 1 : -1;

      direction = [
        -direction[1] * turn,
        direction[0] * turn,
      ];
    }

    let nextX = x + direction[0] * distance;
    let nextY = y + direction[1] * distance;

    if (
      Math.abs(nextX) > CIRCUIT_EXTENT ||
      Math.abs(nextY) > CIRCUIT_EXTENT
    ) {
      direction = [
        -direction[0],
        -direction[1],
      ];

      nextX = x + direction[0] * distance;
      nextY = y + direction[1] * distance;
    }

    const next = new THREE.Vector3(
      nextX,
      nextY,
      CIRCUIT_DEPTH
    );

    totalLength += next.distanceTo(
      points[points.length - 1]
    );

    points.push(next);
    lengths.push(totalLength);

    x = nextX;
    y = nextY;
  }

  return {
    points,
    lengths,
    totalLength,
    headProgress: 0,
    tailProgress: 0,
    delay,
    speedVariation: random(0.75, 1.3),
  };
}

export default function CircuitEffect({
  target,
  active,
  sharedColor,
}) {
  // Object references
  const groupRef = useRef(null);
  const geometryRef = useRef(null);
  const materialRef = useRef(null);

  // Active electrical paths
  const paths = useRef([]);

  const lookTarget = useMemo(
    () => new THREE.Object3D(),
    []
  );

  // Accessibility preference
  const reducedMotion = useMemo(
    () =>
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches,
    []
  );

  // Preallocate geometry buffers
  const buffers = useMemo(() => {
    const maxVertices =
      branches *
      segments *
      6 *
      GLOW_LAYERS.length;

    return {
      positions: new Float32Array(
        maxVertices * 3
      ),

      colors: new Float32Array(
        maxVertices * 4
      ),
    };
  }, []);

  // Position circuitry behind the hovered tile
  useLayoutEffect(() => {
    if (!target || !groupRef.current) return;

    groupRef.current.position.fromArray(
      target.position
    );

    lookTarget.position.fromArray(
      target.position
    );

    lookTarget.lookAt(ORIGIN);
    lookTarget.rotateY(Math.PI);

    groupRef.current.quaternion.copy(
      lookTarget.quaternion
    );
  }, [target, lookTarget]);

  // Initialize randomized paths
  useLayoutEffect(() => {
    if (!active) return;

    paths.current = Array.from(
      { length: branches },
      (_, index) => {
        const path = generatePath(
          index,
          reducedMotion ? 0 : random(0, 0.45)
        );

        if (reducedMotion) {
          path.headProgress = 0.72;
        } else {
          path.headProgress = random(0.12, 0.42);
        }

        path.tailProgress = Math.max(
          0,
          path.headProgress - trailLength
        );

        return path;
      }
    );

    return () => {
      paths.current = [];
    };
  }, [active, target, reducedMotion]);


  // Subtle circuitry fade-in
useLayoutEffect(() => {
  const material = materialRef.current;

  if (!active || !material) return;

  const tween = gsap.fromTo(
    material,
    { opacity: 0 },
    {
      opacity: 1,
      duration: reducedMotion ? 0 : 0.45,
      ease: "power1.out",
      overwrite: true,
    }
  );

  return () => tween.kill();
}, [active, target, reducedMotion]);
  // Draw and erase electrical snakes
  useFrame((_, delta) => {
    if (!active || !geometryRef.current) {
      return;
    }

    // Synchronize with the master color animation
    if (materialRef.current && sharedColor) {
      materialRef.current.color.copy(sharedColor);
    }

    const dt = Math.min(delta, 0.05);

    const geometry = geometryRef.current;

    const positions =
      geometry.attributes.position.array;

    const colors =
      geometry.attributes.color.array;

    let vertexCount = 0;

    // Write vertex position and transparency
    function writeVertex(x, y, light) {
      const offset = vertexCount * 3;

      positions[offset] = x;
      positions[offset + 1] = y;
      positions[offset + 2] = CIRCUIT_DEPTH;

      const colorOffset = vertexCount * 4;

      colors[colorOffset] = 1;
      colors[colorOffset + 1] = 1;
      colors[colorOffset + 2] = 1;
      colors[colorOffset + 3] = light;

      vertexCount++;
    }

    // Iterate through each electrical path
    for (
      let index = 0;
      index < paths.current.length;
      index++
    ) {
      let path = paths.current[index];

      // Update head and tail positions
      if (reducedMotion) {
        // Keep a static trail for reduced motion
      } else if (path.delay > 0) {
        path.delay -= dt;
      } else {
        const velocity =
          dt * speed * path.speedVariation;

        if (path.headProgress < 1) {
          path.headProgress = Math.min(
            1,
            path.headProgress + velocity
          );

          path.tailProgress = Math.max(
            0,
            path.headProgress - trailLength
          );
        } else {
          path.tailProgress = Math.min(
            1,
            path.tailProgress + velocity
          );
        }
      }

      // Regenerate completed paths
      if (
        path.headProgress >= 1 &&
        path.tailProgress >= 1
      ) {
        if (randomizePaths) {
          path = generatePath(
            index,
            random(0.05, 0.35)
          );
        } else {
          path.headProgress = 0;
          path.tailProgress = 0;
          path.delay = random(0.05, 0.35);
        }

        paths.current[index] = path;
      }

      const head = path.headProgress;
      const tail = path.tailProgress;

      if (head <= 0 || tail >= head) continue;

      // Render only visible path segments
      for (
        let i = 0;
        i < path.points.length - 1;
        i++
      ) {
        const segmentStart =
          path.lengths[i] / path.totalLength;

        const segmentEnd =
          path.lengths[i + 1] / path.totalLength;

        const start = Math.max(
          tail,
          segmentStart
        );

        const end = Math.min(
          head,
          segmentEnd
        );

        if (start >= end) continue;

        const a = path.points[i];
        const b = path.points[i + 1];

        const startT =
          (start - segmentStart) /
          (segmentEnd - segmentStart);

        const endT =
          (end - segmentStart) /
          (segmentEnd - segmentStart);

        // Interpolate segment coordinates
        const x1 =
          a.x + (b.x - a.x) * startT;

        const y1 =
          a.y + (b.y - a.y) * startT;

        const x2 =
          a.x + (b.x - a.x) * endT;

        const y2 =
          a.y + (b.y - a.y) * endT;

        const dx = x2 - x1;
        const dy = y2 - y1;

        const length = Math.hypot(dx, dy);

        if (length === 0) continue;

        // Bright head, fading tail
        const startLight = THREE.MathUtils.clamp(
          1 - (head - start) / trailLength,
          0,
          1
        );

        const endLight = THREE.MathUtils.clamp(
          1 - (head - end) / trailLength,
          0,
          1
        );

        // Render each electrical glow layer
        for (const layer of GLOW_LAYERS) {
          const nx =
            (-dy / length) * layer.halfWidth;

          const ny =
            (dx / length) * layer.halfWidth;

          const startAlpha =
            startLight * layer.opacity;

          const endAlpha =
            endLight * layer.opacity;

          // First triangle
          writeVertex(
            x1 + nx,
            y1 + ny,
            startAlpha
          );

          writeVertex(
            x1 - nx,
            y1 - ny,
            startAlpha
          );

          writeVertex(
            x2 + nx,
            y2 + ny,
            endAlpha
          );

          // Second triangle
          writeVertex(
            x1 - nx,
            y1 - ny,
            startAlpha
          );

          writeVertex(
            x2 - nx,
            y2 - ny,
            endAlpha
          );

          writeVertex(
            x2 + nx,
            y2 + ny,
            endAlpha
          );
        }
      }
    }

    // Update rendered geometry
    geometry.setDrawRange(0, vertexCount);

    geometry.attributes.position.needsUpdate =
      true;

    geometry.attributes.color.needsUpdate =
      true;
  });

  return (
    <group
      ref={groupRef}
      visible={active}
    >
      <mesh
        frustumCulled={false}
        raycast={() => null}
        renderOrder={100}
      >
        <bufferGeometry ref={geometryRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[buffers.positions, 3]}
            usage={THREE.DynamicDrawUsage}
          />

          <bufferAttribute
            attach="attributes-color"
            args={[buffers.colors, 4]}
            usage={THREE.DynamicDrawUsage}
          />
        </bufferGeometry>

        <meshBasicMaterial
          ref={materialRef}
          color={target?.color || accentColor}
          vertexColors
          transparent
          blending={THREE.AdditiveBlending}
          side={THREE.FrontSide}
          depthTest={true}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}