import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";

const LOADING_COLOR = "#171b22";

let unavailableTextureCache = null;

function createUnavailableTexture() {
  if (unavailableTextureCache) {
    return unavailableTextureCache;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;

  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = "#0d0f13";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Circle
  ctx.strokeStyle = "rgba(170, 176, 186, 0.55)";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(256, 256, 110, 0, Math.PI * 2);
  ctx.stroke();

  // Slash
  ctx.strokeStyle = "rgba(170, 176, 186, 0.65)";
  ctx.lineWidth = 20;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(186, 326);
  ctx.lineTo(326, 186);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  unavailableTextureCache = texture;
  return texture;
}

export default function VideoTileMaterial({
  thumbnail,
}) {
  const materialRef = useRef(null);
  const statusRef = useRef("loading");
  const phaseRef = useRef(0);
  const loadedTextureRef = useRef(null);

  useEffect(() => {
    const material = materialRef.current;

    if (!material) return;

    let disposed = false;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    phaseRef.current = Math.random() * Math.PI * 2;

    gsap.killTweensOf(material.color);

    if (loadedTextureRef.current) {
      loadedTextureRef.current.dispose();
      loadedTextureRef.current = null;
    }

    material.map = null;
    material.color.set(LOADING_COLOR);
    material.needsUpdate = true;

    statusRef.current = "loading";

    function applyUnavailableState() {
      statusRef.current = "error";
      material.map = createUnavailableTexture();
      material.color.set("#ffffff");
      material.needsUpdate = true;
    }

    if (!thumbnail) {
      applyUnavailableState();
      return;
    }

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");

    const texture = loader.load(
      thumbnail,

      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose();
          return;
        }

        loadedTextureRef.current = loadedTexture;
        loadedTexture.colorSpace =
          THREE.SRGBColorSpace;

        const aspect =
          loadedTexture.image.width /
          loadedTexture.image.height;

        if (aspect > 1) {
          loadedTexture.repeat.set(1 / aspect, 1);
          loadedTexture.offset.set(
            (1 - 1 / aspect) / 2,
            0
          );
        } else {
          loadedTexture.repeat.set(1, aspect);
          loadedTexture.offset.set(
            0,
            (1 - aspect) / 2
          );
        }

        statusRef.current = "loaded";

        material.map = loadedTexture;
        material.color.setRGB(0.08, 0.08, 0.08);
        material.needsUpdate = true;

        gsap.to(material.color, {
          r: 1,
          g: 1,
          b: 1,
          duration: reducedMotion ? 0 : 0.45,
          ease: "power2.out",
          overwrite: true,
        });
      },

      undefined,

      () => {
        if (disposed) return;
        applyUnavailableState();
      }
    );

    return () => {
      disposed = true;

      gsap.killTweensOf(material.color);

      if (loadedTextureRef.current) {
        loadedTextureRef.current.dispose();
        loadedTextureRef.current = null;
      }

      material.map = null;
      material.needsUpdate = true;

      if (texture && texture !== loadedTextureRef.current) {
        try {
          texture.dispose();
        } catch {
          // ignore
        }
      }
    };
  }, [thumbnail]);

  useFrame(({ clock }) => {
    const material = materialRef.current;

    if (
      !material ||
      statusRef.current !== "loading"
    ) {
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) return;

    const pulse =
      0.09 +
      Math.sin(
        clock.elapsedTime * 2.5 +
          phaseRef.current
      ) *
        0.025;

    material.color.setRGB(
      pulse,
      pulse,
      pulse + 0.01
    );
  });

  return (
    <meshBasicMaterial
      ref={materialRef}
      color={LOADING_COLOR}
      side={THREE.FrontSide}
      toneMapped={false}
    />
  );
}