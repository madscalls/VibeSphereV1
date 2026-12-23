import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import gsap from "gsap";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";

import SphereTile from "./SphereTile.jsx";
import CircuitEffect from "./CircuitEffect.jsx";
import SpherePhysics from "../SpherePhysics/SpherePhysics.js";
import { generateSpherePositions } from "../SpherePhysics/sphereLayout.js";
import VideoOverlay from "../Youtube/VideoOverlay.jsx";
import { mockVideos } from "../data/mockVideos.js";
import { CIRCUIT_CONFIG } from "./circuitConfig.js";

import "./SphereContent.css";

export default function SphereContent() {
  const sphereRef = useRef(null);
  const previousPaletteIndex = useRef(-1);

  // Interaction state
  const [hoverTarget, setHoverTarget] = useState(null);
  const [selection, setSelection] = useState(null);

  const circuitActive = Boolean(hoverTarget) && !selection;

  // Shared electrical color
  const sharedColor = useMemo(
    () => new THREE.Color(CIRCUIT_CONFIG.accentColor),
    []
  );

  // Master GSAP color animation
  useEffect(() => {
    if (!circuitActive || !hoverTarget) return;

    const {
      palette,
      cycleColors,
      colorTransitionDuration,
    } = CIRCUIT_CONFIG;

    sharedColor.set(hoverTarget.color);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (
      !cycleColors ||
      reducedMotion ||
      palette.length < 2
    ) {
      return;
    }

    const timeline = gsap.timeline({
      repeat: -1,
    });

    for (
      let offset = 1;
      offset <= palette.length;
      offset++
    ) {
      const nextColor = new THREE.Color(
        palette[
          (hoverTarget.colorIndex + offset) %
            palette.length
        ]
      );

      timeline.to(sharedColor, {
        r: nextColor.r,
        g: nextColor.g,
        b: nextColor.b,
        duration: colorTransitionDuration,
        ease: "sine.inOut",
      });
    }

    return () => timeline.kill();
  }, [circuitActive, hoverTarget, sharedColor]);

  // Generate sphere tile positions
  const positions = useMemo(
    () => generateSpherePositions(100, 3),
    []
  );

  // Clear hover state
  const handleTileHoverEnd = useCallback((index) => {
    setHoverTarget((current) => {
      return current?.index === index
        ? null
        : current;
    });
  }, []);

  // Activate tile and choose a starting color
  const handleTileHover = useCallback(
    (index, position) => {
      const choices = CIRCUIT_CONFIG.palette
        .map((_, colorIndex) => colorIndex)
        .filter(
          (colorIndex) =>
            colorIndex !== previousPaletteIndex.current
        );

      const colorIndex =
        choices[
          Math.floor(Math.random() * choices.length)
        ] ?? 0;

      previousPaletteIndex.current = colorIndex;

      setHoverTarget({
        index,
        position,
        color: CIRCUIT_CONFIG.palette[colorIndex],
        colorIndex,
      });
    },
    []
  );

  // Open selected video
  const handleTileSelect = useCallback(
    ({ index, originRect }) => {
      setHoverTarget(null);

      setSelection({
        index,
        originRect,
        video: mockVideos[index],
      });
    },
    []
  );

  // Close selected video
  const handleSelectionClosed = useCallback(() => {
    setSelection(null);
  }, []);

  return (
    <div
      className={`sphere-container${
        selection ? " sphere-container--locked" : ""
      }`}
    >
      <Canvas
        camera={{
          position: [0, 0, 9],
          fov: 50,
        }}
      >
        <group ref={sphereRef}>
          {positions.map((position, index) => (
            <SphereTile
              key={index}
              index={index}
              position={position}
              onHover={handleTileHover}
              onHoverEnd={handleTileHoverEnd}
              onSelect={handleTileSelect}
              hidden={selection?.index === index}
              interactionDisabled={Boolean(selection)}
              sharedColor={sharedColor}
              isActiveTile={hoverTarget?.index === index}
            />
          ))}

          <CircuitEffect
            target={hoverTarget}
            active={circuitActive}
            sharedColor={sharedColor}
          />
        </group>

        <SpherePhysics
          sphereRef={sphereRef}
          paused={Boolean(selection)}
          hovering={circuitActive}
        />
      </Canvas>

      {selection && (
        <VideoOverlay
          selection={selection}
          onClosed={handleSelectionClosed}
        />
      )}
    </div>
  );
}