import {
  BoxGeometry,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Triple = [number, number, number];

export interface Placement {
  at?: Triple;
  turn?: Triple;
}

/**
 * Collects simple coloured shapes and merges them into one mesh, so a whole
 * building costs a single draw call. Shapes sit on their base, not their centre.
 */
export class Kit {
  private parts: BufferGeometry[] = [];

  private add(shape: BufferGeometry, color: string, { at = [0, 0, 0], turn = [0, 0, 0] }: Placement) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.deleteAttribute('uv');
    geometry.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...at),
        new Quaternion().setFromEuler(new Euler(...turn, 'YXZ')),
        new Vector3(1, 1, 1),
      ),
    );
    const { r, g, b } = new Color(color);
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    this.parts.push(geometry);
    return this;
  }

  box([width, height, depth]: Triple, color: string, placement: Placement = {}) {
    return this.add(new BoxGeometry(width, height, depth).translate(0, height / 2, 0), color, placement);
  }

  tube(top: number, bottom: number, height: number, color: string, placement: Placement = {}, sides = 10) {
    return this.add(
      new CylinderGeometry(top, bottom, height, sides).translate(0, height / 2, 0),
      color,
      placement,
    );
  }

  cone(radius: number, height: number, color: string, placement: Placement = {}, sides = 8) {
    return this.add(new ConeGeometry(radius, height, sides).translate(0, height / 2, 0), color, placement);
  }

  rock(radius: number, color: string, placement: Placement = {}) {
    return this.add(new IcosahedronGeometry(radius, 0), color, placement);
  }

  /** A gable roof: a triangular prism that runs along x. */
  roof([width, height, depth]: Triple, color: string, placement: Placement = {}) {
    const prism = new CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
    prism.computeBoundingBox();
    const { min, max } = prism.boundingBox!;
    prism.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
    prism.scale(width / (max.x - min.x), height / (max.y - min.y), depth / (max.z - min.z));
    return this.add(prism, color, placement);
  }

  mesh({ glow = false } = {}): Mesh<BufferGeometry, MeshLambertMaterial> {
    const geometry = mergeGeometries(this.parts);
    geometry.computeVertexNormals();
    const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    if (glow) material.emissive.set('#ffc65c');
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}
