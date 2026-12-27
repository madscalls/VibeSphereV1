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
import ResponsiveCamera from "./ResponsiveCamera.jsx";
import CircuitEffect from "./CircuitEffect.jsx";
import AmbientCircuit from "./AmbientCircuit.jsx";
import AmbientFireflies from "./AmbientFireflies.jsx";

import SpherePhysics from "../SpherePhysics/SpherePhysics.js";
import { generateSpherePositions } from "../SpherePhysics/sphereLayout.js";

import VideoOverlay from "../Youtube/VideoOverlay.jsx";

import { videoCatalog } from "../data/videoCatalog.js";
import { getGenre } from "../data/genreConfig.js";
import { CIRCUIT_CONFIG } from "./circuitConfig.js";

import "./SphereContent.css";

export default function SphereContent({
  selectedGenre = "all",
  customColor = null,
}) {
  const sphereRef = useRef(null);
  const previousPaletteIndex = useRef(1);

  // Interaction state
  const [hoverState, setHoverTarget] =
    useState(null);

  const hoverTarget =
    hoverState?.genreId === selectedGenre
      ? hoverState
      : null;

  const [selectionState, setSelection] =
    useState(null);

  const selection =
    selectionState?.genreId === selectedGenre
      ? selectionState
      : null;

  const [paletteIndex, setPaletteIndex] =
    useState(1);

  const circuitActive =
    Boolean(hoverTarget) && !selection;

  // Genre-specific theme
  const genre = getGenre(selectedGenre);

  const genreColor = customColor ?? genre?.color ?? null;

  const activePaletteIndex =
    genreColor ? null : paletteIndex;

  // Shared electrical color
  const sharedColor = useMemo(
    () =>
      new THREE.Color(
        CIRCUIT_CONFIG.accentColor
      ),
    []
  );

  // Master GSAP color controller
  useEffect(() => {
    const {
      palette,
      cycleColors,
      colorTransitionDuration,
    } = CIRCUIT_CONFIG;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // Selected genre overrides the cycling palette
    if (genreColor) {
      const nextColor =
        new THREE.Color(genreColor);

      const tween = gsap.to(sharedColor, {
        r: nextColor.r,
        g: nextColor.g,
        b: nextColor.b,

        duration: reducedMotion ? 0 : 0.8,

        ease: "sine.inOut",
        overwrite: true,
      });

      return () => tween.kill();
    }

    // ALL mode
    const startIndex =
      activePaletteIndex ?? 0;

    const startColor = new THREE.Color(
      palette[startIndex]
    );

    // Smoothly transition into the cycling palette
    const timeline = gsap.timeline();

    timeline.to(sharedColor, {
      r: startColor.r,
      g: startColor.g,
      b: startColor.b,

      duration: reducedMotion ? 0 : 0.45,

      ease: "sine.inOut",
      overwrite: true,
    });

    if (
      !cycleColors ||
      reducedMotion ||
      palette.length < 2
    ) {
      return () => timeline.kill();
    }

    // Continuous idle and hover color cycle
    const colorCycle = gsap.timeline({
      repeat: -1,
    });

    for (
      let offset = 1;
      offset <= palette.length;
      offset++
    ) {
      const nextColor = new THREE.Color(
        palette[
          (startIndex + offset) %
            palette.length
        ]
      );

      colorCycle.to(sharedColor, {
        r: nextColor.r,
        g: nextColor.g,
        b: nextColor.b,

        duration: colorTransitionDuration,

        ease: "sine.inOut",
      });
    }

    timeline.add(colorCycle);

    return () => {
      timeline.kill();
      colorCycle.kill();
    };
  }, [
    genreColor,
    activePaletteIndex,
    sharedColor,
  ]);

  // Generate sphere tile positions
  const [allVideos] = useState(() => {
    const shuffled = [...videoCatalog];

    // Fisher-Yates shuffle
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [shuffled[i], shuffled[j]] =
        [shuffled[j], shuffled[i]];
    }

    return shuffled.slice(0, 100);
  });

  const filteredVideos = useMemo(
    () =>
      selectedGenre === "all"
        ? allVideos
        : videoCatalog.filter(
            (video) => video.genre === selectedGenre
          ),
    [selectedGenre, allVideos]
  );

  const positions = useMemo(() => {
    const slots = generateSpherePositions(100, 3);

    return filteredVideos.map(
      (_, index) =>
        slots[Math.floor(index * 100 / filteredVideos.length)]
    );
  }, [filteredVideos]);

  // Clear the hovered tile
  const handleTileHoverEnd = useCallback(
    (index) => {
      setHoverTarget((current) => {
        return current?.index === index
          ? null
          : current;
      });
    },
    []
  );

  // Activate tile circuitry
  const handleTileHover = useCallback(
    (index, position) => {
      // Selected genre: preserve its dedicated color
      if (genreColor) {
        setHoverTarget({
          genreId: selectedGenre,
          index,
          position,
          color: genreColor,
        });

        return;
      }

      // ALL mode: randomized starting color
      const choices = CIRCUIT_CONFIG.palette
        .map((_, colorIndex) => colorIndex)
        .filter(
          (colorIndex) =>
            colorIndex !==
              previousPaletteIndex.current
        );

      const colorIndex =
        choices[
          Math.floor(Math.random() * choices.length)
        ] ?? 0;

      previousPaletteIndex.current =
        colorIndex;

      setPaletteIndex(colorIndex);

      setHoverTarget({
        genreId: selectedGenre,
        index,
        position,
        color:
          CIRCUIT_CONFIG.palette[colorIndex],
        colorIndex,
      });
    },
    [genreColor, selectedGenre]
  );

  // Open selected video
  const handleTileSelect = useCallback(
    ({ index, originRect }) => {
      setHoverTarget(null);

      setSelection({
        genreId: selectedGenre,
        index,
        originRect,
        video: filteredVideos[index],
      });
    },
    [filteredVideos, selectedGenre]
  );

  // Close selected video
  const handleSelectionClosed =
    useCallback(() => {
      setSelection(null);
    }, []);

  return (
    <div
      className={`sphere-container${
        selection
          ? " sphere-container--locked"
          : ""
      }`}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{
          position: [0, 0, 9],
          fov: 50,
        }}
      >
        <ResponsiveCamera />

        <group ref={sphereRef}>
          {/* Continuous interior circuitry */}
          <AmbientCircuit
            sharedColor={sharedColor}
          />
          <AmbientFireflies sharedColor={sharedColor} />

          {/* Sphere tiles */}
          {positions.map((position, index) => (
            <SphereTile
              key={`${selectedGenre}-${filteredVideos[index].id}`}
              video={filteredVideos[index]}
              index={index}
              position={position}
              onHover={handleTileHover}
              onHoverEnd={handleTileHoverEnd}
              onSelect={handleTileSelect}
              hidden={selection?.index === index}
              interactionDisabled={
                Boolean(selection)
              }
              sharedColor={sharedColor}
              isActiveTile={
                hoverTarget?.index === index
              }
            />
          ))}

          {/* Interactive hover circuitry */}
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