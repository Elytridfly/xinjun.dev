import {
  AdditiveBlending,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  type MeshLambertMaterial,
  type Object3D,
} from 'three';
import { Kit } from './kit.ts';
import { groundHeight, inland, type Point } from './terrain.ts';

const WALL = '#fff6e6';
const WOOD = '#b57a4a';
const DARK_WOOD = '#7d5233';
const CORAL = '#ff6b4a';
const TEAL = '#14808a';
const YELLOW = '#ffc93c';
const SLATE = '#38505c';
const PANE = '#bfe6ea';

export interface Landmark {
  /** Matches data-spot on the page's links. */
  spot: string;
  at: Point;
  /** Skating stops at this distance from the centre. */
  radius: number;
  /** Height of the label above the ground. */
  height: number;
  object: Object3D;
}

interface Built {
  body: Kit;
  /** Windows and lamps, which shine at night. */
  lights?: Kit;
  moving?: { object: Object3D; tick: (time: number, night: boolean) => void };
}

function house(): Built {
  return {
    body: new Kit()
      .box([5, 3, 4], WALL)
      .roof([5.8, 2.2, 4.8], CORAL, { at: [0, 3, 0] })
      .box([0.8, 1.6, 0.8], WALL, { at: [1.5, 3.8, -0.8] })
      .box([1, 1.9, 0.2], TEAL, { at: [0, 0, 2] })
      .box([6.4, 0.3, 2], WOOD, { at: [0, 0, 3] })
      .box([0.5, 1.9, 0.12], YELLOW, { at: [-2, 0.3, 2.3], turn: [-0.2, 0, 0.15] }),
    lights: new Kit()
      .box([1, 1, 0.1], PANE, { at: [-1.6, 1.2, 2] })
      .box([1, 1, 0.1], PANE, { at: [1.6, 1.2, 2] }),
  };
}

function lighthouse(): Built {
  const body = new Kit().rock(2.4, '#8b9ca3', { at: [0, 0, 0] });
  ['#fffaf0', CORAL, '#fffaf0', CORAL].forEach((color, i) =>
    body.tube(1.25 - i * 0.12, 1.4 - i * 0.12, 1.9, color, { at: [0, 1 + i * 1.9, 0] }, 12),
  );
  body.tube(1.3, 1.3, 0.25, SLATE, { at: [0, 8.6, 0] }, 12).cone(1.1, 1.1, SLATE, { at: [0, 10, 0] }, 12);

  const beam = new Mesh(
    new ConeGeometry(2.2, 17, 16, 1, true).translate(0, -8.5, 0).rotateZ(Math.PI / 2),
    new MeshBasicMaterial({
      color: '#ffe9a8',
      transparent: true,
      opacity: 0.22,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  beam.position.y = 9.4;
  return {
    body,
    lights: new Kit().tube(0.75, 0.75, 1.2, '#ffe9a8', { at: [0, 8.85, 0] }),
    moving: {
      object: beam,
      tick: (time, night) => {
        beam.visible = night;
        beam.rotation.y = time * 0.5;
      },
    },
  };
}

function workshop(): Built {
  const crane = new Kit()
    .box([0.45, 0.45, 5], YELLOW, { at: [0, 0, 1.6] })
    .box([0.08, 2, 0.08], SLATE, { at: [0, -2, 3.8] })
    .box([0.8, 0.8, 0.8], WOOD, { at: [0, -2.7, 3.8] })
    .mesh();
  crane.position.set(4.6, 5, 0);
  return {
    body: new Kit()
      .box([7, 3.4, 5], TEAL)
      .roof([2.4, 1.3, 5], '#0f6a73', { at: [-2.3, 3.4, 0], turn: [0, 0, 0] })
      .roof([2.4, 1.3, 5], '#0f6a73', { at: [0, 3.4, 0] })
      .roof([2.4, 1.3, 5], '#0f6a73', { at: [2.3, 3.4, 0] })
      .box([2.8, 2.5, 0.2], '#e8eef0', { at: [-1.4, 0, 2.5] })
      .box([0.5, 5, 0.5], YELLOW, { at: [4.6, 0, 0] })
      .box([1.1, 1.1, 1.1], WOOD, { at: [4.4, 0, 2.8], turn: [0, 0.4, 0] })
      .box([0.8, 0.8, 0.8], DARK_WOOD, { at: [3.1, 0, 3.4], turn: [0, 0.9, 0] }),
    lights: new Kit().box([1.8, 0.9, 0.12], PANE, { at: [1.7, 1.6, 2.5] }),
    moving: { object: crane, tick: (time) => (crane.rotation.y = 0.5 * Math.sin(time * 0.35)) },
  };
}

function school(): Built {
  const lights = new Kit();
  for (const x of [-2.9, -1.7, 1.7, 2.9]) {
    lights
      .box([0.7, 0.9, 0.1], PANE, { at: [x, 0.8, 1.75] })
      .box([0.7, 0.9, 0.1], PANE, { at: [x, 2.4, 1.75] });
  }
  return {
    body: new Kit()
      .box([7.4, 3.8, 3.4], '#ffe3b8')
      .box([7.8, 0.35, 3.8], SLATE, { at: [0, 3.8, 0] })
      .box([1.9, 5.2, 3.8], WALL)
      .roof([2.3, 1.2, 4.2], CORAL, { at: [0, 5.2, 0] })
      .tube(0.55, 0.55, 0.12, YELLOW, { at: [0, 4.1, 1.9], turn: [Math.PI / 2, 0, 0] }, 16)
      .box([1, 1.7, 0.2], TEAL, { at: [0, 0, 1.9] })
      .box([0.12, 5.4, 0.12], '#dfe6e8', { at: [4.8, 0, 1] })
      .box([1.3, 0.8, 0.08], CORAL, { at: [5.5, 4.5, 1] }),
    lights,
  };
}

function windmill(): Built {
  const sails = new Kit().box([0.5, 0.5, 0.5], SLATE, { at: [0, -0.25, 0] });
  for (let i = 0; i < 4; i++) sails.box([0.75, 3.4, 0.08], WALL, { turn: [0, 0, (i * Math.PI) / 2 + 0.1] });
  const spinning = sails.mesh();
  spinning.position.set(0, 5.4, 1.7);
  return {
    body: new Kit()
      .tube(1.25, 1.95, 5.2, '#f5c9a8', {}, 8)
      .cone(1.6, 1.5, TEAL, { at: [0, 5.2, 0] })
      .box([0.9, 1.6, 0.3], DARK_WOOD, { at: [0, 0, 1.75] }),
    lights: new Kit().box([0.6, 0.7, 0.2], PANE, { at: [0, 2.8, 1.45] }),
    moving: { object: spinning, tick: (time) => (spinning.rotation.z = time * 0.7) },
  };
}

function ramp(): Built {
  const body = new Kit();
  // A quarter pipe on each side, made of steps that get steeper.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const height = 0.12 + (i / 5) ** 2 * 1.9;
      body.box([0.5, height, 4.4], i % 2 ? '#c98a58' : WOOD, { at: [side * (1.7 + i * 0.48), 0, 0] });
    }
    body.box([1, 2.05, 4.4], CORAL, { at: [side * 4.7, 0, 0] });
  }
  // An arcade cabinet, for the computer games.
  body
    .box([1.2, 2.5, 1.1], '#5b4bb5', { at: [0, 0, -3.8] })
    .box([1.3, 0.45, 1.2], YELLOW, { at: [0, 2.5, -3.8] })
    .box([1.2, 0.2, 0.6], SLATE, { at: [0, 1.1, -3.1] });
  // And a drum kit beside it.
  body
    .tube(0.75, 0.75, 0.7, CORAL, { at: [3, 0.75, -4.2], turn: [Math.PI / 2, 0, 0] }, 14)
    .tube(0.4, 0.4, 0.45, WALL, { at: [2.1, 0.8, -3.5] }, 12)
    .tube(0.4, 0.4, 0.45, WALL, { at: [3.9, 0.8, -3.5] }, 12)
    .tube(0.6, 0.6, 0.06, YELLOW, { at: [4.4, 1.9, -4.3], turn: [0.25, 0, 0] }, 14)
    .tube(0.04, 0.04, 1.9, SLATE, { at: [4.4, 0, -4.3] });
  return { body, lights: new Kit().box([0.9, 0.8, 0.1], '#7df0d2', { at: [0, 1.5, -3.25] }) };
}

function server(): Built {
  const lights = new Kit();
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 3; i++)
      lights.box([0.16, 0.16, 0.1], '#8ef5b5', { at: [-0.8 + i * 0.32, 0.6 + row * 0.6, 1.02] });
  }
  return {
    body: new Kit()
      .box([2.4, 3, 2], SLATE)
      .box([2.7, 0.25, 2.3], '#223640', { at: [0, 3, 0] })
      .tube(0.05, 0.05, 2.4, '#dfe6e8', { at: [0.7, 3.2, 0] })
      .cone(0.75, 0.55, WALL, { at: [0.7, 5, 0.3], turn: [-0.9, 0, 0] }, 14)
      .box([1.9, 0.08, 0.1], '#6d8794', { at: [0, 1, 1] })
      .box([1.9, 0.08, 0.1], '#6d8794', { at: [0, 1.6, 1] })
      .box([1.9, 0.08, 0.1], '#6d8794', { at: [0, 2.2, 1] }),
    lights,
  };
}

function noticeboard(): Built {
  return {
    body: new Kit()
      .box([0.25, 2.5, 0.25], DARK_WOOD, { at: [-1.4, 0, 0] })
      .box([0.25, 2.5, 0.25], DARK_WOOD, { at: [1.4, 0, 0] })
      .box([3, 1.6, 0.18], WOOD, { at: [0, 0.8, 0] })
      .roof([3.6, 0.6, 1], CORAL, { at: [0, 2.5, 0] })
      .box([0.7, 0.8, 0.06], WALL, { at: [-0.8, 1.3, 0.12], turn: [0, 0, 0.08] })
      .box([0.7, 0.6, 0.06], YELLOW, { at: [0.1, 1.2, 0.12], turn: [0, 0, -0.06] })
      .box([0.6, 0.8, 0.06], PANE, { at: [0.95, 1.2, 0.12], turn: [0, 0, 0.05] }),
  };
}

const PLANS: {
  spot: string;
  at: Point;
  radius: number;
  height: number;
  build: () => Built;
  turn?: number;
}[] = [
  { spot: 'house', at: [-12, 5], radius: 3.9, height: 5.6, build: house, turn: 0.35 },
  { spot: 'school', at: [-14, -7], radius: 4.4, height: 6.8, build: school, turn: 0.4 },
  { spot: 'server', at: [-5, -15.5], radius: 2.3, height: 5.8, build: server, turn: 0.15 },
  { spot: 'workshop', at: [2, -7.5], radius: 4.9, height: 5.6, build: workshop },
  { spot: 'windmill', at: [10, -15], radius: 2.6, height: 7.4, build: windmill, turn: -0.2 },
  { spot: 'lighthouse', at: [19, -7], radius: 2.8, height: 11.4, build: lighthouse },
  { spot: 'ramp', at: [13, 6], radius: 0, height: 4, build: ramp, turn: -0.25 },
  { spot: 'noticeboard', at: [-2, 11], radius: 1.7, height: 3.4, build: noticeboard, turn: 0.1 },
];

export const PLAZA: Point = [0, 2.5];

export function createLandmarks() {
  const group = new Group();
  const landmarks: Landmark[] = [];
  const lamps: Mesh[] = [];
  const ticks: ((time: number, night: boolean) => void)[] = [];

  for (const { spot, at, radius, height, build, turn = 0 } of PLANS) {
    const { body, lights, moving } = build();
    const object = new Group();
    object.position.set(at[0], groundHeight(...at), at[1]);
    object.rotation.y = turn;
    object.add(body.mesh());
    if (lights) {
      const lamp = lights.mesh({ glow: true });
      lamps.push(lamp);
      object.add(lamp);
    }
    if (moving) {
      object.add(moving.object);
      ticks.push(moving.tick);
    }
    group.add(object);
    landmarks.push({ spot, at, radius, height, object });
  }

  return {
    group,
    landmarks,
    tick: (time: number, night: boolean) => ticks.forEach((tick) => tick(time, night)),
    setNight(night: boolean) {
      for (const lamp of lamps) (lamp.material as MeshLambertMaterial).emissiveIntensity = night ? 0.9 : 0;
    },
  };
}

/** A dive boat by the jetty, flying the red and white diver-down flag. */
export function createDiveBoat() {
  const jetty = new Kit();
  for (let i = 0; i < 9; i++)
    jetty.box([1.8, 0.18, 0.8], i % 2 ? WOOD : '#c98a58', { at: [0, 0.55, i * 0.9] });
  for (const z of [1, 4, 7]) {
    jetty
      .box([0.25, 2, 0.25], DARK_WOOD, { at: [-0.9, -1, z] })
      .box([0.25, 2, 0.25], DARK_WOOD, { at: [0.9, -1, z] });
  }
  const boat = new Kit()
    .box([1.9, 0.8, 4.4], WALL)
    .box([2.1, 0.2, 4.6], CORAL, { at: [0, 0.7, 0] })
    .box([1.3, 1.1, 1.4], TEAL, { at: [0, 0.9, -0.7] })
    .box([1.6, 0.14, 1.9], WALL, { at: [0, 2, -0.7] })
    .tube(0.2, 0.2, 0.9, YELLOW, { at: [-0.5, 0.9, 1] })
    .tube(0.2, 0.2, 0.9, YELLOW, { at: [0, 0.9, 1] })
    .box([0.08, 3.6, 0.08], SLATE, { at: [0.7, 0.9, 1.9] })
    .box([1.5, 1, 0.06], '#e23b2e', { at: [1.5, 3.4, 1.9] })
    .box([1.7, 0.24, 0.08], '#ffffff', { at: [1.44, 3.78, 1.9], turn: [0, 0, -0.55] })
    .mesh();
  boat.position.set(3, 0, 5.4);
  const group = new Group().add(jetty.mesh(), boat);
  return {
    group,
    tick(time: number) {
      boat.position.y = -0.2 + 0.1 * Math.sin(time * 1.3);
      boat.rotation.z = 0.04 * Math.sin(time * 1.1);
    },
  };
}

/** Palms by the beach and round trees inland, kept clear of places and paths. */
export function createTrees(landmarks: Landmark[], count: number) {
  const kit = new Kit();
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const taken: Point[] = [];
  for (let tries = 0; taken.length < count && tries < 3000; tries++) {
    const [x, z] = [random() * 56 - 28, random() * 56 - 28];
    const distance = inland(x, z);
    const near = ([px, pz]: Point, gap: number) => Math.hypot(px - x, pz - z) < gap;
    const onPath = landmarks.some(({ at }) => {
      for (let t = 0; t <= 1; t += 0.1) {
        if (near([PLAZA[0] + (at[0] - PLAZA[0]) * t, PLAZA[1] + (at[1] - PLAZA[1]) * t], 2.2)) return true;
      }
      return near(at, 6.4);
    });
    if (distance < 1.6 || onPath || near(PLAZA, 5) || taken.some((other) => near(other, 2.2))) continue;
    if (Math.abs(x + 2) < 4 && z > 8) continue; // Keep the way to the jetty open.
    taken.push([x, z]);
    const y = groundHeight(x, z);
    const scale = 0.8 + random() * 0.5;
    if (distance < 4.6) {
      const lean = random() * 0.3 - 0.15;
      kit.tube(0.13, 0.22, 3.2 * scale, '#a9794c', { at: [x, y, z], turn: [0, 0, lean] }, 6);
      const top = [x - Math.sin(lean) * 3.2 * scale, y + 3.15 * scale, z] as const;
      for (let leaf = 0; leaf < 6; leaf++) {
        kit.cone(
          0.32,
          1.9 * scale,
          leaf % 2 ? '#4a9e5c' : '#57ad67',
          {
            at: [...top],
            turn: [1.85, (leaf * Math.PI) / 3, 0],
          },
          4,
        );
      }
    } else {
      kit
        .tube(0.16, 0.22, 1 * scale, DARK_WOOD, { at: [x, y, z] }, 6)
        .rock(1.15 * scale, '#4f9f57', { at: [x, y + 1.7 * scale, z], turn: [random(), random(), 0] })
        .rock(0.75 * scale, '#62b068', { at: [x + 0.4, y + 2.5 * scale, z + 0.1], turn: [0, random(), 0] });
    }
  }
  return { mesh: kit.mesh(), spots: taken };
}
