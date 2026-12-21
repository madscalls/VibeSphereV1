import { useCallback, useMemo, useRef, useState } from "react";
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
  const [hoverTarget, setHoverTarget] = useState(null);
  const [circuitActive, setCircuitActive] = useState(false);
  const [selection, setSelection] = useState(null);

  const positions = useMemo(
    () => generateSpherePositions(100, 3),
    []
  );

  const handleTileHover = useCallback((index, position) => {
    const choices = CIRCUIT_CONFIG.palette
      .map((_, colorIndex) => colorIndex)
      .filter((colorIndex) => colorIndex !== previousPaletteIndex.current);
    const colorIndex =
      choices[Math.floor(Math.random() * choices.length)] ?? 0;

    previousPaletteIndex.current = colorIndex;
    setHoverTarget({
      index,
      position,
      color: CIRCUIT_CONFIG.palette[colorIndex],
      colorIndex,
    });
    setCircuitActive(true);
  }, []);

  const handleTileHoverEnd = useCallback((index) => {
    setHoverTarget((current) => {
      if (!current || current.index !== index) return current;
      setCircuitActive(false);
      return current;
    });
  }, []);

  const handleTileSelect = useCallback(({ index, originRect }) => {
    setCircuitActive(false);
    setSelection({
      index,
      originRect,
      video: mockVideos[index],
    });
  }, []);

  const handleSelectionClosed = useCallback(() => {
    setSelection(null);
  }, []);

  return (
    <div
      className={`sphere-container${selection ? " sphere-container--locked" : ""}`}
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
              hoverColor={
                hoverTarget?.index === index
                  ? hoverTarget.color
                  : null
              }
            />
          ))}
          <CircuitEffect
            target={hoverTarget}
            active={circuitActive}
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