import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";

const ORIGIN = new THREE.Vector3();
const CLICK_DISTANCE = 7;
const CLICK_DURATION = 650;

export default function SphereTile({
  index,
  position,
  onHover,
  onHoverEnd,
  onSelect,
  hidden = false,
  interactionDisabled = false,
}) {
  const { camera, gl } = useThree();
  const groupRef = useRef(null);
  const tileRef = useRef(null);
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

    return () => {
      tween.current?.kill();
      if (tile) {
        gsap.killTweensOf([
          tile.position,
          tile.scale,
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
    if (!interactionDisabled || !isHovered.current) return;

    isHovered.current = false;
    tween.current?.kill();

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
    onHoverEnd(index);
  }, [index, interactionDisabled, onHoverEnd]);

  function setHovered(hovered, event) {
    if (interactionDisabled || isHovered.current === hovered) return;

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
      <mesh
        ref={tileRef}
        visible={!hidden}
        onPointerDown={beginPointerIntent}
        onPointerOver={(event) => setHovered(true, event)}
        onPointerOut={(event) => setHovered(false, event)}
      >
        <planeGeometry args={[0.42, 0.42]} />

        <meshBasicMaterial color="#a8d8ff" />
      </mesh>
    </group>
  );
}