import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";

// Physics configuration
const IDLE_SPEED = 0.15;
const DRAG_SENSITIVITY = 0.007;
const MAX_SPEED = 8;
const RECOVERY_DURATION = 3;

const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

export default function SpherePhysics({
  sphereRef,
  paused = false,
  hovering = false,
}) {
  const { gl } = useThree();
  const pausedRef = useRef(false);
  const rotationMultiplier = useRef({ value: 1 });

  const isDragging = useRef(false);

  const velocity = useRef({
    x: 0,
    y: IDLE_SPEED,
  });

  const previousPointer = useRef({
    x: 0,
    y: 0,
    time: 0,
  });

  const activePointer = useRef(null);

  // Continuous rotation
  useFrame((_, delta) => {
    const sphere = sphereRef.current;

    if (!sphere || isDragging.current || pausedRef.current) return;

    const dt = Math.min(delta, 0.05);

    sphere.rotateOnWorldAxis(
      Y_AXIS,
      velocity.current.y * dt * rotationMultiplier.current.value
    );

    sphere.rotateOnWorldAxis(
      X_AXIS,
      velocity.current.x * dt * rotationMultiplier.current.value
    );
  });

  useEffect(() => {
    const velocityTarget = velocity.current;

    pausedRef.current = paused;

    gsap.killTweensOf(velocityTarget);

    if (paused) {
      isDragging.current = false;
      activePointer.current = null;
      gsap.to(velocityTarget, {
        x: 0,
        y: 0,
        duration: 0.45,
        ease: "power3.out",
        overwrite: true,
      });
    } else {
      gsap.to(velocityTarget, {
        x: 0,
        y: IDLE_SPEED,
        duration: RECOVERY_DURATION,
        ease: "power3.out",
        overwrite: true,
      });
    }

    return () => gsap.killTweensOf(velocityTarget);
  }, [paused]);

  useEffect(() => {
    const target = rotationMultiplier.current;
    const tween = gsap.to(target, {
      value: hovering ? 0.6 : 1,
      duration: hovering ? 0.3 : 0.55,
      ease: "power2.out",
      overwrite: true,
    });

    return () => tween.kill();
  }, [hovering]);

  useEffect(() => {
    const canvas = gl.domElement;
    const velocityTarget = velocity.current;

    // Grab the sphere
    function handlePointerDown(event) {
      if (
        pausedRef.current ||
        event.button !== 0 ||
        activePointer.current !== null
      ) return;

      activePointer.current = event.pointerId;

      // Interrupt any existing momentum animation
      gsap.killTweensOf(velocityTarget);

      isDragging.current = true;

      velocity.current.x = 0;
      velocity.current.y = 0;

      previousPointer.current = {
        x: event.clientX,
        y: event.clientY,
        time: performance.now(),
      };

      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    }

    // Move the sphere
    function handlePointerMove(event) {
      if (
        !isDragging.current ||
        event.pointerId !== activePointer.current ||
        !sphereRef.current
      ) return;

      const now = performance.now();

      const deltaX =
        event.clientX - previousPointer.current.x;

      const deltaY =
        event.clientY - previousPointer.current.y;

      const elapsed = Math.max(
        (now - previousPointer.current.time) / 1000,
        0.008
      );

      const rotationX = deltaY * DRAG_SENSITIVITY;
      const rotationY = deltaX * DRAG_SENSITIVITY;

      // Direct rotation while dragging
      sphereRef.current.rotateOnWorldAxis(
        Y_AXIS,
        rotationY
      );

      sphereRef.current.rotateOnWorldAxis(
        X_AXIS,
        rotationX
      );

      // Calculate and smooth angular velocity
      velocity.current.x = THREE.MathUtils.clamp(
        velocity.current.x * 0.3 +
          (rotationX / elapsed) * 0.7,
        -MAX_SPEED,
        MAX_SPEED
      );

      velocity.current.y = THREE.MathUtils.clamp(
        velocity.current.y * 0.3 +
          (rotationY / elapsed) * 0.7,
        -MAX_SPEED,
        MAX_SPEED
      );

      previousPointer.current = {
        x: event.clientX,
        y: event.clientY,
        time: now,
      };
    }

    // Release the sphere
    function handlePointerUp(event) {
      if (
        !isDragging.current ||
        event.pointerId !== activePointer.current
      ) return;

      isDragging.current = false;
      activePointer.current = null;

      canvas.style.cursor = "grab";

      // Prevent throwing after holding the sphere still
      const timeSinceMove =
        performance.now() - previousPointer.current.time;

      if (
        timeSinceMove > 100 ||
        event.type !== "pointerup"
      ) {
        velocity.current.x = 0;
        velocity.current.y = 0;
      }

      // Gradually return to idle rotation
      gsap.to(velocityTarget, {
        x: 0,
        y: IDLE_SPEED,
        duration: RECOVERY_DURATION,
        ease: "power3.out",
        overwrite: true,
      });
    }

    canvas.addEventListener(
      "pointerdown",
      handlePointerDown
    );

    canvas.addEventListener(
      "pointermove",
      handlePointerMove
    );

    canvas.addEventListener(
      "pointerup",
      handlePointerUp
    );

    canvas.addEventListener(
      "pointercancel",
      handlePointerUp
    );

    canvas.addEventListener(
      "lostpointercapture",
      handlePointerUp
    );

    // React lifecycle cleanup
    return () => {
      gsap.killTweensOf(velocityTarget);

      canvas.removeEventListener(
        "pointerdown",
        handlePointerDown
      );

      canvas.removeEventListener(
        "pointermove",
        handlePointerMove
      );

      canvas.removeEventListener(
        "pointerup",
        handlePointerUp
      );

      canvas.removeEventListener(
        "pointercancel",
        handlePointerUp
      );

      canvas.removeEventListener(
        "lostpointercapture",
        handlePointerUp
      );
    };
  }, [gl, sphereRef]);

  return null;
}