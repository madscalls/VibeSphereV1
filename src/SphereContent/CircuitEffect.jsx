import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

import { CIRCUIT_CONFIG } from "./circuitConfig";

import gsap from "gsap";
import * as THREE from "three";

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

const PATH_POINTS = [
  [
    [-0.38, -0.26, -0.025],
    [-0.14, -0.26, -0.025],
    [-0.14, -0.14, -0.025],
    [0.36, -0.14, -0.025],
  ],
  [
    [-0.34, 0.2, -0.025],
    [-0.2, 0.2, -0.025],
    [-0.2, 0.08, -0.025],
    [0.12, 0.08, -0.025],
    [0.12, 0.3, -0.025],
    [0.36, 0.3, -0.025],
  ],
  [
    [-0.34, 0.02, -0.025],
    [-0.02, 0.02, -0.025],
    [-0.02, -0.06, -0.025],
    [0.28, -0.06, -0.025],
    [0.28, 0.18, -0.025],
  ],
];

const PATH_CURVES = PATH_POINTS.map((points) => {
  const curve = new THREE.CurvePath();
  const vectors = points.map(
    ([x, y, z]) => new THREE.Vector3(x, y, z)
  );

  for (let index = 1; index < vectors.length; index += 1) {
    curve.add(new THREE.LineCurve3(vectors[index - 1], vectors[index]));
  }

  return curve;
});

const PATH_GEOMETRIES = PATH_POINTS.map((points) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setFromPoints(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );
  return geometry;
});

const NODE_POSITIONS = [
  [-0.38, -0.26, -0.02],
  [-0.14, -0.14, -0.02],
  [0.36, -0.14, -0.02],
  [-0.34, 0.2, -0.02],
  [0.12, 0.3, -0.02],
  [0.36, 0.3, -0.02],
  [-0.02, 0.02, -0.02],
  [0.28, 0.18, -0.02],
];

const ORIGIN = new THREE.Vector3();
const PULSE_GEOMETRY = new THREE.BoxGeometry(
  Math.max(0.025, trailLength / segments),
  0.018,
  0.015
);
const NODE_GEOMETRY = new THREE.CircleGeometry(0.018, 12);
const PULSES_PER_PATH = Math.max(1, Math.ceil(branches / PATH_CURVES.length));
const PULSE_OFFSETS = Array.from(
  { length: PULSES_PER_PATH },
  (_, index) => (index / PULSES_PER_PATH) * trailLength
);
const PULSE_SPEEDS = PATH_CURVES.map(
  (_, index) => speed * (1 + index * 0.18)
);

function readActiveGlow() {
  return getComputedStyle(document.documentElement)
    .getPropertyValue("--active-glow")
    .trim();
}

export default function CircuitEffect({ target, active }) {
  const groupRef = useRef(null);
  const lineMaterials = useRef([]);
  const nodeMaterials = useRef([]);
  const pulseMaterials = useRef([]);
  const pulseRefs = useRef([]);
  const nodeRefs = useRef([]);
  const animation = useRef(null);
  const colorAnimation = useRef(null);
  const elapsed = useRef(0);
  const pulseWorld = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Object3D(), []);
  const reducedMotion = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  useLayoutEffect(() => {
    if (!target || !groupRef.current) return;

    groupRef.current.position.fromArray(target.position);
    lookTarget.position.fromArray(target.position);
    lookTarget.lookAt(ORIGIN);
    lookTarget.rotateY(Math.PI);
    groupRef.current.quaternion.copy(lookTarget.quaternion);
  }, [lookTarget, target]);

  useEffect(() => {
    const materials = [
      ...lineMaterials.current,
      ...nodeMaterials.current,
      ...pulseMaterials.current,
    ].filter(Boolean);

    if (!materials.length) return;

    if (active) {
      const glow = readActiveGlow() || accentColor;

      if (glow) {
        for (const material of materials) {
          material.color.set(glow);
        }
      }
    }

    animation.current?.kill();
    animation.current = gsap.to(materials, {
      opacity: active ? Math.min((glowIntensity / 20) * 0.9, 1) : 0,
      duration: reducedMotion ? 0 : active ? 0.22 : 0.32,
      stagger: active ? 0.025 : 0,
      ease: "power2.out",
      overwrite: true,
      onStart: () => {
        if (groupRef.current) groupRef.current.visible = true;
      },
      onComplete: () => {
        if (!active && groupRef.current) groupRef.current.visible = false;
      },
    });

    colorAnimation.current?.kill();

    if (active && cycleColors && palette.length > 1) {
      const colorState = { value: `#${materials[0].color.getHexString()}` };
      const colorTimeline = gsap.timeline({
        repeat: -1,
        onUpdate: () => {
          for (const material of materials) {
            material.color.set(colorState.value);
          }
        },
      });

      for (const color of palette) {
        colorTimeline.to(colorState, {
          value: color,
          duration: colorTransitionDuration / palette.length,
          ease: "none",
        });
      }

      colorTimeline.to(colorState, {
        value: palette[0],
        duration: colorTransitionDuration / palette.length,
        ease: "none",
      });
      colorAnimation.current = colorTimeline;
    }

    return () => {
      animation.current?.kill();
      colorAnimation.current?.kill();
    };
  }, [active, reducedMotion, target]);

  useFrame((_, delta) => {
    if (!active || reducedMotion) return;

    const dt = Math.min(delta, 0.05);
    elapsed.current += dt;

    for (let pathIndex = 0; pathIndex < PATH_CURVES.length; pathIndex += 1) {
      const curve = PATH_CURVES[pathIndex];

      for (let pulseIndex = 0; pulseIndex < PULSE_OFFSETS.length; pulseIndex += 1) {
        const pulse = pulseRefs.current[
          pathIndex * PULSE_OFFSETS.length + pulseIndex
        ];

        if (!pulse) continue;

        let progress =
          (elapsed.current / PULSE_SPEEDS[pathIndex] +
            PULSE_OFFSETS[pulseIndex]) %
          1;

        if (randomizePaths) {
          progress = (progress + (target?.index ?? 0) * 0.137) % 1;

          if ((pathIndex + (target?.index ?? 0)) % 2 === 1) {
            progress = 1 - progress;
          }
        }

        progress = Math.floor(progress * segments) / segments;
        curve.getPointAt(progress, pulseWorld);
        pulse.position.copy(pulseWorld);
      }
    }

    for (let index = 0; index < nodeRefs.current.length; index += 1) {
      const node = nodeRefs.current[index];
      if (!node) continue;

      const sparkPhase = (elapsed.current * 0.7 + index * 0.137) % 1;
      const spark =
        sparkPhase > 0.9
          ? 1 + ((sparkPhase - 0.9) / 0.1) * 0.85
          : 0.82 + Math.sin(elapsed.current * 4 + index * 1.7) * 0.18;
      node.scale.setScalar(spark);
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      {PATH_GEOMETRIES.map((geometry, index) => (
        <line key={index} geometry={geometry} raycast={() => null}>
          <lineBasicMaterial
            ref={(material) => {
              lineMaterials.current[index] = material;
            }}
            color={accentColor}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </line>
      ))}

      {NODE_POSITIONS.map((position, index) => (
        <mesh
          key={position.join("-")}
          ref={(node) => {
            nodeRefs.current[index] = node;
          }}
          position={position}
          geometry={NODE_GEOMETRY}
          raycast={() => null}
        >
          <meshBasicMaterial
            ref={(material) => {
              nodeMaterials.current[index] = material;
            }}
            color={accentColor}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      ))}

      {PATH_CURVES.flatMap((_, pathIndex) =>
        PULSE_OFFSETS.map((_, pulseIndex) => {
          const index = pathIndex * PULSE_OFFSETS.length + pulseIndex;

          return (
            <mesh
              key={`pulse-${index}`}
              ref={(pulse) => {
                pulseRefs.current[index] = pulse;
              }}
              geometry={PULSE_GEOMETRY}
              raycast={() => null}
            >
              <meshBasicMaterial
                ref={(material) => {
                  pulseMaterials.current[index] = material;
                }}
                color={accentColor}
                transparent
                opacity={0}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                toneMapped={false}
              />
            </mesh>
          );
        })
      )}
    </group>
  );
}
