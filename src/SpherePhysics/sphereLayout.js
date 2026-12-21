export function generateSpherePositions(count, radius) {
  const positions = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const horizontalRadius = Math.sqrt(1 - y * y);

    const theta = goldenAngle * i;

    const x = Math.cos(theta) * horizontalRadius;
    const z = Math.sin(theta) * horizontalRadius;

    positions.push([
      x * radius,
      y * radius,
      z * radius,
    ]);
  }

  return positions;
}