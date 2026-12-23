import {
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const AMBIENT_CONFIG = {
  branches: 24,
  samples: 40,
  radius: 2.35,
  speed: 0.08,
  trailLength: 0.26,
  opacity: 0.33,
  minArc: 0.18,
  maxArc: 0.5,
  minLength: 0.45,
  maxLength: 1.15,
};

const random = (min, max) =>
  min + Math.random() * (max - min);

function randomUnitVector() {
  const vector = new THREE.Vector3(
    random(-1, 1),
    random(-1, 1),
    random(-1, 1)
  );

  return vector.normalize();
}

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

function clampToSphere(point, radius) {
  if (point.length() > radius) {
    point.setLength(radius * 0.96);
  }

  return point;
}

function generateOrganicPath() {
  const center = randomPointInSphere(
    AMBIENT_CONFIG.radius * 0.52
  );

  const forward = randomUnitVector();

  let tangent = randomUnitVector();

  if (Math.abs(tangent.dot(forward)) > 0.82) {
    tangent = randomUnitVector();
  }

  tangent
    .sub(forward.clone().multiplyScalar(tangent.dot(forward)))
    .normalize();

  const binormal = new THREE.Vector3()
    .crossVectors(forward, tangent)
    .normalize();

  const turns = random(0.65, 1.35);
  const arcRadius = random(
    AMBIENT_CONFIG.minArc,
    AMBIENT_CONFIG.maxArc
  );
  const pathLength = random(
    AMBIENT_CONFIG.minLength,
    AMBIENT_CONFIG.maxLength
  );
  const spinDirection = Math.random() < 0.5 ? -1 : 1;

  const controlPoints = [];

  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const spiralAngle =
      spinDirection * t * Math.PI * 2 * turns;

    const radialScale =
      0.82 + Math.sin(t * Math.PI) * 0.24;

    const radialOffset = tangent
      .clone()
      .multiplyScalar(
        Math.cos(spiralAngle) *
          arcRadius *
          radialScale
      )
      .add(
        binormal.clone().multiplyScalar(
          Math.sin(spiralAngle) *
            arcRadius *
            radialScale
        )
      );

    const longitudinalOffset = forward
      .clone()
      .multiplyScalar((t - 0.5) * pathLength);

    const point = center
      .clone()
      .add(radialOffset)
      .add(longitudinalOffset);

    clampToSphere(
      point,
      AMBIENT_CONFIG.radius * 0.92
    );

    controlPoints.push(point);
  }

  const curve = new THREE.CatmullRomCurve3(
    controlPoints,
    false,
    "catmullrom",
    0.85
  );

  return {
    curve,
    progress: random(0, 1),
    speedVariation: random(0.7, 1.35),
  };
}

export default function AmbientCircuit({
  sharedColor,
}) {
  const geometryRef = useRef(null);
  const materialRef = useRef(null);
  const paths = useRef([]);

  const reducedMotion = useMemo(
    () =>
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches,
    []
  );

  const buffers = useMemo(() => {
    const maxVertices =
      AMBIENT_CONFIG.branches *
      AMBIENT_CONFIG.samples *
      2;

    return {
      positions: new Float32Array(
        maxVertices * 3
      ),
      colors: new Float32Array(maxVertices * 3),
    };
  }, []);

  useLayoutEffect(() => {
    paths.current = Array.from(
      { length: AMBIENT_CONFIG.branches },
      () => generateOrganicPath()
    );

    return () => {
      paths.current = [];
    };
  }, []);

  useFrame((_, delta) => {
    const geometry = geometryRef.current;
    const material = materialRef.current;

    if (!geometry || !material) return;

    if (sharedColor) {
      material.color.copy(sharedColor);
    }

    const dt = Math.min(delta, 0.05);

    const positions =
      geometry.attributes.position.array;

    const colors =
      geometry.attributes.color.array;

    let vertexCount = 0;

    function writeVertex(x, y, z, brightness) {
      const positionOffset = vertexCount * 3;

      positions[positionOffset] = x;
      positions[positionOffset + 1] = y;
      positions[positionOffset + 2] = z;

      const colorOffset = vertexCount * 3;

      colors[colorOffset] = brightness;
      colors[colorOffset + 1] = brightness;
      colors[colorOffset + 2] = brightness;

      vertexCount++;
    }

    for (
      let index = 0;
      index < paths.current.length;
      index++
    ) {
      let path = paths.current[index];

      if (!reducedMotion) {
        path.progress +=
          dt *
          AMBIENT_CONFIG.speed *
          path.speedVariation;
      }

      if (
        path.progress >=
        1 + AMBIENT_CONFIG.trailLength
      ) {
        path = generateOrganicPath();
        path.progress = 0;
        paths.current[index] = path;
      }

      const head = Math.min(1, path.progress);
      const tail = Math.max(
        0,
        path.progress - AMBIENT_CONFIG.trailLength
      );

      if (tail >= head) continue;

      for (
        let i = 0;
        i < AMBIENT_CONFIG.samples;
        i++
      ) {
        const segmentStart =
          i / AMBIENT_CONFIG.samples;
        const segmentEnd =
          (i + 1) / AMBIENT_CONFIG.samples;

        const start = Math.max(
          tail,
          segmentStart
        );
        const end = Math.min(head, segmentEnd);

        if (start >= end) continue;

        const pointA = path.curve.getPointAt(start);
        const pointB = path.curve.getPointAt(end);

        const startLight = THREE.MathUtils.clamp(
          1 -
            (head - start) /
              AMBIENT_CONFIG.trailLength,
          0,
          1
        );

        const endLight = THREE.MathUtils.clamp(
          1 -
            (head - end) /
              AMBIENT_CONFIG.trailLength,
          0,
          1
        );

        writeVertex(
          pointA.x,
          pointA.y,
          pointA.z,
          startLight
        );

        writeVertex(
          pointB.x,
          pointB.y,
          pointB.z,
          endLight
        );
      }
    }

    geometry.setDrawRange(0, vertexCount);

    geometry.attributes.position.needsUpdate =
      true;
    geometry.attributes.color.needsUpdate = true;
  });

  return (
    <lineSegments
      frustumCulled={false}
      raycast={() => null}
      renderOrder={1}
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

      <lineBasicMaterial
        ref={materialRef}
        color="#ffffff"
        vertexColors
        transparent
        opacity={AMBIENT_CONFIG.opacity}
        blending={THREE.AdditiveBlending}
        depthTest={true}
        depthWrite={false}
        toneMapped={false}
      />
    </lineSegments>
  );
}