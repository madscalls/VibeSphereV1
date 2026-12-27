import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function VideoTileMaterial({
  thumbnail,
}) {
  const materialRef = useRef(null);

  useEffect(() => {
    const material = materialRef.current;

    if (!material || !thumbnail) return;

    let disposed = false;

    const loader = new THREE.TextureLoader();

    loader.setCrossOrigin("anonymous");

    const texture = loader.load(
      thumbnail,

      (loadedTexture) => {
        if (disposed) {
          loadedTexture.dispose();
          return;
        }

        loadedTexture.colorSpace =
          THREE.SRGBColorSpace;

        // Crop the image into a square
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

        material.map = loadedTexture;
        material.color.set("#ffffff");
        material.needsUpdate = true;
      },

      undefined,

      () => {
        if (disposed) return;

        // Keep the pastel fallback
        material.map = null;
        material.color.set("#a8d8ff");
        material.needsUpdate = true;
      }
    );

    return () => {
      disposed = true;
      material.map = null;
      material.color.set("#a8d8ff");
      material.needsUpdate = true;
      texture.dispose();
    };
  }, [thumbnail]);

  return (
    <meshBasicMaterial
      ref={materialRef}
      color="#a8d8ff"
      side={THREE.FrontSide}
      toneMapped={false}
    />
  );
}