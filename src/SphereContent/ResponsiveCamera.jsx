import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";

const SPHERE_RADIUS = 3.6;

export default function ResponsiveCamera() {
  const { camera, size } = useThree();

  useLayoutEffect(() => {
    if (!camera.isPerspectiveCamera) return;
    if (!size.width || !size.height) return;

    const aspect = size.width / size.height;

    const verticalFov =
      (camera.fov * Math.PI) / 180;

    const horizontalFov =
      2 *
      Math.atan(
        Math.tan(verticalFov / 2) * aspect
      );

    const limitingFov = Math.min(
      verticalFov,
      horizontalFov
    );

    const padding = 1.08;

    const distance =
      (SPHERE_RADIUS * padding) /
      Math.sin(limitingFov / 2);

    camera.position.set(
      0,
      0,
      Math.max(9, distance)
    );

    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}