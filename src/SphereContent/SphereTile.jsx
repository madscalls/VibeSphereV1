import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";
import { CIRCUIT_CONFIG } from "./circuitConfig.js";

const ORIGIN = new THREE.Vector3();
const CLICK_DISTANCE = 7;
const CLICK_DURATION = 650;

function createRoundedTileGeometry(width, height, radius) {
  const left = -width / 2;
  const bottom = -height / 2;
  const right = width / 2;
  const top = height / 2;
  const shape = new THREE.Shape();

  shape.moveTo(left + radius, bottom);
  shape.lineTo(right - radius, bottom);
  shape.quadraticCurveTo(right, bottom, right, bottom + radius);
  shape.lineTo(right, top - radius);
  shape.quadraticCurveTo(right, top, right - radius, top);
  shape.lineTo(left + radius, top);
  shape.quadraticCurveTo(left, top, left, top - radius);
  shape.lineTo(left, bottom + radius);
  shape.quadraticCurveTo(left, bottom, left + radius, bottom);

  return new THREE.ShapeGeometry(shape, 6);
}

const TILE_GEOMETRY = createRoundedTileGeometry(0.42, 0.42, 0.035);
const TILE_BORDER_GEOMETRY = new THREE.BufferGeometry().setFromPoints([
  new THREE.Vector3(-0.175, -0.21, 0.002),
  new THREE.Vector3(0.175, -0.21, 0.002),
  new THREE.Vector3(0.21, -0.175, 0.002),
  new THREE.Vector3(0.21, 0.175, 0.002),
  new THREE.Vector3(0.175, 0.21, 0.002),
  new THREE.Vector3(-0.175, 0.21, 0.002),
  new THREE.Vector3(-0.21, 0.175, 0.002),
  new THREE.Vector3(-0.21, -0.175, 0.002),
  new THREE.Vector3(-0.175, -0.21, 0.002),
]);

export default function SphereTile({
  index,
  position,
  onHover,
  onHoverEnd,
  onSelect,
  hidden = false,
  interactionDisabled = false,
  hoverColor = null,
}) {
  const { camera, gl } = useThree();
  const groupRef = useRef(null);
  const tileRef = useRef(null);
  const borderMaterialRef = useRef(null);
  const borderColorTimeline = useRef(null);
  const tween = useRef(null);
  const isHovered = useRef(false);
  const pointerCleanup = useRef(null);
  const reducedMotion = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  useLayoutEffect(() => {
    const group = groupRef.current;

    if (!group) return;

    group.position.fromArray(position);
    group.lookAt(ORIGIN);
    group.rotateY(Math.PI);

    const tile = tileRef.current;
    const borderMaterial = borderMaterialRef.current;

    return () => {
      tween.current?.kill();
      if (tile) {
        gsap.killTweensOf([
          tile.position,
          tile.scale,
          borderMaterial,
        ]);
      }
    };
  }, [position]);

  useEffect(
    () => () => {
      pointerCleanup.current?.();
    },
    []
  );

  useEffect(() => {
    borderColorTimeline.current?.kill();

    const material = borderMaterialRef.current;
    if (!material || !hoverColor || interactionDisabled) return;

    const startIndex = CIRCUIT_CONFIG.palette.indexOf(hoverColor);
    material.color.set(hoverColor);

    if (
      CIRCUIT_CONFIG.cycleColors &&
      !reducedMotion &&
      CIRCUIT_CONFIG.palette.length > 1
    ) {
      const timeline = gsap.timeline({ repeat: -1 });

      for (
        let offset = 1;
        offset <= CIRCUIT_CONFIG.palette.length;
        offset += 1
      ) {
        const nextColor = new THREE.Color(
          CIRCUIT_CONFIG.palette[
            (startIndex + offset) % CIRCUIT_CONFIG.palette.length
          ]
        );

        timeline.to(material.color, {
          r: nextColor.r,
          g: nextColor.g,
          b: nextColor.b,
          duration: CIRCUIT_CONFIG.colorTransitionDuration,
          ease: "sine.inOut",
        });
      }

      borderColorTimeline.current = timeline;
    }

    return () => borderColorTimeline.current?.kill();
  }, [hoverColor, interactionDisabled, reducedMotion]);

  useEffect(() => {
    if (!interactionDisabled || !isHovered.current) return;

    isHovered.current = false;
    tween.current?.kill();
    borderColorTimeline.current?.kill();

    gsap.to(tileRef.current.position, {
      z: 0,
      duration: 0.2,
      ease: "power2.out",
      overwrite: true,
    });
    gsap.to(tileRef.current.scale, {
      x: 1,
      y: 1,
      duration: 0.2,
      ease: "power2.out",
      overwrite: true,
    });
    gsap.to(borderMaterialRef.current, {
      opacity: 0,
      duration: 0.2,
      ease: "power2.out",
      overwrite: true,
    });
    onHoverEnd(index);
  }, [index, interactionDisabled, onHoverEnd]);

  function setHovered(hovered, event) {
    console.log("HOVER DETECTED", index, hovered);
    if (
      interactionDisabled ||
      isHovered.current === hovered
    ) return;

    event?.stopPropagation();
    isHovered.current = hovered;
    tween.current?.kill();

    tween.current = gsap.to(tileRef.current.position, {
      z: hovered ? 0.12 : 0,
      duration: reducedMotion ? 0.01 : hovered ? 0.24 : 0.38,
      ease: "power3.out",
      overwrite: true,
    });

    gsap.to(tileRef.current.scale, {
      x: hovered ? 1.06 : 1,
      y: hovered ? 1.06 : 1,
      duration: reducedMotion ? 0.01 : hovered ? 0.24 : 0.38,
      ease: "power3.out",
      overwrite: true,
    });
    gsap.to(borderMaterialRef.current, {
      opacity: hovered ? 1 : 0,
      duration: reducedMotion ? 0.01 : hovered ? 0.2 : 0.35,
      ease: "power2.out",
      overwrite: true,
    });

    if (hovered) {
      onHover(index, position);
    } else {
      onHoverEnd(index);
    }
  }

  function getOriginRect() {
    const tile = tileRef.current;

    if (!tile) return null;

    tile.updateWorldMatrix(true, false);
    const canvasBounds = gl.domElement.getBoundingClientRect();
    const points = [
      [-0.21, -0.21],
      [-0.21, 0.21],
      [0.21, -0.21],
      [0.21, 0.21],
    ].map(([x, y]) => {
      const projected = new THREE.Vector3(x, y, 0)
        .applyMatrix4(tile.matrixWorld)
        .project(camera);

      return {
        x: canvasBounds.left + ((projected.x + 1) * canvasBounds.width) / 2,
        y: canvasBounds.top + ((1 - projected.y) * canvasBounds.height) / 2,
      };
    });

    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const left = Math.min(...xs);
    const top = Math.min(...ys);

    return {
      left,
      top,
      width: Math.max(Math.max(...xs) - left, 24),
      height: Math.max(Math.max(...ys) - top, 24),
      rotation:
        (Math.atan2(
          points[2].y - points[0].y,
          points[2].x - points[0].x
        ) *
          180) /
        Math.PI,
    };
  }

  function beginPointerIntent(event) {
    if (interactionDisabled || event.button !== 0) return;

    const nativeEvent = event.nativeEvent ?? event;
    const pointerId = nativeEvent.pointerId;
    const startX = nativeEvent.clientX;
    const startY = nativeEvent.clientY;
    const startTime = performance.now();
    let moved = false;

    pointerCleanup.current?.();

    const handleMove = (pointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) return;

      if (
        Math.hypot(
          pointerEvent.clientX - startX,
          pointerEvent.clientY - startY
        ) > CLICK_DISTANCE
      ) {
        moved = true;
      }
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
      pointerCleanup.current = null;
    };

    const handlePointerUp = (pointerEvent) => {
      if (pointerEvent.pointerId !== pointerId) return;

      const isClick =
        !moved &&
        performance.now() - startTime <= CLICK_DURATION;

      cleanup();

      if (!isClick || interactionDisabled) return;

      const originRect = getOriginRect();

      if (originRect) {
        onSelect({ index, originRect });
      }
    };

    const handlePointerCancel = (pointerEvent) => {
      if (pointerEvent.pointerId === pointerId) cleanup();
    };

    pointerCleanup.current = cleanup;
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);

    setHovered(false);
  }

  return (
    <group ref={groupRef}>
      <line
        geometry={TILE_BORDER_GEOMETRY}
        visible={!hidden}
        raycast={() => null}
      >
        <lineBasicMaterial
          ref={borderMaterialRef}
          color="#06ef35"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </line>

      <mesh
        ref={tileRef}
        geometry={TILE_GEOMETRY}
        visible={!hidden}
        raycast={() => null}
      >
        <meshBasicMaterial color="#a8d8ff" />
      </mesh>

      <mesh
        geometry={TILE_GEOMETRY}
        visible={!hidden}
        position={[0, 0, 0.001]}
        onPointerDown={beginPointerIntent}
        onPointerOver={(event) => setHovered(true, event)}
        onPointerOut={(event) => setHovered(false, event)}
      >
        <meshBasicMaterial
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

    </group>
  );
}