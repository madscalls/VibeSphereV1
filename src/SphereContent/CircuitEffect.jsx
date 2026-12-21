import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";
import { CIRCUIT_CONFIG } from "./circuitConfig.js";

const {
  branches,
  segments,
  speed,
  trailLength,
  randomizePaths,
  glowIntensity,
  accentColor,
  cycleColors,
  colorTransitionDuration,
  palette,
} = CIRCUIT_CONFIG;

// Geometry settings
const TILE_EDGE = 0.21;
const CIRCUIT_DEPTH = 0.015;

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

function generatePath(index, delay = 0) {
  let direction = [...DIRECTIONS[index % DIRECTIONS.length]];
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
      direction = [-direction[0], -direction[1]];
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

function readActiveGlow() {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue("--active-glow")
      .trim() || accentColor
  );
}

// Vertex shader
const vertexShader = `
  attribute float brightness;
  attribute float edge;

  varying float vBrightness;
  varying float vEdge;

  void main() {
    vBrightness = brightness;
    vEdge = edge;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(position, 1.0);
  }
`;

// Fragment shader: creates a soft electrical glow
const fragmentShader = `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uGlow;

  varying float vBrightness;
  varying float vEdge;

  void main() {
    float distanceFromCenter = abs(vEdge);

    float core =
      1.0 - smoothstep(0.08, 0.42, distanceFromCenter);

    float halo =
      exp(-distanceFromCenter * 2.0);

    float intensity =
      core + halo * uGlow * 0.75;

    float alpha =
      max(0.035, intensity) *
      vBrightness *
      uOpacity *
      (1.0 - smoothstep(
        0.9,
        1.05,
        distanceFromCenter
      ));

    gl_FragColor = vec4(
      mix(uColor, vec3(1.0), core * 0.42),
      clamp(alpha, 0.0, 1.0)
    );

    #include <colorspace_fragment>
  }
`;

export default function CircuitEffect({
  target,
  active,
}) {
  const groupRef = useRef(null);
  const geometryRef = useRef(null);

  const paths = useRef([]);

  const fadeTween = useRef(null);
  const colorTimeline = useRef(null);

  const lookTarget = useMemo(
    () => new THREE.Object3D(),
    []
  );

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
      branches * segments * 6;

    return {
      positions: new Float32Array(
        maxVertices * 3
      ),

      brightness: new Float32Array(
        maxVertices
      ),

      edges: new Float32Array(
        maxVertices
      ),
    };
  }, []);

  const uniforms = useMemo(
    () => ({
      uColor: {
        value: new THREE.Color(accentColor),
      },

      uOpacity: {
        value: 0,
      },

      uGlow: {
        value: glowIntensity / 20,
      },
    }),
    []
  );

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

    paths.current = Array.from({ length: branches }, (_, index) => {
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
    });

    return () => {
      paths.current = [];
    };
  }, [active, target, reducedMotion]);

  // GSAP activation and color animation
  useEffect(() => {
    const group = groupRef.current;

    fadeTween.current?.kill();
    colorTimeline.current?.kill();

    if (active) {
      if (group) group.visible = true;

      const startIndex =
        target?.colorIndex ?? palette.indexOf(target?.color);
      uniforms.uColor.value
        .set(target?.color || readActiveGlow() || accentColor);

      fadeTween.current = gsap.to(
        uniforms.uOpacity,
        {
          value: 1,
          duration: reducedMotion ? 0 : 0.3,
          ease: "power2.out",
          overwrite: true,
        }
      );

      if (
        cycleColors &&
        !reducedMotion &&
        palette.length > 1
      ) {
        const timeline = gsap.timeline({
          repeat: -1,
        });

        for (let offset = 1; offset <= palette.length; offset += 1) {
          const color =
            palette[(startIndex + offset) % palette.length];
          const nextColor =
            new THREE.Color(color);

          timeline.to(
            uniforms.uColor.value,
            {
              r: nextColor.r,
              g: nextColor.g,
              b: nextColor.b,

              duration: colorTransitionDuration,

              ease: "sine.inOut",
            }
          );
        }

        colorTimeline.current = timeline;
      }
    } else {
      fadeTween.current = gsap.to(
        uniforms.uOpacity,
        {
          value: 0,
          duration: reducedMotion ? 0 : 0.35,
          ease: "power2.out",
          overwrite: true,

          onComplete: () => {
            if (group) group.visible = false;
          },
        }
      );
    }

    return () => {
      fadeTween.current?.kill();
      colorTimeline.current?.kill();
    };
  }, [active, target, uniforms, reducedMotion]);

  // Draw and erase electrical snakes
  useFrame((_, delta) => {
    if (!active || !geometryRef.current) {
      return;
    }

    const dt = Math.min(delta, 0.05);

    const geometry = geometryRef.current;
    const positions =
      geometry.attributes.position.array;
    const brightness =
      geometry.attributes.brightness.array;
    const edges =
      geometry.attributes.edge.array;

    let vertexCount = 0;

    const halfWidth = 0.006;

    function writeVertex(x, y, light, edge) {
      const offset = vertexCount * 3;

      positions[offset] = x;
      positions[offset + 1] = y;
      positions[offset + 2] = CIRCUIT_DEPTH;

      brightness[vertexCount] = light;
      edges[vertexCount] = edge;

      vertexCount++;
    }

    for (
      let index = 0;
      index < paths.current.length;
      index++
    ) {
      let path = paths.current[index];

      if (reducedMotion) {
        // Reduced motion retains a static, partially drawn trail.
      } else if (path.delay > 0) {
        path.delay -= dt;
      } else {
        const velocity = dt * speed * path.speedVariation;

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

      // Render only the visible part of the path
      for (
        let i = 0;
        i < path.points.length - 1;
        i++
      ) {
        const segmentStart =
          path.lengths[i] /
          path.totalLength;

        const segmentEnd =
          path.lengths[i + 1] /
          path.totalLength;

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

        // Perpendicular vector creates trace width
        const nx =
          (-dy / length) * halfWidth;

        const ny =
          (dx / length) * halfWidth;

        // Bright head, fading tail
        const startLight =
          THREE.MathUtils.clamp(
            1 -
              (head - start) /
                trailLength,
            0,
            1
          );

        const endLight =
          THREE.MathUtils.clamp(
            1 -
              (head - end) /
                trailLength,
            0,
            1
          );

        // First triangle
        writeVertex(
          x1 + nx,
          y1 + ny,
          startLight,
          1
        );

        writeVertex(
          x1 - nx,
          y1 - ny,
          startLight,
          -1
        );

        writeVertex(
          x2 + nx,
          y2 + ny,
          endLight,
          1
        );

        // Second triangle
        writeVertex(
          x1 - nx,
          y1 - ny,
          startLight,
          -1
        );

        writeVertex(
          x2 - nx,
          y2 - ny,
          endLight,
          -1
        );

        writeVertex(
          x2 + nx,
          y2 + ny,
          endLight,
          1
        );
      }
    }

    geometry.setDrawRange(0, vertexCount);

    geometry.attributes.position.needsUpdate =
      true;

    geometry.attributes.brightness.needsUpdate =
      true;

    geometry.attributes.edge.needsUpdate =
      true;
  });

  return (
    <group ref={groupRef} visible={false}>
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
            attach="attributes-brightness"
            args={[buffers.brightness, 1]}
            usage={THREE.DynamicDrawUsage}
          />

          <bufferAttribute
            attach="attributes-edge"
            args={[buffers.edges, 1]}
            usage={THREE.DynamicDrawUsage}
          />
        </bufferGeometry>

        <shaderMaterial
          uniforms={uniforms}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent
          depthWrite={false}
          side={THREE.FrontSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}