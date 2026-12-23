import {
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const FIREFLY_CONFIG = {
  count: 30,
  radius: 2.2,
  size: 0.055,
  drift: 0.16,
};

const random = (min, max) =>
  min + Math.random() * (max - min);

function randomPointInSphere(radius) {
  const point = new THREE.Vector3();

  do {
    point.set(
      random(-1, 1),
      random(-1, 1),
      random(-1, 1)
    );
  } while (point.lengthSq() > 1);

  return point.multiplyScalar(radius);
}

export default function AmbientFireflies({
  sharedColor,
}) {
  const geometryRef = useRef(null);
  const particles = useRef([]);

  const buffers = useMemo(() => {
    return {
      positions: new Float32Array(
        FIREFLY_CONFIG.count * 3
      ),
      colors: new Float32Array(
        FIREFLY_CONFIG.count * 3
      ),
    };
  }, []);

  useLayoutEffect(() => {
    particles.current = Array.from(
      { length: FIREFLY_CONFIG.count },
      () => ({
        position: randomPointInSphere(
          FIREFLY_CONFIG.radius
        ),
        velocity: new THREE.Vector3(
          random(-1, 1),
          random(-1, 1),
          random(-1, 1)
        )
          .normalize()
          .multiplyScalar(
            random(0.02, FIREFLY_CONFIG.drift)
          ),
        phase: random(0, Math.PI * 2),
        speed: random(0.9, 2.2),
      })
    );

    return () => {
      particles.current = [];
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const geometry = geometryRef.current;

    if (!geometry) return;

    const positions =
      geometry.attributes.position.array;
    const colors =
      geometry.attributes.color.array;

    const baseColor = sharedColor
      ? sharedColor
      : new THREE.Color("#ffffff");

    const time = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    for (
      let i = 0;
      i < particles.current.length;
      i++
    ) {
      const particle = particles.current[i];

      particle.position.addScaledVector(
        particle.velocity,
        dt
      );

      if (
        particle.position.length() >
        FIREFLY_CONFIG.radius
      ) {
        particle.velocity
          .multiplyScalar(-1)
          .add(
            particle.position
              .clone()
              .normalize()
              .multiplyScalar(-0.03)
          );

        particle.position.setLength(
          FIREFLY_CONFIG.radius * 0.96
        );
      }

      const flicker =
        0.12 +
        0.88 *
          Math.pow(
            Math.max(
              0,
              Math.sin(
                time * particle.speed +
                  particle.phase
              )
            ),
            4
          );

      const positionOffset = i * 3;

      positions[positionOffset] =
        particle.position.x;
      positions[positionOffset + 1] =
        particle.position.y;
      positions[positionOffset + 2] =
        particle.position.z;

      colors[positionOffset] =
        baseColor.r * flicker;
      colors[positionOffset + 1] =
        baseColor.g * flicker;
      colors[positionOffset + 2] =
        baseColor.b * flicker;
    }

    geometry.attributes.position.needsUpdate =
      true;
    geometry.attributes.color.needsUpdate = true;
  });

  return (
    <points
      frustumCulled={false}
      raycast={() => null}
      renderOrder={2}
    >
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute
          attach="attributes-position"
          args={[buffers.positions, 3]}
          usage={THREE.DynamicDrawUsage}
        />

        <bufferAttribute
          attach="attributes-color"
          args={[buffers.colors, 3]}
          usage={THREE.DynamicDrawUsage}
        />
      </bufferGeometry>

      <pointsMaterial
        color="#ffffff"
        size={FIREFLY_CONFIG.size}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.95}
        blending={THREE.AdditiveBlending}
        depthTest={true}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}