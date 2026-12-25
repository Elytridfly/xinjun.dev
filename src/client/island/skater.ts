import { Group, MathUtils, Vector2 } from 'three';
import { Kit } from './kit.ts';
import { groundHeight, inland, type Point } from './terrain.ts';

const TOP_SPEED = 11;
const GRAVITY = 24;
const OLLIE = 8.5;
const SHORE_GAP = 1.4;

export interface Obstacle {
  at: Point;
  radius: number;
}

function createModel() {
  const board = new Kit()
    .box([0.56, 0.09, 1.5], '#ffc93c', { at: [0, 0.2, 0] })
    .box([0.56, 0.09, 0.4], '#ffc93c', { at: [0, 0.23, 0.88], turn: [-0.35, 0, 0] })
    .box([0.56, 0.09, 0.4], '#ffc93c', { at: [0, 0.23, -0.88], turn: [0.35, 0, 0] })
    .box([0.6, 0.17, 0.17], '#14808a', { at: [0, 0, 0.5] })
    .box([0.6, 0.17, 0.17], '#14808a', { at: [0, 0, -0.5] })
    .mesh();
  const rider = new Kit()
    .box([0.26, 0.75, 0.26], '#2c4a63', { at: [0, 0.3, 0.32], turn: [-0.18, 0, 0] })
    .box([0.26, 0.75, 0.26], '#2c4a63', { at: [0, 0.3, -0.32], turn: [0.18, 0, 0] })
    .box([0.46, 0.85, 0.62], '#ff6b4a', { at: [0, 0.98, 0] })
    .box([0.2, 0.7, 0.2], '#ff6b4a', { at: [0, 1.65, 0.35], turn: [2.1, 0, 0] })
    .box([0.2, 0.7, 0.2], '#ff6b4a', { at: [0, 1.65, -0.35], turn: [-2.1, 0, 0] })
    .box([0.46, 0.46, 0.46], '#f0c39b', { at: [0, 1.88, 0] })
    .box([0.52, 0.2, 0.52], '#22303a', { at: [0, 2.24, 0] })
    .box([0.3, 0.08, 0.46], '#22303a', { at: [0.38, 2.24, 0] })
    .mesh();
  const group = new Group().add(board, rider);
  group.scale.setScalar(1.25);
  return { group, board, rider };
}

export class Skater {
  readonly model = createModel();
  readonly position = new Vector2(3.4, 4.6);
  private velocity = new Vector2();
  private heading = Math.PI / 2;
  private air = 0;
  private lift = 0;
  private flip = 0;
  private obstacles: Obstacle[];

  constructor(obstacles: Obstacle[]) {
    this.obstacles = obstacles;
    this.place();
  }

  get moving() {
    return this.velocity.lengthSq() > 0.02 || this.air > 0;
  }

  ollie() {
    if (this.air > 0) return;
    this.lift = OLLIE;
    this.air = 0.001;
    this.flip = 1;
  }

  /** `push` is the wanted direction, at most 1 long. */
  update(push: Vector2, seconds: number) {
    const grip = push.lengthSq() ? 3.2 : 1.6;
    this.velocity.lerp(push.clone().multiplyScalar(TOP_SPEED), 1 - Math.exp(-grip * seconds));
    if (!push.lengthSq() && this.velocity.length() < 0.15) this.velocity.set(0, 0);
    this.position.addScaledVector(this.velocity, seconds);
    this.collide();

    if (this.velocity.length() > 0.4) {
      const wanted = Math.atan2(this.velocity.x, this.velocity.y);
      const turn = MathUtils.euclideanModulo(wanted - this.heading + Math.PI, Math.PI * 2) - Math.PI;
      this.heading += turn * (1 - Math.exp(-9 * seconds));
      this.model.rider.rotation.z = MathUtils.clamp(-turn * 0.5, -0.35, 0.35);
    } else {
      this.model.rider.rotation.z *= 0.9;
    }

    if (this.air > 0) {
      this.lift -= GRAVITY * seconds;
      this.air = Math.max(0, this.air + this.lift * seconds);
      this.flip = this.air > 0 ? Math.max(0, this.flip - seconds * 1.7) : 0;
    }
    this.place();
  }

  private collide() {
    for (const { at, radius } of this.obstacles) {
      const away = this.position.clone().sub(new Vector2(...at));
      const overlap = radius + 0.5 - away.length();
      if (overlap <= 0) continue;
      away.normalize();
      this.position.addScaledVector(away, overlap);
      this.velocity.addScaledVector(away, Math.max(0, -this.velocity.dot(away)));
    }
    const gap = SHORE_GAP - inland(this.position.x, this.position.y);
    if (gap > 0) {
      const outward = this.position.clone().normalize();
      this.position.addScaledVector(outward, -gap);
      this.velocity.addScaledVector(outward, -Math.max(0, this.velocity.dot(outward)));
    }
  }

  private place() {
    const { group, board, rider } = this.model;
    group.position.set(
      this.position.x,
      groundHeight(this.position.x, this.position.y) + this.air,
      this.position.y,
    );
    group.rotation.y = this.heading;
    board.rotation.z = this.flip * Math.PI * 2;
    rider.position.y = this.air * 0.12;
  }
}
