import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { PLAZA, createDiveBoat, createLandmarks, createTrees } from './landmarks.ts';
import { Skater } from './skater.ts';
import { createLand, createSea, shoreRadius } from './terrain.ts';

const SKY = { day: '#0f7d86', night: '#0a2233' };
const FOUND_KEY = 'places-found';
const NEAR = 3.4;
const KEYS: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

const readFound = (): Set<string> => {
  try {
    return new Set(JSON.parse(localStorage.getItem(FOUND_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
};

export function startIsland(stage: HTMLElement, isNight: () => boolean) {
  const canvas = stage.querySelector('canvas')!;
  const intro = stage.querySelector<HTMLElement>('.intro')!;
  const prompt = stage.querySelector<HTMLAnchorElement>('[data-prompt]')!;
  const links = new Map(
    [...stage.querySelectorAll<HTMLAnchorElement>('[data-spot]')].map((link) => [link.dataset.spot!, link]),
  );
  const light = matchMedia('(max-width: 60rem), (pointer: coarse)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Scene ---- */

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, light ? 1.5 : 2));
  renderer.shadowMap.enabled = !light;

  const scene = new Scene();
  const background = new Color();
  scene.background = background;
  scene.fog = new Fog(background, 100, 170);
  const camera = new PerspectiveCamera(32, 1, 1, 260);

  const places = createLandmarks();
  const boat = createDiveBoat();
  const shoreAngle = 1.66;
  const dock = shoreRadius(shoreAngle) - 1.5;
  boat.group.position.set(Math.cos(shoreAngle) * dock, 0, Math.sin(shoreAngle) * dock);
  const sea = createSea();
  const trees = createTrees(places.landmarks, light ? 26 : 48);
  const skater = new Skater([
    ...places.landmarks.filter(({ radius }) => radius > 0),
    ...trees.spots.map((at) => ({ at, radius: 0.4 })),
  ]);
  scene.add(
    createLand(
      PLAZA,
      places.landmarks.map(({ at }) => at),
      light ? 130 : 230,
    ),
    sea.mesh,
    places.group,
    boat.group,
    trees.mesh,
    skater.model.group,
  );

  const sky = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.position.set(-22, 34, 20);
  sun.castShadow = !light;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 5, far: 90 });
  sun.shadow.normalBias = 0.06;
  scene.add(sky, sun);

  let night = false;
  const setTimeOfDay = () => {
    night = isNight();
    background.set(night ? SKY.night : SKY.day);
    sea.uniforms.deep.value.set(night ? SKY.night : SKY.day);
    sea.uniforms.shallow.value.set(night ? '#1d6b7a' : '#5fd0c5');
    sea.uniforms.foam.value.set(night ? '#7fb7c4' : '#ffffff');
    sky.color.set(night ? '#7fa3d1' : '#eafcff');
    sky.groundColor.set(night ? '#14303a' : '#c9b98d');
    sky.intensity = night ? 1 : 1.9;
    sun.color.set(night ? '#9dbbe8' : '#fff1d6');
    sun.intensity = night ? 0.8 : 2.4;
    places.setNight(night);
  };
  setTimeOfDay();

  /* ---- Camera and layout ---- */

  let width = 0;
  let height = 0;
  let wide = true;
  const resize = () => {
    ({ clientWidth: width, clientHeight: height } = canvas);
    if (!width || !height) return;
    wide = width >= 960;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // The introduction covers one side, so centre the island in what is left.
    const { offsetLeft, offsetWidth } = intro;
    const shift = wide ? (offsetLeft + offsetWidth) * 0.36 : 0;
    camera.setViewOffset(width, height, -shift, wide ? 0 : 10, width, height);
    camera.updateProjectionMatrix();
    dirty = true;
  };

  const focus = new Vector3();
  const aimCamera = (blend: number) => {
    const { x, y: z } = skater.position;
    // On wide screens the introduction sits on the left, so barely slide the island towards it.
    const [across, along] = wide ? [0.12, 0.35] : [0.6, 0.6];
    focus.lerp(new Vector3(x * across, 1, z * along + (wide ? 1.5 : 0)), blend);
    const visible = camera.aspect < 1 ? 74 / Math.max(camera.aspect, 0.8) : wide ? 84 : 76;
    camera.position.set(focus.x, focus.y + visible * 0.62, focus.z + visible * 0.74);
    camera.lookAt(focus);
  };

  /* ---- Steering ---- */

  const held = new Set<string>();
  let playing = false;
  let target: Vector2 | null = null;
  const canPlay = () => canvas.getBoundingClientRect().bottom > height * 0.4;

  addEventListener('keydown', (event) => {
    const typing = (event.target as HTMLElement).closest('input, textarea, select, button, a, summary');
    if (event.metaKey || event.ctrlKey || event.altKey || typing || !canPlay()) return;
    if (event.code === 'Escape') {
      playing = false;
      held.clear();
      canvas.blur();
    }
    if (event.code.startsWith('Key') && KEYS[event.code]) playing = true;
    // Arrows and space normally scroll, so they only steer once play has started.
    if (!playing) return;
    if (KEYS[event.code]) {
      held.add(event.code);
      target = null;
      event.preventDefault();
    } else if (event.code === 'Space') {
      skater.ollie();
      event.preventDefault();
    } else if (event.code === 'Enter' && !prompt.hidden) {
      prompt.click();
    }
  });
  addEventListener('keyup', (event) => held.delete(event.code));
  addEventListener('blur', () => held.clear());
  canvas.tabIndex = 0;
  canvas.addEventListener('focus', () => (playing = true));
  canvas.addEventListener('blur', () => {
    playing = false;
    held.clear();
  });

  const ground = new Plane(new Vector3(0, 1, 0), -1);
  const raycaster = new Raycaster();
  canvas.addEventListener('click', (event) => {
    const box = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new Vector2(((event.clientX - box.left) / width) * 2 - 1, 1 - ((event.clientY - box.top) / height) * 2),
      camera,
    );
    const hit = raycaster.ray.intersectPlane(ground, new Vector3());
    if (hit) target = new Vector2(hit.x, hit.z);
  });

  const push = new Vector2();
  let stuckFor = 0;
  const readPush = (seconds: number) => {
    push.set(0, 0);
    for (const key of held) push.add(new Vector2(...KEYS[key]!));
    if (push.lengthSq()) return push.normalize();
    if (target) {
      push.copy(target).sub(skater.position);
      const distance = push.length();
      stuckFor = skater.moving ? 0 : stuckFor + seconds;
      if (distance < 0.8 || stuckFor > 0.6) target = null;
      push.normalize().multiplyScalar(target ? Math.min(1, distance / 4) : 0);
    }
    return push;
  };

  /* ---- Labels, and what has been found ---- */

  const found = readFound();
  const foundLabel = stage.querySelector('[data-found]')!;
  const showFound = () => {
    const total = places.landmarks.length;
    foundLabel.textContent =
      found.size >= total
        ? `All ${total} places found. Nicely explored!`
        : `${found.size} of ${total} places found`;
    for (const [spot, link] of links) link.classList.toggle('found', found.has(spot));
  };

  const projected = new Vector3();
  const updateLabels = () => {
    let nearest: string | null = null;
    let nearestGap = NEAR;
    const cover = intro.getBoundingClientRect();
    const box = canvas.getBoundingClientRect();
    for (const { spot, at, radius, height: top, object } of places.landmarks) {
      const gap = Math.hypot(at[0] - skater.position.x, at[1] - skater.position.y) - radius;
      if (gap < nearestGap) [nearest, nearestGap] = [spot, gap];
      const link = links.get(spot);
      if (!link || !wide) continue;
      projected
        .copy(object.position)
        .setY(object.position.y + top)
        .project(camera);
      const x = ((projected.x + 1) / 2) * width;
      const y = ((1 - projected.y) / 2) * height;
      link.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      const covered =
        x - 60 < cover.right - box.left && y > cover.top - box.top && y - 40 < cover.bottom - box.top;
      link.classList.toggle('away', covered || x < 40 || x > width - 40 || y < 40 || y > height);
    }
    for (const [spot, link] of links) link.classList.toggle('near', spot === nearest);
    const link = nearest ? links.get(nearest) : undefined;
    prompt.hidden = !link;
    if (link && nearest) {
      prompt.href = link.href;
      const words = `Visit ${link.textContent!.trim()}`;
      if (prompt.textContent !== words) prompt.textContent = words;
      if (!found.has(nearest)) {
        found.add(nearest);
        showFound();
        try {
          localStorage.setItem(FOUND_KEY, JSON.stringify([...found]));
        } catch {
          // Progress lasts for this visit only.
        }
      }
    }
  };

  /* ---- Loop: runs only while the island is on screen ---- */

  let dirty = true;
  let onScreen = true;
  let last = performance.now();
  let clock = 0;
  const frame = (now: number) => {
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    const direction = readPush(seconds);
    const active = skater.moving || direction.lengthSq() > 0;
    if (!calm) clock += seconds;
    // With reduced motion, nothing moves unless the visitor is skating.
    if (calm && !active && !dirty) return;
    dirty = false;
    skater.update(direction, seconds);
    aimCamera(calm ? 1 : 1 - Math.exp(-3 * seconds));
    sea.uniforms.time.value = clock;
    places.tick(clock, night);
    boat.tick(clock);
    renderer.render(scene, camera);
    updateLabels();
  };
  const schedule = () => {
    last = performance.now();
    renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null);
  };
  new IntersectionObserver(([entry]) => {
    onScreen = entry!.isIntersecting;
    schedule();
  }).observe(canvas);
  document.addEventListener('visibilitychange', schedule);
  new ResizeObserver(resize).observe(canvas);
  addEventListener('themechange', () => {
    setTimeOfDay();
    dirty = true;
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    setTimeOfDay();
    dirty = true;
  });

  stage.classList.add('ready');
  stage.querySelector('[data-hint]')!.textContent = light
    ? 'Tap the island to skate there'
    : 'Click to skate there, or use WASD. Space to ollie';
  stage.querySelector<HTMLElement>('[data-controls]')!.hidden = false;
  showFound();
  resize();
  aimCamera(1);
  schedule();
}
