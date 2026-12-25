import {
  BufferAttribute,
  Color,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
  CircleGeometry,
} from 'three';

/** Distance from the centre to the waterline in each direction. The sea shader repeats this formula. */
export const shoreRadius = (angle: number) =>
  25 + 2.2 * Math.sin(2 * angle + 0.6) + 1.6 * Math.sin(3 * angle + 2.1) + 0.9 * Math.sin(5 * angle);

const SHORE_GLSL = `
  float shoreRadius(float a) {
    return 25.0 + 2.2 * sin(2.0 * a + 0.6) + 1.6 * sin(3.0 * a + 2.1) + 0.9 * sin(5.0 * a);
  }`;

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** How far inland a point is. Negative is in the sea. */
export const inland = (x: number, z: number) => shoreRadius(Math.atan2(z, x)) - Math.hypot(x, z);

export function groundHeight(x: number, z: number): number {
  const distance = inland(x, z);
  if (distance < 0) return Math.max(-3, distance * 0.55);
  return 0.35 * smooth(0, 3, distance) + 0.75 * smooth(3, 5.5, distance);
}

const distanceToSegment = (px: number, pz: number, [ax, az]: Point, [bx, bz]: Point) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};

export type Point = readonly [x: number, z: number];

/** The land, with paths painted from the plaza in the middle to each place. */
export function createLand(plaza: Point, places: Point[], cells: number): Mesh {
  const size = 72;
  const flat = new PlaneGeometry(size, size, cells, cells).rotateX(-Math.PI / 2);
  const position = flat.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    position.setY(i, groundHeight(position.getX(i), position.getZ(i)));
  }

  const geometry = flat.toNonIndexed();
  const points = geometry.getAttribute('position');
  const colors = new Float32Array(points.count * 3);
  const tones = {
    grass: [new Color('#7cc06a'), new Color('#72b762'), new Color('#86c872')],
    sand: new Color('#f3dca6'),
    path: new Color('#e6cf9c'),
    seabed: new Color('#3fa7a3'),
  };
  for (let i = 0; i < points.count; i += 3) {
    const x = (points.getX(i) + points.getX(i + 1) + points.getX(i + 2)) / 3;
    const z = (points.getZ(i) + points.getZ(i + 1) + points.getZ(i + 2)) / 3;
    const distance = inland(x, z);
    const onPath =
      Math.hypot(x - plaza[0], z - plaza[1]) < 3.2 ||
      places.some((place) => distanceToSegment(x, z, plaza, place) < 0.85);
    const patch = Math.abs(Math.floor(Math.sin(x * 0.35) * 2 + Math.cos(z * 0.4 + x * 0.1) * 2)) % 3;
    const tone =
      distance < -0.6
        ? tones.seabed
        : distance < 3.6
          ? tones.sand
          : onPath
            ? tones.path
            : tones.grass[patch]!;
    for (let corner = 0; corner < 3; corner++) colors.set([tone.r, tone.g, tone.b], (i + corner) * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const land = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  land.receiveShadow = true;
  return land;
}

/** Water that gets paler near the beach, with foam lines that roll in. */
export function createSea() {
  const material = new ShaderMaterial({
    transparent: true,
    uniforms: {
      time: { value: 0 },
      deep: { value: new Color() },
      shallow: { value: new Color() },
      foam: { value: new Color() },
    },
    vertexShader: `
      varying vec2 spot;
      void main() {
        spot = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 deep, shallow, foam;
      varying vec2 spot;
      ${SHORE_GLSL}
      void main() {
        float angle = atan(spot.y, spot.x);
        float wobble = 0.35 * sin(angle * 17.0 + time * 0.8) + 0.2 * sin(angle * 31.0 - time);
        float off = length(spot) - shoreRadius(angle) + wobble;
        float depth = smoothstep(0.0, 11.0, off);
        vec3 color = mix(shallow, deep, floor(depth * 5.0 + 0.5) / 5.0);
        float roll = fract(off / 3.4 + time * 0.12);
        float line = smoothstep(0.86, 0.9, roll) * (1.0 - smoothstep(2.0, 7.0, off));
        float edge = 1.0 - smoothstep(0.25, 0.5, off);
        vec2 cell = floor(spot / vec2(6.0, 3.6));
        float chance = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5);
        vec2 inCell = fract(spot / vec2(6.0, 3.6));
        float dash = step(abs(inCell.x - 0.3 - chance * 0.4), 0.13) * step(abs(inCell.y - 0.5), 0.035);
        float ripple = dash * step(0.8, chance) * (0.5 + 0.5 * sin(time * 0.9 + chance * 60.0));
        color = mix(color, foam, clamp(line * 0.7 + edge * 0.9 + ripple * 0.5 * depth, 0.0, 1.0));
        gl_FragColor = vec4(color, mix(0.82, 1.0, depth));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(new CircleGeometry(220, 64).rotateX(-Math.PI / 2), material);
  mesh.position.y = 0.02;
  return {
    mesh,
    uniforms: material.uniforms as Record<'time' | 'deep' | 'shallow' | 'foam', { value: any }>,
  };
}
